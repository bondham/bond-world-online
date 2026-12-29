import type { StoryQuestChainDefinition, StoryQuestDefinition } from '../../types/questEngine.ts';
import { MAIN_QUEST_CHAINS, MAIN_STORY_QUESTS } from './mainQuests.ts';
import { HIDDEN_QUESTS, SIDE_QUEST_CHAINS, SIDE_QUESTS } from './sideAndHiddenQuests.ts';
export * from './worldAndBosses.ts';
export * from './npcs.ts';
export * from './mainQuests.ts';
export * from './sideAndHiddenQuests.ts';

export const ALL_STORY_CHAINS: StoryQuestChainDefinition[] = [
  ...MAIN_QUEST_CHAINS,
  ...SIDE_QUEST_CHAINS,
];

export const ALL_STORY_QUESTS: StoryQuestDefinition[] = [
  ...MAIN_STORY_QUESTS,
  ...SIDE_QUESTS,
  ...HIDDEN_QUESTS,
];

export const STORY_QUESTS_BY_CODE: Record<string, StoryQuestDefinition> = Object.fromEntries(
  ALL_STORY_QUESTS.map((q) => [q.code, q])
);
