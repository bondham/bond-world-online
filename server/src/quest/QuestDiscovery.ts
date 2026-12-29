import type {
  StoryQuestDefinition,
  StoryRegionId,
  TrustedGameEvent,
} from '@bond-world/shared';
import type { CharacterProfile, IQuestStore } from './QuestStore.ts';
import type { QuestWorldState } from './QuestWorldState.ts';

export interface DiscoveryResult {
  discoveredQuests: StoryQuestDefinition[];
}

export class QuestDiscovery {
  private catalog: Map<string, StoryQuestDefinition>;

  constructor(catalog: Map<string, StoryQuestDefinition>) {
    this.catalog = catalog;
  }

  /**
   * Evaluates authoritative server events against all discoverable quests
   * (including hidden quests with environmental, time-of-day, weather, item,
   * location, and interaction requirements).
   */
  public evaluateEvent(
    character: CharacterProfile,
    event: TrustedGameEvent,
    store: IQuestStore,
    worldState: QuestWorldState
  ): DiscoveryResult {
    const discoveredQuests: StoryQuestDefinition[] = [];
    const clock = worldState.getClock();
    const flags = store.getStoryFlags(character.id);

    for (const def of this.catalog.values()) {
      if (store.hasDiscoveredQuest(character.id, def.code)) continue;
      const existing = store.getPlayerQuest(character.id, def.code);
      if (existing) continue;

      const d = def.discovery;

      // Check event trigger match
      let triggered = false;
      if (event.kind === 'AREA_ENTERED') {
        if (d.locationId && event.locationId === d.locationId && !d.interactObjectId) {
          triggered = true;
        } else if (
          !d.locationId &&
          !d.interactObjectId &&
          !d.npcId &&
          d.regionId === event.regionId
        ) {
          triggered = true;
        }
      } else if (event.kind === 'OBJECT_INTERACTED') {
        if (d.interactObjectId && d.interactObjectId === event.objectId) {
          triggered = true;
        }
      } else if (event.kind === 'NPC_TALKED') {
        if (d.npcId && d.npcId === event.npcId) {
          triggered = true;
        }
      } else if (event.kind === 'ITEM_COLLECTED') {
        if (d.method === 'SPECIAL_ITEM' && d.requiredItemId === event.itemId) {
          triggered = true;
        }
      }

      if (!triggered) continue;

      // Validate all environmental / state conditions server-side
      if (d.regionId && character.regionId !== d.regionId && event.kind !== 'AREA_ENTERED') {
        continue;
      }
      if (d.locationId && !character.discoveredLocations.includes(d.locationId)) {
        if (!(event.kind === 'AREA_ENTERED' && event.locationId === d.locationId)) {
          continue;
        }
      }
      if (d.requiredTimeOfDay && clock.timeOfDay !== d.requiredTimeOfDay) continue;
      if (d.requiredWeather && clock.weather !== d.requiredWeather) continue;
      if (d.requiredItemId && (character.inventory[d.requiredItemId] ?? 0) < 1) continue;
      if (d.requiredStoryFlag && !flags[d.requiredStoryFlag]) continue;
      if (d.requiredPrereqQuest) {
        const pre = store.getPlayerQuest(character.id, d.requiredPrereqQuest);
        if (!pre || pre.status !== 'COMPLETED') continue;
      }

      // Check prerequisites
      let prereqsOk = true;
      for (const preCode of def.prerequisites) {
        const pre = store.getPlayerQuest(character.id, preCode);
        if (!pre || pre.status !== 'COMPLETED') {
          prereqsOk = false;
          break;
        }
      }
      if (!prereqsOk) continue;

      // Record authoritative discovery
      store.recordDiscovery(character.id, def.code, `${event.kind}:${d.method}`);
      store.appendAudit({
        characterId: character.id,
        eventType: 'DISCOVER',
        questCode: def.code,
        payload: {
          method: d.method,
          isHidden: Boolean(def.isHidden),
          timeOfDay: clock.timeOfDay,
          weather: clock.weather,
        },
      });
      discoveredQuests.push(def);
    }

    return { discoveredQuests };
  }

  /**
   * Returns only quests visible to the player (never reveals undiscovered hidden quests).
   */
  public getVisibleQuestCodes(characterId: string, regionId: StoryRegionId | null, store: IQuestStore): string[] {
    const visible: string[] = [];
    for (const def of this.catalog.values()) {
      if (regionId && def.regionId !== regionId) continue;
      if (def.isHidden && !store.hasDiscoveredQuest(characterId, def.code)) {
        continue;
      }
      visible.push(def.code);
    }
    return visible;
  }
}
