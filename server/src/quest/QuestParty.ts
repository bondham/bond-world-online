import type {
  PartyQuestRecord,
  PlayerObjectiveState,
  StoryQuestDefinition,
  TrustedGameEvent,
} from '@bond-world/shared';
import type { IQuestStore } from './QuestStore.ts';
import type { QuestRewardService, RewardClaimResult } from './QuestReward.ts';

export interface PartyConfig {
  maxStandardPartySize: number; // default 5 (target 2-5)
  maxWorldBossGroupSize: number; // default 20 (target 5-20)
  lateJoinInheritsProgress: boolean; // default false unless member contributes
  minContributionForReward: number; // default 1
}

export interface PartyGroup {
  partyId: string;
  leaderCharId: string;
  memberIds: Set<string>;
  isWorldBossGroup: boolean;
}

export class QuestPartyManager {
  private parties = new Map<string, PartyGroup>();
  private charToParty = new Map<string, string>();
  private config: PartyConfig;

  constructor(config?: Partial<PartyConfig>) {
    this.config = {
      maxStandardPartySize: config?.maxStandardPartySize ?? 5,
      maxWorldBossGroupSize: config?.maxWorldBossGroupSize ?? 20,
      lateJoinInheritsProgress: config?.lateJoinInheritsProgress ?? false,
      minContributionForReward: config?.minContributionForReward ?? 1,
    };
  }

  public createParty(partyId: string, leaderCharId: string, isWorldBossGroup = false): PartyGroup {
    const group: PartyGroup = {
      partyId,
      leaderCharId,
      memberIds: new Set([leaderCharId]),
      isWorldBossGroup,
    };
    this.parties.set(partyId, group);
    this.charToParty.set(leaderCharId, partyId);
    return group;
  }

  public joinParty(
    partyId: string,
    characterId: string,
    store: IQuestStore
  ): { ok: boolean; reason?: string } {
    const party = this.parties.get(partyId);
    if (!party) return { ok: false, reason: 'Party does not exist.' };
    const maxCap = party.isWorldBossGroup
      ? this.config.maxWorldBossGroupSize
      : this.config.maxStandardPartySize;
    if (party.memberIds.size >= maxCap) {
      return { ok: false, reason: `Party is full (max ${maxCap}).` };
    }
    party.memberIds.add(characterId);
    this.charToParty.set(characterId, partyId);

    // Sync active party quests to newly joined member (not eligible until they contribute unless configured)
    for (const pq of store.getPartyQuestsByParty(partyId)) {
      if (pq.status === 'ACTIVE' && !pq.members[characterId]) {
        pq.members[characterId] = {
          characterId,
          joinedAt: Date.now(),
          contributionScore: 0,
          isEligible: this.config.lateJoinInheritsProgress,
          hasClaimedReward: false,
        };
        store.savePartyQuest(pq);
      }
    }
    return { ok: true };
  }

  public leaveParty(partyId: string, characterId: string, store: IQuestStore): void {
    const party = this.parties.get(partyId);
    if (!party) return;
    party.memberIds.delete(characterId);
    this.charToParty.delete(characterId);

    for (const pq of store.getPartyQuestsByParty(partyId)) {
      const m = pq.members[characterId];
      if (m) {
        m.leftAt = Date.now();
        if (pq.status === 'ACTIVE') {
          m.isEligible = false; // Leaving before completion revokes party quest reward eligibility
        }
        store.savePartyQuest(pq);
      }
    }

    if (party.leaderCharId === characterId && party.memberIds.size > 0) {
      party.leaderCharId = Array.from(party.memberIds)[0];
    }
  }

  public getPartyForCharacter(characterId: string): PartyGroup | undefined {
    const pid = this.charToParty.get(characterId);
    return pid ? this.parties.get(pid) : undefined;
  }

  /**
   * Only the party leader may accept a party quest for the group.
   */
  public acceptPartyQuest(
    partyId: string,
    leaderCharId: string,
    def: StoryQuestDefinition,
    store: IQuestStore
  ): { ok: boolean; reason?: string; partyQuest?: PartyQuestRecord } {
    const party = this.parties.get(partyId);
    if (!party) return { ok: false, reason: 'Party not found.' };
    if (party.leaderCharId !== leaderCharId) {
      return { ok: false, reason: 'Only the party leader can accept a party quest.' };
    }
    if (!def.partyEligible && def.type !== 'DUNGEON' && def.type !== 'WORLD_EVENT') {
      return { ok: false, reason: `Quest ${def.code} is not a party quest.` };
    }
    if (store.getPartyQuest(partyId, def.code)) {
      return { ok: false, reason: `Party already has quest ${def.code}.` };
    }

    const sharedObjectives: Record<string, PlayerObjectiveState> = {};
    for (const obj of def.objectives) {
      sharedObjectives[obj.code] = {
        objectiveCode: obj.code,
        currentCount: 0,
        requiredCount: obj.requiredCount,
        isCompleted: false,
        isOptional: Boolean(obj.isOptional),
      };
    }

    const members: PartyQuestRecord['members'] = {};
    for (const cid of party.memberIds) {
      members[cid] = {
        characterId: cid,
        joinedAt: Date.now(),
        contributionScore: 0,
        isEligible: true,
        hasClaimedReward: false,
      };
      // Mirror onto each member's personal quest log so reconnect sync works cleanly
      store.savePlayerQuest({
        characterId: cid,
        questCode: def.code,
        status: 'ACTIVE',
        acceptedAt: Date.now(),
        objectives: structuredClone(sharedObjectives),
      });
    }

    const record: PartyQuestRecord = {
      partyId,
      questCode: def.code,
      leaderCharId,
      status: 'ACTIVE',
      sharedObjectives,
      members,
      createdAt: Date.now(),
    };
    store.savePartyQuest(record);
    store.appendAudit({
      characterId: leaderCharId,
      eventType: 'PARTY_SYNC',
      questCode: def.code,
      payload: { action: 'ACCEPT_PARTY_QUEST', partyId, memberCount: party.memberIds.size },
    });

    return { ok: true, partyQuest: record };
  }

