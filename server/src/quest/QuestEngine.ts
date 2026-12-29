import type {
  StoryBossDefinition,
  StoryNpcDefinition,
  StoryQuestChainDefinition,
  StoryQuestDefinition,
  StoryRegionId,
  TrustedGameEvent,
} from '@bond-world/shared';
import { InMemoryQuestStore, type CharacterProfile, type IQuestStore } from './QuestStore.ts';
import { QuestWorldState } from './QuestWorldState.ts';
import { QuestValidator } from './QuestValidator.ts';
import { QuestDiscovery } from './QuestDiscovery.ts';
import { QuestProgressProcessor, type ObjectiveUpdateNotification } from './QuestProgress.ts';
import { QuestChainManager } from './QuestChain.ts';
import { QuestRewardService } from './QuestReward.ts';
import { QuestPartyManager, type PartyConfig } from './QuestParty.ts';
import { QuestScheduler } from './QuestScheduler.ts';
import { QuestManager } from './QuestManager.ts';

export interface QuestEngineConfig {
  store?: IQuestStore;
  quests?: StoryQuestDefinition[];
  chains?: StoryQuestChainDefinition[];
  npcs?: StoryNpcDefinition[];
  bosses?: StoryBossDefinition[];
  partyConfig?: Partial<PartyConfig>;
}

/**
 * BOND WORLD ONLINE — Authoritative Quest Engine Facade (V1.0)
 * Unifies all 10 Quest Engine modules behind a single server-authoritative API.
 */
export class QuestEngine {
  public readonly store: IQuestStore;
  public readonly worldState: QuestWorldState;
  public readonly validator: QuestValidator;
  public readonly discovery: QuestDiscovery;
  public readonly progress: QuestProgressProcessor;
  public readonly chains: QuestChainManager;
  public readonly rewards: QuestRewardService;
  public readonly party: QuestPartyManager;
  public readonly scheduler: QuestScheduler;
  public readonly manager: QuestManager;

  private catalog = new Map<string, StoryQuestDefinition>();

  constructor(config: QuestEngineConfig = {}) {
    this.store = config.store ?? new InMemoryQuestStore();
    this.worldState = new QuestWorldState();
    this.validator = new QuestValidator();
    this.scheduler = new QuestScheduler();
    this.progress = new QuestProgressProcessor();
    this.discovery = new QuestDiscovery(this.catalog);
    this.chains = new QuestChainManager(this.catalog, this.progress);
    this.rewards = new QuestRewardService(this.scheduler);
    this.party = new QuestPartyManager(config.partyConfig);
    this.manager = new QuestManager(
      this.catalog,
      this.validator,
      this.progress,
      this.scheduler,
      this.rewards
    );

    if (config.quests) this.registerQuests(config.quests);
    if (config.chains) this.chains.registerChains(config.chains);
    if (config.npcs) this.chains.registerNpcs(config.npcs);
    if (config.bosses) this.worldState.registerBosses(config.bosses);
  }

  public registerQuests(quests: StoryQuestDefinition[]): void {
    for (const q of quests) {
      this.catalog.set(q.code, q);
    }
  }

  public getQuestDefinition(code: string): StoryQuestDefinition | undefined {
    return this.catalog.get(code);
  }

  public getAllQuestDefinitions(): StoryQuestDefinition[] {
    return Array.from(this.catalog.values());
  }

  public registerCharacter(profile: CharacterProfile): void {
    this.store.upsertCharacter(profile);
  }

  /**
   * Authoritative server event pipeline:
   * 1. Rejects any forged/client-injected event lacking `serverIssued === true`
   * 2. Updates character location/region/inventory state if applicable
   * 3. Evaluates quest discoveries (including hidden environmental/time/item quests)
   * 4. Advances solo & shared party objectives
   */
  public dispatchGameEvent(event: unknown): {
    accepted: boolean;
    discoveredQuests: StoryQuestDefinition[];
    objectiveUpdates: ObjectiveUpdateNotification[];
    partyUpdates: Array<{ partyId: string; questCode: string; completed: boolean }>;
  } {
    if (!this.validator.validateTrustedEvent(event, this.store)) {
      return {
        accepted: false,
        discoveredQuests: [],
        objectiveUpdates: [],
        partyUpdates: [],
      };
    }

    const trusted: TrustedGameEvent = event;
    const objectiveUpdates: ObjectiveUpdateNotification[] = [];
    const discoveredQuests: StoryQuestDefinition[] = [];

    // Handle multi-contributor boss defeat events
    if (trusted.kind === 'BOSS_DEFEATED') {
      for (const contrib of trusted.contributors) {
        if (contrib.damageDealt <= 0) continue;
        const char = this.store.getCharacter(contrib.characterId);
        if (!char) continue;
        for (const pq of this.store.getAllPlayerQuests(char.id)) {
          const def = this.catalog.get(pq.questCode);
          if (!def) continue;
          const updates = this.progress.applyTrustedEvent(
            char,
            def,
            pq,
            trusted,
            this.store,
            this.worldState
          );
          objectiveUpdates.push(...updates);
        }
      }
      const partyUpdates = this.party.handleTrustedPartyEvent(trusted, this.catalog, this.store);
      return { accepted: true, discoveredQuests, objectiveUpdates, partyUpdates };
    }

    const character = this.store.getCharacter(trusted.characterId);
    if (!character) {
      return { accepted: false, discoveredQuests: [], objectiveUpdates: [], partyUpdates: [] };
    }

    // Apply authoritative state mutations for trusted events
    if (trusted.kind === 'AREA_ENTERED') {
      character.regionId = trusted.regionId;
      if (!character.discoveredRegions.includes(trusted.regionId)) {
        character.discoveredRegions.push(trusted.regionId);
      }
      if (trusted.locationId && !character.discoveredLocations.includes(trusted.locationId)) {
        character.discoveredLocations.push(trusted.locationId);
      }
      this.store.upsertCharacter(character);
    } else if (trusted.kind === 'ITEM_COLLECTED') {
      character.inventory[trusted.itemId] =
        (character.inventory[trusted.itemId] ?? 0) + trusted.quantity;
      this.store.upsertCharacter(character);
    }

    // 1. Discovery evaluation
    const disc = this.discovery.evaluateEvent(character, trusted, this.store, this.worldState);
    discoveredQuests.push(...disc.discoveredQuests);

    // 2. Solo objective progression
    for (const pq of this.store.getAllPlayerQuests(character.id)) {
      const def = this.catalog.get(pq.questCode);
      if (!def) continue;
      const updates = this.progress.applyTrustedEvent(
        character,
        def,
        pq,
        trusted,
        this.store,
        this.worldState
      );
      objectiveUpdates.push(...updates);
    }

    // 3. Party shared objective progression
    const partyUpdates = this.party.handleTrustedPartyEvent(trusted, this.catalog, this.store);

    return { accepted: true, discoveredQuests, objectiveUpdates, partyUpdates };
  }

  /**
   * Convenience helper for travel between connected regions preserving all quest state.
   */
  public travelCharacterToRegion(characterId: string, regionId: StoryRegionId, locationId?: string) {
    this.manager.travelToRegion(characterId, regionId, this.store);
    return this.dispatchGameEvent({
      kind: 'AREA_ENTERED',
      characterId,
      regionId,
      locationId,
      serverIssued: true,
    });
  }
}
