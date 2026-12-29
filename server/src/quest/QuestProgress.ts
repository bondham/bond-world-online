import type {
  PlayerObjectiveState,
  PlayerQuestInstance,
  StoryObjectiveDefinition,
  StoryQuestDefinition,
  TrustedGameEvent,
} from '@bond-world/shared';
import type { CharacterProfile, IQuestStore } from './QuestStore.ts';
import type { QuestWorldState } from './QuestWorldState.ts';

export interface ObjectiveUpdateNotification {
  questCode: string;
  objectiveCode: string;
  currentCount: number;
  requiredCount: number;
  objectiveCompleted: boolean;
  questReadyToTurnIn: boolean;
}

export class QuestProgressProcessor {
  public createInitialObjectiveStates(
    def: StoryQuestDefinition,
    character: CharacterProfile
  ): Record<string, PlayerObjectiveState> {
    const map: Record<string, PlayerObjectiveState> = {};
    for (const obj of def.objectives) {
      let currentCount = 0;
      if (obj.type === 'COLLECT_ITEM') {
        currentCount = Math.min(obj.requiredCount, character.inventory[obj.targetId] ?? 0);
      } else if (obj.type === 'EXPLORE_AREA' && character.discoveredRegions.includes(obj.targetId as never)) {
        currentCount = obj.requiredCount;
      } else if (obj.type === 'DISCOVER_LOCATION' && character.discoveredLocations.includes(obj.targetId)) {
        currentCount = obj.requiredCount;
      }
      map[obj.code] = {
        objectiveCode: obj.code,
        currentCount,
        requiredCount: obj.requiredCount,
        isCompleted: currentCount >= obj.requiredCount,
        isOptional: Boolean(obj.isOptional),
      };
    }
    return map;
  }

  public isObjectiveUnlocked(
    def: StoryQuestDefinition,
    obj: StoryObjectiveDefinition,
    instance: PlayerQuestInstance
  ): boolean {
    if (obj.branchGroup && instance.chosenBranchCode && obj.branchGroup !== instance.chosenBranchCode) {
      return false;
    }
    if (obj.dependsOnCode) {
      const dep = instance.objectives[obj.dependsOnCode];
      if (!dep || !dep.isCompleted) return false;
    }
    // Sequential check: if not parallel, all lower-order non-optional non-branch objectives must be complete
    if (!obj.isParallel && !obj.dependsOnCode) {
      for (const prev of def.objectives) {
        if (prev.orderIndex < obj.orderIndex && !prev.isOptional && !prev.isParallel) {
          if (prev.branchGroup && prev.branchGroup !== instance.chosenBranchCode) continue;
          const prevState = instance.objectives[prev.code];
          if (!prevState || !prevState.isCompleted) return false;
        }
      }
    }
    return true;
  }

  public areRequiredObjectivesCompleted(
    def: StoryQuestDefinition,
    instance: PlayerQuestInstance
  ): boolean {
    for (const obj of def.objectives) {
      if (obj.isOptional) continue;
      if (obj.branchGroup && instance.chosenBranchCode && obj.branchGroup !== instance.chosenBranchCode) {
        continue;
      }
      const st = instance.objectives[obj.code];
      if (!st || !st.isCompleted) return false;
    }
    return true;
  }

