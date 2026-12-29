import type {
  StoryQuestDefinition,
  StoryQuestRequirement,
  TrustedGameEvent,
} from '@bond-world/shared';
import type { CharacterProfile, IQuestStore } from './QuestStore.ts';
import type { QuestWorldState } from './QuestWorldState.ts';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  code?: string;
}

export class QuestValidator {
  private rateWindowMs: number;
  private maxActionsPerWindow: number;
  private actionTimestamps = new Map<string, number[]>();

  constructor(rateWindowMs = 2000, maxActionsPerWindow = 40) {
    this.rateWindowMs = rateWindowMs;
    this.maxActionsPerWindow = maxActionsPerWindow;
  }

  public checkRateLimit(characterId: string, now = Date.now()): ValidationResult {
    const list = (this.actionTimestamps.get(characterId) ?? []).filter(
      (t) => now - t < this.rateWindowMs
    );
    if (list.length >= this.maxActionsPerWindow) {
      return {
        valid: false,
        code: 'RATE_LIMITED',
        reason: 'Too many quest interactions in a short period.',
      };
    }
    list.push(now);
    this.actionTimestamps.set(characterId, list);
    return { valid: true };
  }

  /**
   * Enforces server authority: any event lacking `serverIssued === true` is rejected
   * as a forged client attempt and logged in QuestAuditLog.
   */
  public validateTrustedEvent(
    event: unknown,
    store: IQuestStore,
    fallbackCharId = 'unknown'
  ): event is TrustedGameEvent {
    const e = event as Record<string, unknown> | null;
    if (!e || typeof e !== 'object' || e.serverIssued !== true || typeof e.kind !== 'string') {
      const charId = typeof e?.characterId === 'string' ? e.characterId : fallbackCharId;
      store.appendAudit({
        characterId: charId,
        eventType: 'REJECTED_FORGERY',
        questCode: typeof e?.questCode === 'string' ? e.questCode : 'NONE',
        payload: { reason: 'Client attempted to inject untrusted or forged quest event', raw: e },
      });
      return false;
    }
    return true;
  }

  public validateCharacterOwnership(
    character: CharacterProfile | undefined,
    expectedAccountId?: string
  ): ValidationResult {
    if (!character) {
      return { valid: false, code: 'CHARACTER_NOT_FOUND', reason: 'Character does not exist.' };
    }
    if (expectedAccountId && character.accountId !== expectedAccountId) {
      return {
        valid: false,
        code: 'OWNERSHIP_MISMATCH',
        reason: 'Account does not own this character.',
      };
    }
    return { valid: true };
  }

  public validateCanAccept(
    character: CharacterProfile,
    def: StoryQuestDefinition,
    store: IQuestStore,
    worldState: QuestWorldState
  ): ValidationResult {
    const existing = store.getPlayerQuest(character.id, def.code);
    if (existing && (existing.status === 'ACTIVE' || existing.status === 'READY_TO_TURN_IN')) {
      return { valid: false, code: 'ALREADY_ACTIVE', reason: `Quest ${def.code} is already active.` };
    }
    if (existing && existing.status === 'COMPLETED' && !def.isRepeatable) {
      return {
        valid: false,
        code: 'ALREADY_COMPLETED',
        reason: `Quest ${def.code} has already been completed.`,
      };
    }

    if (def.isHidden && !store.hasDiscoveredQuest(character.id, def.code)) {
      return {
        valid: false,
        code: 'NOT_DISCOVERED',
        reason: `Hidden quest ${def.code} has not been discovered yet.`,
      };
    }

    // Prerequisite quests must all be COMPLETED
    for (const prereqCode of def.prerequisites) {
      const pre = store.getPlayerQuest(character.id, prereqCode);
      if (!pre || pre.status !== 'COMPLETED') {
        return {
          valid: false,
          code: 'PREREQ_NOT_MET',
          reason: `Prerequisite quest ${prereqCode} must be completed first.`,
        };
      }
    }

    // Structured requirements
    for (const req of def.requirements) {
      const res = this.checkRequirement(character, req, store, worldState);
      if (!res.valid) return res;
    }

    return { valid: true };
  }

  public checkRequirement(
    character: CharacterProfile,
    req: StoryQuestRequirement,
    store: IQuestStore,
    worldState: QuestWorldState
  ): ValidationResult {
    const flags = store.getStoryFlags(character.id);
    const clock = worldState.getClock();

    switch (req.type) {
      case 'LEVEL': {
        const minLv = Number(req.value ?? 1);
        if (character.level < minLv) {
          return {
            valid: false,
            code: 'LEVEL_TOO_LOW',
            reason: `Requires level ${minLv} (current: ${character.level}).`,
          };
        }
        return { valid: true };
      }
      case 'PREREQ_QUEST': {
        const pq = store.getPlayerQuest(character.id, req.key);
        if (!pq || pq.status !== 'COMPLETED') {
          return {
            valid: false,
            code: 'PREREQ_NOT_MET',
            reason: `Prerequisite quest ${req.key} is not completed.`,
          };
        }
        return { valid: true };
      }
      case 'STORY_FLAG': {
        const actual = flags[req.key];
        const expected = req.value ?? true;
        if (actual !== expected) {
          return {
            valid: false,
            code: 'STORY_FLAG_MISMATCH',
            reason: `Requires story flag ${req.key}=${String(expected)}.`,
          };
        }
        return { valid: true };
      }
      case 'ITEM_OWNED': {
        const needed = Number(req.value ?? 1);
        const owned = character.inventory[req.key] ?? 0;
        if (owned < needed) {
          return {
            valid: false,
            code: 'ITEM_MISSING',
            reason: `Requires ${needed}x ${req.key} (owned: ${owned}).`,
          };
        }
        return { valid: true };
      }
      case 'REGION_DISCOVERED': {
        if (!character.discoveredRegions.includes(req.key as never)) {
          return {
            valid: false,
            code: 'REGION_LOCKED',
            reason: `Region ${req.key} has not been discovered.`,
          };
        }
        return { valid: true };
      }
      case 'TIME_OF_DAY': {
        if (clock.timeOfDay !== req.key) {
          return {
            valid: false,
            code: 'WRONG_TIME_OF_DAY',
            reason: `Requires time of day ${req.key} (current: ${clock.timeOfDay}).`,
          };
        }
        return { valid: true };
      }
      case 'WEATHER': {
        if (clock.weather !== req.key) {
          return {
            valid: false,
            code: 'WRONG_WEATHER',
            reason: `Requires weather ${req.key} (current: ${clock.weather}).`,
          };
        }
        return { valid: true };
      }
      case 'REPUTATION': {
        const minRep = Number(req.value ?? 0);
        const rep = character.reputation[req.key] ?? 0;
        if (rep < minRep) {
          return {
            valid: false,
            code: 'REPUTATION_TOO_LOW',
            reason: `Requires reputation ${minRep} with ${req.key}.`,
          };
        }
        return { valid: true };
      }
      default:
        return { valid: true };
    }
  }
}
