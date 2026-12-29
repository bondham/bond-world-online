import type {
  QuestRewardClaimRecord,
  StoryQuestDefinition,
  StoryQuestRewardDefinition,
} from '@bond-world/shared';
import type { IQuestStore } from './QuestStore.ts';
import type { QuestScheduler } from './QuestScheduler.ts';

export interface RewardClaimResult {
  ok: boolean;
  code?: string;
  reason?: string;
  claim?: QuestRewardClaimRecord;
}

export class QuestRewardService {
  private scheduler: QuestScheduler;

  constructor(scheduler: QuestScheduler) {
    this.scheduler = scheduler;
  }

  /**
   * Transaction-safe, idempotent reward distribution.
   * Enforces unique (characterId, questCode, claimKey) and branch exclusivity.
   */
  public claimQuestReward(
    characterId: string,
    def: StoryQuestDefinition,
    store: IQuestStore,
    requestedBranchCode?: string
  ): RewardClaimResult {
    const character = store.getCharacter(characterId);
    if (!character) {
      return { ok: false, code: 'CHARACTER_NOT_FOUND', reason: 'Character not found.' };
    }

    const instance = store.getPlayerQuest(characterId, def.code);
    if (!instance) {
      return { ok: false, code: 'QUEST_NOT_FOUND', reason: 'Player does not hold this quest.' };
    }

    if (instance.status === 'COMPLETED') {
      return {
        ok: false,
        code: 'DUPLICATE_CLAIM',
        reason: `Reward for ${def.code} has already been claimed.`,
      };
    }

    if (instance.status !== 'READY_TO_TURN_IN') {
      return {
        ok: false,
        code: 'NOT_READY',
        reason: `Quest ${def.code} objectives are not completed yet.`,
      };
    }

    // Enforce mutually exclusive branch reward check
    if (requestedBranchCode && instance.chosenBranchCode && requestedBranchCode !== instance.chosenBranchCode) {
      return {
        ok: false,
        code: 'BRANCH_MISMATCH',
        reason: `Cannot claim reward for branch ${requestedBranchCode}; player chose ${instance.chosenBranchCode}.`,
      };
    }

    // Verify all prerequisites are still legitimately completed (prevents prereq bypass)
    for (const preCode of def.prerequisites) {
      const pre = store.getPlayerQuest(characterId, preCode);
      if (!pre || pre.status !== 'COMPLETED') {
        return {
          ok: false,
          code: 'PREREQ_BYPASS_BLOCKED',
          reason: `Prerequisite quest ${preCode} is not completed.`,
        };
      }
    }

    const claimKey = instance.resetWindowKey ?? this.scheduler.getResetWindowKey(def);
    if (store.hasClaimedReward(characterId, def.code, claimKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_CLAIM',
        reason: `Reward for ${def.code} (${claimKey}) was already claimed.`,
      };
    }

    // Select applicable rewards: base rewards + chosen branch exclusive reward
    const applicable: StoryQuestRewardDefinition[] = def.rewards.filter(
      (r) => !r.branchChoiceCode || r.branchChoiceCode === instance.chosenBranchCode
    );

    const totalExp = applicable.reduce((s, r) => s + r.exp, 0);
    const totalGold = applicable.reduce((s, r) => s + r.gold, 0);
    const mergedItems: Array<{ itemId: string; quantity: number }> = [];
    for (const r of applicable) {
      for (const it of r.items) {
        mergedItems.push({ ...it });
      }
    }

    return store.runInTransaction(() => {
      const claim: QuestRewardClaimRecord = {
        characterId,
        questCode: def.code,
        claimKey,
        branchChoiceCode: instance.chosenBranchCode,
        exp: totalExp,
        gold: totalGold,
        items: mergedItems,
        claimedAt: Date.now(),
      };

      const recorded = store.recordRewardClaim(claim);
      if (!recorded) {
        return {
          ok: false,
          code: 'DUPLICATE_CLAIM',
          reason: `Idempotent guard blocked duplicate claim for ${def.code}.`,
        };
      }

      // Grant rewards authoritatively on server character record
      character.exp += totalExp;
      character.gold += totalGold;
      for (const it of mergedItems) {
        character.inventory[it.itemId] = (character.inventory[it.itemId] ?? 0) + it.quantity;
      }

      for (const r of applicable) {
        if (r.storyFlags) {
          for (const [k, v] of Object.entries(r.storyFlags)) {
            store.setStoryFlag(characterId, k, v);
          }
        }
        if (r.reputation) {
          for (const [k, v] of Object.entries(r.reputation)) {
            character.reputation[k] = (character.reputation[k] ?? 0) + v;
          }
        }
        if (r.unlockRegionId && !character.discoveredRegions.includes(r.unlockRegionId)) {
          character.discoveredRegions.push(r.unlockRegionId);
        }
      }

      instance.status = 'COMPLETED';
      instance.completedAt = Date.now();
      store.upsertCharacter(character);
      store.savePlayerQuest(instance);

      store.appendAudit({
        characterId,
        eventType: 'REWARD_CLAIM',
        questCode: def.code,
        payload: {
          claimKey,
          branchChoiceCode: instance.chosenBranchCode,
          exp: totalExp,
          gold: totalGold,
          items: mergedItems,
        },
      });

      return { ok: true, claim };
    });
  }
}
