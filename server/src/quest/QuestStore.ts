import type {
  PartyQuestRecord,
  PlayerQuestInstance,
  QuestAuditEntry,
  QuestRewardClaimRecord,
  StoryRegionId,
} from '@bond-world/shared';

export interface CharacterProfile {
  id: string;
  accountId: string;
  name: string;
  level: number;
  exp: number;
  gold: number;
  regionId: StoryRegionId;
  discoveredRegions: StoryRegionId[];
  discoveredLocations: string[];
  inventory: Record<string, number>; // itemId -> quantity
  reputation: Record<string, number>;
  online: boolean;
}

export interface IQuestStore {
  // Character profile & inventory
  getCharacter(characterId: string): CharacterProfile | undefined;
  upsertCharacter(profile: CharacterProfile): void;

  // Player quests
  getPlayerQuest(characterId: string, questCode: string): PlayerQuestInstance | undefined;
  getAllPlayerQuests(characterId: string): PlayerQuestInstance[];
  savePlayerQuest(record: PlayerQuestInstance): void;

  // Discoveries
  hasDiscoveredQuest(characterId: string, questCode: string): boolean;
  getDiscoveredQuests(characterId: string): string[];
  recordDiscovery(characterId: string, questCode: string, source: string): void;

  // Story flags
  getStoryFlags(characterId: string): Record<string, string | boolean | number>;
  setStoryFlag(characterId: string, key: string, value: string | boolean | number): void;

  // Idempotent reward claims
  hasClaimedReward(characterId: string, questCode: string, claimKey: string): boolean;
  recordRewardClaim(claim: QuestRewardClaimRecord): boolean; // returns false if duplicate
  getRewardClaims(characterId: string): QuestRewardClaimRecord[];

  // Party quests
  getPartyQuest(partyId: string, questCode: string): PartyQuestRecord | undefined;
  getPartyQuestsByParty(partyId: string): PartyQuestRecord[];
  savePartyQuest(record: PartyQuestRecord): void;

  // Audit log
  appendAudit(entry: Omit<QuestAuditEntry, 'id' | 'timestamp'>): QuestAuditEntry;
  getAuditLogs(characterId?: string): QuestAuditEntry[];

  // Transaction wrapper
  runInTransaction<T>(fn: () => T): T;
}

/**
 * Deterministic transactional in-memory store for fast unit/integration tests
 * and local single-node execution. Mirrors Prisma unique constraints and rollback semantics.
 */
export class InMemoryQuestStore implements IQuestStore {
  private characters = new Map<string, CharacterProfile>();
  private playerQuests = new Map<string, Map<string, PlayerQuestInstance>>();
  private discoveries = new Map<string, Set<string>>();
  private storyFlags = new Map<string, Record<string, string | boolean | number>>();
  private rewardClaims = new Map<string, QuestRewardClaimRecord>();
  private partyQuests = new Map<string, PartyQuestRecord>();
  private auditLogs: QuestAuditEntry[] = [];
  private seq = 1;

  public getCharacter(characterId: string): CharacterProfile | undefined {
    return this.characters.get(characterId);
  }

  public upsertCharacter(profile: CharacterProfile): void {
    this.characters.set(profile.id, profile);
  }

  public getPlayerQuest(characterId: string, questCode: string): PlayerQuestInstance | undefined {
    return this.playerQuests.get(characterId)?.get(questCode);
  }

  public getAllPlayerQuests(characterId: string): PlayerQuestInstance[] {
    const map = this.playerQuests.get(characterId);
    return map ? Array.from(map.values()) : [];
  }

  public savePlayerQuest(record: PlayerQuestInstance): void {
    let map = this.playerQuests.get(record.characterId);
    if (!map) {
      map = new Map();
      this.playerQuests.set(record.characterId, map);
    }
    map.set(record.questCode, structuredClone(record));
  }

  public hasDiscoveredQuest(characterId: string, questCode: string): boolean {
    return this.discoveries.get(characterId)?.has(questCode) ?? false;
  }

  public getDiscoveredQuests(characterId: string): string[] {
    return Array.from(this.discoveries.get(characterId) ?? []);
  }

  public recordDiscovery(characterId: string, questCode: string, _source: string): void {
    let set = this.discoveries.get(characterId);
    if (!set) {
      set = new Set();
      this.discoveries.set(characterId, set);
    }
    set.add(questCode);
  }

  public getStoryFlags(characterId: string): Record<string, string | boolean | number> {
    return { ...(this.storyFlags.get(characterId) ?? {}) };
  }

  public setStoryFlag(
    characterId: string,
    key: string,
    value: string | boolean | number
  ): void {
    const current = this.storyFlags.get(characterId) ?? {};
    current[key] = value;
    this.storyFlags.set(characterId, current);
  }

  public hasClaimedReward(characterId: string, questCode: string, claimKey: string): boolean {
    return this.rewardClaims.has(`${characterId}::${questCode}::${claimKey}`);
  }

  public recordRewardClaim(claim: QuestRewardClaimRecord): boolean {
    const key = `${claim.characterId}::${claim.questCode}::${claim.claimKey}`;
    if (this.rewardClaims.has(key)) {
      return false; // Enforces @@unique([characterId, questId, claimKey])
    }
    this.rewardClaims.set(key, structuredClone(claim));
    return true;
  }

  public getRewardClaims(characterId: string): QuestRewardClaimRecord[] {
    return Array.from(this.rewardClaims.values()).filter((c) => c.characterId === characterId);
  }

  public getPartyQuest(partyId: string, questCode: string): PartyQuestRecord | undefined {
    return this.partyQuests.get(`${partyId}::${questCode}`);
  }

  public getPartyQuestsByParty(partyId: string): PartyQuestRecord[] {
    return Array.from(this.partyQuests.values()).filter((pq) => pq.partyId === partyId);
  }

  public savePartyQuest(record: PartyQuestRecord): void {
    this.partyQuests.set(`${record.partyId}::${record.questCode}`, structuredClone(record));
  }

  public appendAudit(entry: Omit<QuestAuditEntry, 'id' | 'timestamp'>): QuestAuditEntry {
    const full: QuestAuditEntry = {
      ...entry,
      id: `audit_${this.seq++}`,
      timestamp: Date.now(),
    };
    this.auditLogs.push(full);
    return full;
  }

  public getAuditLogs(characterId?: string): QuestAuditEntry[] {
    if (!characterId) return [...this.auditLogs];
    return this.auditLogs.filter((l) => l.characterId === characterId);
  }

  public runInTransaction<T>(fn: () => T): T {
    // Snapshot state for atomic rollback on failure
    const snapChars = structuredClone(this.characters);
    const snapQuests = structuredClone(this.playerQuests);
    const snapClaims = structuredClone(this.rewardClaims);
    const snapFlags = structuredClone(this.storyFlags);
    try {
      return fn();
    } catch (err) {
      this.characters = snapChars;
      this.playerQuests = snapQuests;
      this.rewardClaims = snapClaims;
      this.storyFlags = snapFlags;
      throw err;
    }
  }
}