  /**
   * Processes a trusted server event for shared party objectives and tracks individual contribution.
   */
  public handleTrustedPartyEvent(
    event: TrustedGameEvent,
    catalog: Map<string, StoryQuestDefinition>,
    store: IQuestStore
  ): Array<{ partyId: string; questCode: string; completed: boolean }> {
    const actorCharId =
      event.kind === 'BOSS_DEFEATED'
        ? event.contributors[0]?.characterId
        : event.characterId;
    if (!actorCharId) return [];

    const party = this.getPartyForCharacter(actorCharId);
    if (!party) return [];

    const updates: Array<{ partyId: string; questCode: string; completed: boolean }> = [];

    for (const pq of store.getPartyQuestsByParty(party.partyId)) {
      if (pq.status !== 'ACTIVE') continue;
      const def = catalog.get(pq.questCode);
      if (!def) continue;

      let progressed = false;

      for (const obj of def.objectives) {
        const st = pq.sharedObjectives[obj.code];
        if (!st || st.isCompleted) continue;

        let delta = 0;
        if (
          (obj.type === 'KILL_MONSTER' || obj.type === 'PARTY_OBJECTIVE') &&
          event.kind === 'MONSTER_KILLED' &&
          event.monsterId === obj.targetId
        ) {
          delta = 1;
          const m = pq.members[event.characterId];
          if (m && !m.leftAt) {
            m.contributionScore += 1;
            if (m.contributionScore >= this.config.minContributionForReward) {
              m.isEligible = true;
            }
          }
        } else if (
          obj.type === 'DEFEAT_BOSS' &&
          event.kind === 'BOSS_DEFEATED' &&
          event.bossId === obj.targetId
        ) {
          delta = 1;
          for (const contrib of event.contributors) {
            const m = pq.members[contrib.characterId];
            if (m && !m.leftAt && contrib.damageDealt > 0) {
              m.contributionScore += contrib.damageDealt;
              m.isEligible = true;
            }
          }
        }

        if (delta > 0) {
          st.currentCount = Math.min(st.requiredCount, st.currentCount + delta);
          st.isCompleted = st.currentCount >= st.requiredCount;
          progressed = true;
        }
      }

      if (progressed) {
        const allDone = def.objectives
          .filter((o) => !o.isOptional)
          .every((o) => pq.sharedObjectives[o.code]?.isCompleted);

        if (allDone) {
          pq.status = 'READY_TO_TURN_IN';
        }
        store.savePartyQuest(pq);

        // Synchronize shared objective progress to every eligible active member
        for (const [cid, member] of Object.entries(pq.members)) {
          if (member.leftAt) continue;
          const existing = store.getPlayerQuest(cid, pq.questCode);
          if (existing) {
            existing.objectives = structuredClone(pq.sharedObjectives);
            if (allDone && member.isEligible) {
              existing.status = 'READY_TO_TURN_IN';
            }
            store.savePlayerQuest(existing);
          }
        }

        updates.push({ partyId: party.partyId, questCode: pq.questCode, completed: allDone });
      }
    }

    return updates;
  }

  /**
   * Validates strict party eligibility & contribution before delegating to QuestRewardService.
   */
  public claimPartyQuestReward(
    partyId: string,
    characterId: string,
    def: StoryQuestDefinition,
    rewardService: QuestRewardService,
    store: IQuestStore
  ): RewardClaimResult {
    const pq = store.getPartyQuest(partyId, def.code);
    if (!pq) {
      return { ok: false, code: 'PARTY_QUEST_NOT_FOUND', reason: 'Party quest not found.' };
    }
    const member = pq.members[characterId];
    if (!member) {
      return {
        ok: false,
        code: 'NOT_A_PARTY_MEMBER',
        reason: 'Player is not a member of this party quest.',
      };
    }
    if (!member.isEligible || member.leftAt || member.contributionScore < this.config.minContributionForReward) {
      return {
        ok: false,
        code: 'INELIGIBLE_FOR_REWARD',
        reason: 'Player did not meet party eligibility or contribution requirements.',
      };
    }
    if (member.hasClaimedReward) {
      return {
        ok: false,
        code: 'DUPLICATE_CLAIM',
        reason: 'Party quest reward already claimed by this player.',
      };
    }

    const res = rewardService.claimQuestReward(characterId, def, store);
    if (res.ok) {
      member.hasClaimedReward = true;
      store.savePartyQuest(pq);
    }
    return res;
  }
}
