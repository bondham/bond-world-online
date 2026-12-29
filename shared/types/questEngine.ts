// ============================================================================
// BOND WORLD ONLINE — STORY BIBLE & QUEST ENGINE V1.0 SHARED TYPES
// ============================================================================

export type StoryQuestType =
  | 'MAIN'
  | 'SIDE'
  | 'HUNTING'
  | 'COLLECTION'
  | 'EXPLORATION'
  | 'PUZZLE'
  | 'DUNGEON'
  | 'HIDDEN'
  | 'DAILY'
  | 'WEEKLY'
  | 'WORLD_EVENT'
  | 'GUILD';

export type StoryObjectiveType =
  | 'TALK_TO_NPC'
  | 'KILL_MONSTER'
  | 'COLLECT_ITEM'
  | 'INTERACT_OBJECT'
  | 'EXPLORE_AREA'
  | 'DISCOVER_LOCATION'
  | 'DEFEAT_BOSS'
  | 'DELIVER_ITEM'
  | 'SOLVE_PUZZLE'
  | 'CRAFT_ITEM'
  | 'ACTIVATE_MECHANISM'
  | 'SURVIVE_DURATION'
  | 'PARTY_OBJECTIVE'
  | 'CHOOSE_BRANCH';

export type StoryQuestStatus =
  | 'DISCOVERED'
  | 'ACTIVE'
  | 'READY_TO_TURN_IN'
  | 'COMPLETED'
  | 'FAILED'
  | 'ABANDONED';

export type StoryDiscoveryMethod =
  | 'NPC_DIALOGUE'
  | 'ANCIENT_BOOK'
  | 'HIDDEN_NOTE'
  | 'ENVIRONMENTAL_OBJECT'
  | 'SECRET_CAVE'
  | 'RUINS'
  | 'STATUE'
  | 'MONUMENT'
  | 'ENVIRONMENTAL_PUZZLE'
  | 'TIME_EVENT'
  | 'WEATHER_EVENT'
  | 'RARE_ENCOUNTER'
  | 'SPECIAL_ITEM'
  | 'QUEST_CHAIN';

export type TimeOfDay = 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';
export type WeatherType = 'CLEAR' | 'RAIN' | 'FOG' | 'SNOW' | 'SANDSTORM' | 'ECLIPSE';

export type StoryRegionId =
  | 'greenfield_village'
  | 'whispering_forest'
  | 'frostpeak_mountain'
  | 'sunken_desert'
  | 'shadow_kingdom'
  | 'celestial_realm';

export interface StoryRegionDefinition {
  id: StoryRegionId;
  chapter: number;
  name: string;
  titleTh: string;
  recommendedLevel: [number, number];
  mainStoryTitle: string;
  crystalName: string;
  bossId: string;
  bossName: string;
  connectedRegions: StoryRegionId[];
  legacyZoneId: string; // Maps seamlessly to existing 120x84 tilemap zone
}

export interface StoryObjectiveDefinition {
  code: string;
  orderIndex: number;
  type: StoryObjectiveType;
  description: string;
  targetId: string;
  requiredCount: number;
  isOptional?: boolean;
  isParallel?: boolean;
  dependsOnCode?: string;
  branchGroup?: string;
  condition?: {
    timeOfDay?: TimeOfDay;
    weather?: WeatherType;
    requiredItemId?: string;
    requiredStoryFlag?: string;
    minPartySize?: number;
  };
}

export interface StoryQuestRequirement {
  type:
    | 'LEVEL'
    | 'PREREQ_QUEST'
    | 'STORY_FLAG'
    | 'ITEM_OWNED'
    | 'REGION_DISCOVERED'
    | 'TIME_OF_DAY'
    | 'WEATHER'
    | 'REPUTATION';
  key: string;
  value?: string | number | boolean;
}

export interface StoryQuestChoice {
  choiceCode: string;
  label: string;
  consequenceText: string;
  exclusiveGroup: string;
  setsStoryFlags: Record<string, string | boolean | number>;
  nextQuestCode?: string;
  reputationDelta?: Record<string, number>;
}