  public applyTrustedEvent(
    character: CharacterProfile,
    def: StoryQuestDefinition,
    instance: PlayerQuestInstance,
    event: TrustedGameEvent,
    store: IQuestStore,
    worldState: QuestWorldState
  ): ObjectiveUpdateNotification[] {
    if (instance.status !== 'ACTIVE') return [];
    const notifications: ObjectiveUpdateNotification[] = [];
    const clock = worldState.getClock();
    const flags = store.getStoryFlags(character.id);

    for (const obj of def.objectives) {
      const st = instance.objectives[obj.code];
      if (!st || st.isCompleted) continue;
      if (!this.isObjectiveUnlocked(def, obj, instance)) continue;

      // Conditional objective checks
      if (obj.condition) {
        if (obj.condition.timeOfDay && clock.timeOfDay !== obj.condition.timeOfDay) continue;
        if (obj.condition.weather && clock.weather !== obj.condition.weather) continue;
        if (obj.condition.requiredItemId && (character.inventory[obj.condition.requiredItemId] ?? 0) < 1) {
          continue;
        }
        if (obj.condition.requiredStoryFlag && !flags[obj.condition.requiredStoryFlag]) continue;
      }

      const delta = this.computeEventDelta(obj, event, character);
      if (delta <= 0) continue;

      st.currentCount = Math.min(st.requiredCount, st.currentCount + delta);
      st.isCompleted = st.currentCount >= st.requiredCount;

      const allDone = this.areRequiredObjectivesCompleted(def, instance);
      if (allDone && instance.status === 'ACTIVE') {
        instance.status = 'READY_TO_TURN_IN';
      }

      notifications.push({
        questCode: def.code,
        objectiveCode: obj.code,
        currentCount: st.currentCount,
        requiredCount: st.requiredCount,
        objectiveCompleted: st.isCompleted,
        questReadyToTurnIn: allDone,
      });

      store.appendAudit({
        characterId: character.id,
        eventType: 'PROGRESS',
        questCode: def.code,
        payload: {
          objectiveCode: obj.code,
          currentCount: st.currentCount,
          requiredCount: st.requiredCount,
          eventKind: event.kind,
        },
      });
    }

    if (notifications.length > 0) {
      store.savePlayerQuest(instance);
    }
    return notifications;
  }

  private computeEventDelta(
    obj: StoryObjectiveDefinition,
    event: TrustedGameEvent,
    character: CharacterProfile
  ): number {
    switch (obj.type) {
      case 'KILL_MONSTER':
      case 'PARTY_OBJECTIVE':
        return event.kind === 'MONSTER_KILLED' && event.monsterId === obj.targetId ? 1 : 0;
      case 'DEFEAT_BOSS':
        if (event.kind !== 'BOSS_DEFEATED' || event.bossId !== obj.targetId) return 0;
        return event.contributors.some((c) => c.characterId === character.id && c.damageDealt > 0)
          ? 1
          : 0;
      case 'COLLECT_ITEM':
        return event.kind === 'ITEM_COLLECTED' && event.itemId === obj.targetId ? event.quantity : 0;
      case 'TALK_TO_NPC':
        return event.kind === 'NPC_TALKED' && event.npcId === obj.targetId ? 1 : 0;
      case 'INTERACT_OBJECT':
        return event.kind === 'OBJECT_INTERACTED' && event.objectId === obj.targetId ? 1 : 0;
      case 'EXPLORE_AREA':
        return event.kind === 'AREA_ENTERED' && event.regionId === obj.targetId ? 1 : 0;
      case 'DISCOVER_LOCATION':
        return event.kind === 'AREA_ENTERED' && event.locationId === obj.targetId ? 1 : 0;
      case 'DELIVER_ITEM':
        return event.kind === 'ITEM_DELIVERED' && event.npcId === obj.targetId ? event.quantity : 0;
      case 'SOLVE_PUZZLE':
        return event.kind === 'PUZZLE_SOLVED' && event.puzzleId === obj.targetId ? 1 : 0;
      case 'CRAFT_ITEM':
        return event.kind === 'ITEM_CRAFTED' && event.itemId === obj.targetId ? 1 : 0;
      case 'ACTIVATE_MECHANISM':
        return event.kind === 'MECHANISM_ACTIVATED' && event.mechanismId === obj.targetId ? 1 : 0;
      case 'SURVIVE_DURATION':
        return event.kind === 'SURVIVAL_TICK' && event.encounterId === obj.targetId
          ? event.secondsSurvived
          : 0;
      case 'CHOOSE_BRANCH':
        return 0; // Handled exclusively via QuestChain.recordBranchChoice
      default:
        return 0;
    }
  }
}
