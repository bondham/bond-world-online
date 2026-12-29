import type {
  PlayerQuestInstance,
  StoryQuestDefinition,
  StoryRegionId,
} from '@bond-world/shared';
import type { IQuestStore } from './QuestStore.ts';
import type { QuestValidator } from './QuestValidator.ts';
import type { QuestProgressProcessor } from './QuestProgress.ts';
import type { QuestScheduler } from './QuestScheduler.ts';
import type { QuestWorldState } from './QuestWorldState.ts';
import type { QuestRewardService, RewardClaimResult } from './QuestReward.ts';

export interface AcceptQuestResult {
  ok: boolean;
  code?: string;
  reason?: string;
  quest?: PlayerQuestInstance;
}

export class QuestManager {
  private catalog: Map<string, StoryQuestDefinition>;
  private validator: QuestValidator;
  private progress: QuestProgressProcessor;
  private scheduler: QuestScheduler;
  private rewardService: QuestRewardService;

  constructor(
    catalog: Map<string, StoryQuestDefinition>,
    validator: QuestValidator,
    progress: QuestProgressProcessor,
    scheduler: QuestScheduler,
    rewardService: QuestRewardService
  ) {
    this.catalog = catalog;
    this.validator = validator;
    this.progress = progress;
    this.scheduler = scheduler;
    this.rewardService = rewardService;
  }

  public acceptQuest(
    characterId: string,
    questCode: string,
    store: IQuestStore,
    worldState: QuestWorldState,
    accountId?: string
  ): AcceptQuestResult {
    const rate = this.validator.checkRateLimit(characterId);
    if (!rate.valid) return { ok: false, code: rate.code, reason: rate.reason };

    const character = store.getCharacter(characterId);
    const own = this.validator.validateCharacterOwnership(character, accountId);
    if (!own.valid || !character) {
      return { ok: false, code: own.code, reason: own.reason };
    }

    const def = this.catalog.get(questCode);
    if (!def) {
      return { ok: false, code: 'QUEST_NOT_FOUND', reason: `Unknown quest: ${questCode}` };
    }

    const check = this.validator.validateCanAccept(character, def, store, worldState);
    if (!check.valid) {
      return { ok: false, code: check.code, reason: check.reason };
    }

    const objectives = this.progress.createInitialObjectiveStates(def, character);
    const instance: PlayerQuestInstance = {
      characterId,
      questCode: def.code,
      status: 'ACTIVE',
      acceptedAt: Date.now(),
      resetWindowKey: this.scheduler.getResetWindowKey(def),
      objectives,
    };

    if (this.progress.areRequiredObjectivesCompleted(def, instance)) {
      instance.status = 'READY_TO_TURN_IN';
    }

    store.savePlayerQuest(instance);
    store.appendAudit({
      characterId,
      eventType: 'ACCEPT',
      questCode: def.code,
      payload: { regionId: def.regionId, type: def.type },
    });

    return { ok: true, quest: instance };
  }

  public abandonQuest(
    characterId: string,
    questCode: string,
    store: IQuestStore
  ): { ok: boolean; reason?: string } {
    const def = this.catalog.get(questCode);
    const existing = store.getPlayerQuest(characterId, questCode);
    if (!def || !existing) return { ok: false, reason: 'Quest not active.' };
    if (def.abandonable === false || def.type === 'MAIN') {
      return { ok: false, reason: 'Main story quests cannot be abandoned.' };
    }
    existing.status = 'ABANDONED';
    store.savePlayerQuest(existing);
    store.appendAudit({
      characterId,
      eventType: 'ABANDON',
      questCode,
      payload: {},
    });
    return { ok: true };
  }

  public claimReward(
    characterId: string,
    questCode: string,
    store: IQuestStore,
    requestedBranchCode?: string
  ): RewardClaimResult {
    const rate = this.validator.checkRateLimit(characterId);
    if (!rate.valid) return { ok: false, code: rate.code, reason: rate.reason };

    const def = this.catalog.get(questCode);
    if (!def) {
      return { ok: false, code: 'QUEST_NOT_FOUND', reason: `Unknown quest: ${questCode}` };
    }
    return this.rewardService.claimQuestReward(characterId, def, store, requestedBranchCode);
  }

  /**
   * Restores complete persistent quest state for a character upon reconnect or region transfer.
   */
  public restorePlayerState(characterId: string, store: IQuestStore) {
    const character = store.getCharacter(characterId);
    if (character) {
      character.online = true;
      store.upsertCharacter(character);
    }
    return {
      character,
      quests: store.getAllPlayerQuests(characterId),
      discoveredQuests: store.getDiscoveredQuests(characterId),
      storyFlags: store.getStoryFlags(characterId),
      rewardClaims: store.getRewardClaims(characterId),
    };
  }

  public markDisconnected(characterId: string, store: IQuestStore): void {
    const character = store.getCharacter(characterId);
    if (character) {
      character.online = false;
      store.upsertCharacter(character);
    }
  }

  public travelToRegion(
    characterId: string,
    targetRegion: StoryRegionId,
    store: IQuestStore
  ): { ok: boolean; character?: ReturnType<IQuestStore['getCharacter']> } {
    const character = store.getCharacter(characterId);
    if (!character) return { ok: false };
    character.regionId = targetRegion;
    if (!character.discoveredRegions.includes(targetRegion)) {
      character.discoveredRegions.push(targetRegion);
    }
    store.upsertCharacter(character);
    return { ok: true, character };
  }
}
