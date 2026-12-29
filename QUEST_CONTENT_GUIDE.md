# BOND WORLD ONLINE — QUEST CONTENT GUIDE (`QUEST_CONTENT_GUIDE.md`)

## 1. Content Package Summary (`shared/constants/storyBible/`)
- **6 Connected Regions**: `STORY_REGIONS` (`worldAndBosses.ts`)
- **6 Multi-Phase Boss Encounters**: `STORY_BOSSES` (`worldAndBosses.ts`)
- **10 Exploration Discovery Points**: `EXPLORATION_DISCOVERY_POINTS` (`worldAndBosses.ts`)
- **6 Lore Collection Entries**: `STORY_LORE_ENTRIES` (`worldAndBosses.ts`)
- **10 Dynamic Story NPCs**: `STORY_NPCS` (`npcs.ts`)
- **6 Main Story Chains / 37 Main Story Quests**: `MAIN_QUEST_CHAINS`, `MAIN_STORY_QUESTS` (`mainQuests.ts`)
- **3 Side Quest Chains / 15 Side Quests**: `SIDE_QUEST_CHAINS`, `SIDE_QUESTS` (`sideAndHiddenQuests.ts`)
- **10 Hidden Quests**: `HIDDEN_QUESTS` (`sideAndHiddenQuests.ts`)
- **Total Data-Driven Quests**: **62** (`ALL_STORY_QUESTS`)

## 2. Hidden Quest Discovery Example (Moon Shrine — `HIDDEN_02_MOON_SHRINE`)
All four server-validated conditions must be met:
1. Reach `loc_moon_shrine` in `whispering_forest`
2. World clock time is `NIGHT`
3. Character inventory contains `moon_fragment`
4. Character interacts with `disc_moon_shrine_altar`

## 3. Adding New Quests
1. Add a `StoryQuestDefinition` entry to `shared/constants/storyBible/`.
2. Define `code`, `type`, `regionId`, `prerequisites`, `objectives[]`, `rewards[]`, and `discovery`.
3. Mark any placeholder numerical economy values with `isProvisional: true`.
4. Run `npm --workspace=server run test` to validate schema integrity.