export interface StoryQuestRewardDefinition {
  branchChoiceCode?: string;
  exp: number;
  gold: number;
  items: Array<{ itemId: string; quantity: number }>;
  storyFlags?: Record<string, string | boolean | number>;
  reputation?: Record<string, number>;
  unlockRegionId?: StoryRegionId;
  isProvisional?: boolean;
}

export interface StoryDiscoveryCondition {
  method: StoryDiscoveryMethod;
  locationId?: string;
  regionId?: StoryRegionId;
  interactObjectId?: string;
  npcId?: string;
  requiredItemId?: string;
  requiredTimeOfDay?: TimeOfDay;
  requiredWeather?: WeatherType;
  requiredPrereqQuest?: string;
  requiredStoryFlag?: string;
  clueText: string;
}

export interface StoryQuestDefinition {
  code: string;
  title: string;
  description: string;
  storyText: string;
  type: StoryQuestType;
  regionId: StoryRegionId;
  recommendedLevel: number;
  chainCode?: string;
  chainOrder?: number;
  isHidden?: boolean;
  isRepeatable?: boolean;
  partyEligible?: boolean;
  minPartySize?: number;
  maxPartySize?: number;
  abandonable?: boolean;
  giverNpcId?: string;
  turnInNpcId?: string;
  prerequisites: string[];
  requirements: StoryQuestRequirement[];
  objectives: StoryObjectiveDefinition[];
  choices?: StoryQuestChoice[];
  rewards: StoryQuestRewardDefinition[];
  discovery: StoryDiscoveryCondition;
  nextQuestCode?: string;
  loreEntryId?: string;
}

export interface StoryQuestChainDefinition {
  code: string;
  title: string;
  description: string;
  chapter?: number;
  isMainStory: boolean;
  regionId: StoryRegionId;
  questCodes: string[];
}

export interface StoryDialogueNode {
  id: string;
  text: string;
  requiredQuestCode?: string;
  requiredQuestStatus?: StoryQuestStatus;
  requiredStoryFlag?: string;
  forbiddenStoryFlag?: string;
  offersQuestCode?: string;
  completesQuestCode?: string;
  choices?: Array<{
    label: string;
    choiceCode?: string;
    questCode?: string;
    nextNodeId?: string;
    setsFlag?: Record<string, string | boolean>;
  }>;
}

export interface StoryNpcDefinition {
  id: string;
  name: string;
  title: string;
  regionId: StoryRegionId;
  tileX: number;
  tileY: number;
  schedule?: Partial<Record<TimeOfDay, { tileX: number; tileY: number; activity: string }>>;
  defaultDialogue: string;
  dialogueNodes: StoryDialogueNode[];
}

export interface BossPhaseDefinition {
  phaseNumber: number;
  hpThresholdPct: number; // e.g. 100, 65, 30
  attackPattern: string;
  telegraphMs: number;
  aoeRadius: number;
  cooldownMs: number;
  enrageMultiplier?: number;
}

export interface StoryBossDefinition {
  id: string;
  name: string;
  title: string;
  regionId: StoryRegionId;
  chapter: number;
  level: number;
  maxHp: number;
  questCode: string;
  minGroupSize: number;
  maxGroupSize: number;
  phases: BossPhaseDefinition[];
  isFinalBoss?: boolean;
}

export interface ExplorationDiscoveryPoint {
  id: string;
  name: string;
  regionId: StoryRegionId;
  tileX: number;
  tileY: number;
  kind:
    | 'ANCIENT_BOOK'
    | 'HIDDEN_NOTE'
    | 'STATUE'
    | 'MONUMENT'
    | 'SECRET_CAVE'
    | 'RUINS'
    | 'ALTAR'
    | 'MECHANISM';
  clueText: string;
  loreTitle: string;
  loreBody: string;
  unlocksQuestCode?: string;
  requiredTimeOfDay?: TimeOfDay;
  requiredWeather?: WeatherType;
  requiredItemId?: string;
}

