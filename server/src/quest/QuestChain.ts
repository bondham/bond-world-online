import type {
  StoryDialogueNode,
  StoryNpcDefinition,
  StoryQuestChainDefinition,
  StoryQuestDefinition,
} from '@bond-world/shared';
import type { IQuestStore } from './QuestStore.ts';
import type { QuestProgressProcessor } from './QuestProgress.ts';

export interface BranchChoiceResult {
  ok: boolean;
  reason?: string;
  chosenBranchCode?: string;
  consequenceText?: string;
  nextQuestCode?: string;
}

export class QuestChainManager {
  private chains = new Map<string, StoryQuestChainDefinition>();
  private npcs = new Map<string, StoryNpcDefinition>();
  private catalog: Map<string, StoryQuestDefinition>;
  private progress: QuestProgressProcessor;

  constructor(
    catalog: Map<string, StoryQuestDefinition>,
    progress: QuestProgressProcessor
  ) {
    this.catalog = catalog;
    this.progress = progress;
  }

  public registerChains(chains: StoryQuestChainDefinition[]): void {
    for (const c of chains) this.chains.set(c.code, c);
  }

  public registerNpcs(npcs: StoryNpcDefinition[]): void {
    for (const n of npcs) this.npcs.set(n.id, n);
  }

  public getChain(code: string): StoryQuestChainDefinition | undefined {
    return this.chains.get(code);
  }

  public getAllChains(): StoryQuestChainDefinition[] {
    return Array.from(this.chains.values());
  }

  public getNpc(npcId: string): StoryNpcDefinition | undefined {
    return this.npcs.get(npcId);
  }

  public getAllNpcs(): StoryNpcDefinition[] {
    return Array.from(this.npcs.values());
  }

  /**
   * Records a persistent branching story decision, sets PlayerStoryFlags,
   * updates NPC reputation, completes CHOOSE_BRANCH objective, and locks out
   * mutually exclusive branches.
   */
  public recordBranchChoice(
    characterId: string,
    questCode: string,
    choiceCode: string,
    store: IQuestStore
  ): BranchChoiceResult {
    const def = this.catalog.get(questCode);
    if (!def) return { ok: false, reason: `Unknown quest: ${questCode}` };

    const instance = store.getPlayerQuest(characterId, questCode);
    if (!instance || (instance.status !== 'ACTIVE' && instance.status !== 'READY_TO_TURN_IN')) {
      return { ok: false, reason: `Quest ${questCode} is not active.` };
    }

    const choice = def.choices?.find((c) => c.choiceCode === choiceCode);
    if (!choice) {
      return { ok: false, reason: `Invalid choice ${choiceCode} for quest ${questCode}.` };
    }

    // Prevent switching mutually exclusive branch once locked
    if (instance.chosenBranchCode && instance.chosenBranchCode !== choiceCode) {
      return {
        ok: false,
        reason: `Branch decision already locked to ${instance.chosenBranchCode}.`,
      };
    }

    const character = store.getCharacter(characterId);
    if (!character) return { ok: false, reason: 'Character not found.' };

    return store.runInTransaction(() => {
      instance.chosenBranchCode = choiceCode;

      for (const [k, v] of Object.entries(choice.setsStoryFlags)) {
        store.setStoryFlag(characterId, k, v);
      }

      if (choice.reputationDelta) {
        for (const [repKey, delta] of Object.entries(choice.reputationDelta)) {
          character.reputation[repKey] = (character.reputation[repKey] ?? 0) + delta;
        }
        store.upsertCharacter(character);
      }

      // Mark any CHOOSE_BRANCH objective complete
      for (const obj of def.objectives) {
        if (obj.type === 'CHOOSE_BRANCH') {
          const st = instance.objectives[obj.code];
          if (st) {
            st.currentCount = st.requiredCount;
            st.isCompleted = true;
          }
        }
      }

      if (this.progress.areRequiredObjectivesCompleted(def, instance)) {
        instance.status = 'READY_TO_TURN_IN';
      }

      store.savePlayerQuest(instance);
      store.appendAudit({
        characterId,
        eventType: 'CHOICE',
        questCode,
        payload: { choiceCode, setsStoryFlags: choice.setsStoryFlags },
      });

      return {
        ok: true,
        chosenBranchCode: choiceCode,
        consequenceText: choice.consequenceText,
        nextQuestCode: choice.nextQuestCode,
      };
    });
  }

  /**
   * Resolves context-aware NPC dialogue dynamically based on the player's
   * active/completed quests and persistent story flags.
   */
  public resolveNpcDialogue(
    characterId: string,
    npcId: string,
    store: IQuestStore
  ): { npc: StoryNpcDefinition; node: StoryDialogueNode | null; text: string } | null {
    const npc = this.npcs.get(npcId);
    if (!npc) return null;

    const flags = store.getStoryFlags(characterId);

    for (const node of npc.dialogueNodes) {
      if (node.requiredStoryFlag && !flags[node.requiredStoryFlag]) continue;
      if (node.forbiddenStoryFlag && flags[node.forbiddenStoryFlag]) continue;
      if (node.requiredQuestCode) {
        const pq = store.getPlayerQuest(characterId, node.requiredQuestCode);
        if (node.requiredQuestStatus) {
          if (!pq || pq.status !== node.requiredQuestStatus) continue;
        } else if (!pq) {
          continue;
        }
      }
      return { npc, node, text: node.text };
    }

    return { npc, node: null, text: npc.defaultDialogue };
  }
}