export interface LoreEntry {
  id: string;
  title: string;
  chapter: number;
  regionId: StoryRegionId;
  summary: string;
  unlockedByQuestCode?: string;
  unlockedByDiscoveryId?: string;
}

// ============================================================================
// AUTHORITATIVE SERVER RUNTIME & PERSISTENT RECORDS
// ============================================================================

export interface PlayerObjectiveState {
  objectiveCode: string;
  currentCount: number;
  requiredCount: number;
  isCompleted: boolean;
  isOptional: boolean;
}

export interface PlayerQuestInstance {
  characterId: string;
  questCode: string;
  status: StoryQuestStatus;
  chosenBranchCode?: string;
  acceptedAt: number;
  completedAt?: number;
  resetWindowKey?: string;
  objectives: Record<string, PlayerObjectiveState>;
}

export interface QuestRewardClaimRecord {
  characterId: string;
  questCode: string;
  claimKey: string;
  branchChoiceCode?: string;
  exp: number;
  gold: number;
  items: Array<{ itemId: string; quantity: number }>;
  claimedAt: number;
}

export interface PartyQuestMemberRecord {
  characterId: string;
  joinedAt: number;
  contributionScore: number;
  isEligible: boolean;
  hasClaimedReward: boolean;
  leftAt?: number;
}

export interface PartyQuestRecord {
  partyId: string;
  questCode: string;
  leaderCharId: string;
  status: StoryQuestStatus;
  sharedObjectives: Record<string, PlayerObjectiveState>;
  members: Record<string, PartyQuestMemberRecord>;
  createdAt: number;
  completedAt?: number;
}

export interface WorldClockState {
  dayNumber: number;
  hour: number; // 0..23
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  activeWorldEvents: string[];
}

export interface QuestAuditEntry {
  id: string;
  characterId: string;
  eventType:
    | 'DISCOVER'
    | 'ACCEPT'
    | 'PROGRESS'
    | 'CHOICE'
    | 'COMPLETE'
    | 'REWARD_CLAIM'
    | 'ABANDON'
    | 'PARTY_SYNC'
    | 'REJECTED_FORGERY';
  questCode: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

/**
 * Trusted server-side game events only — client requests CANNOT forge these!
 */
export type TrustedGameEvent =
  | {
      kind: 'MONSTER_KILLED';
      characterId: string;
      monsterId: string;
      regionId: StoryRegionId;
      partyId?: string;
      serverIssued: true;
    }
  | {
      kind: 'BOSS_DEFEATED';
      bossId: string;
      regionId: StoryRegionId;
      contributors: Array<{ characterId: string; damageDealt: number }>;
      partyId?: string;
      serverIssued: true;
    }
  | {
      kind: 'ITEM_COLLECTED';
      characterId: string;
      itemId: string;
      quantity: number;
      serverIssued: true;
    }
  | {
      kind: 'NPC_TALKED';
      characterId: string;
      npcId: string;
      regionId: StoryRegionId;
      serverIssued: true;
    }
  | {
      kind: 'OBJECT_INTERACTED';
      characterId: string;
      objectId: string;
      regionId: StoryRegionId;
      serverIssued: true;
    }
  | {
      kind: 'AREA_ENTERED';
      characterId: string;
      regionId: StoryRegionId;
      locationId?: string;
      serverIssued: true;
    }
  | {
      kind: 'PUZZLE_SOLVED';
      characterId: string;
      puzzleId: string;
      regionId: StoryRegionId;
      serverIssued: true;
    }
  | {
      kind: 'ITEM_CRAFTED';
      characterId: string;
      itemId: string;
      serverIssued: true;
    }
  | {
      kind: 'MECHANISM_ACTIVATED';
      characterId: string;
      mechanismId: string;
      regionId: StoryRegionId;
      serverIssued: true;
    }
  | {
      kind: 'SURVIVAL_TICK';
      characterId: string;
      encounterId: string;
      secondsSurvived: number;
      serverIssued: true;
    }
  | {
      kind: 'ITEM_DELIVERED';
      characterId: string;
      npcId: string;
      itemId: string;
      quantity: number;
      serverIssued: true;
    };
