export type Direction = 'down' | 'up' | 'left' | 'right';

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'helmet'
  | 'boots'
  | 'accessory'
  | 'potion'
  | 'quest'
  | 'material';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type EquipmentSlot = 'weapon' | 'armor' | 'helmet' | 'boots' | 'accessory';

export type JobClassId =
  | 'novice'
  | 'swordsman'
  | 'mage'
  | 'archer'
  | 'acolyte'
  | 'thief';

export type AttributeKey =
  | 'strength'
  | 'agility'
  | 'vitality'
  | 'intelligence'
  | 'dexterity'
  | 'luck';

export interface ItemBonuses {
  attack?: number;
  magicAttack?: number;
  defense?: number;
  magicDefense?: number;
  maxHp?: number;
  maxMp?: number;
  speed?: number;
  critRate?: number;
  strength?: number;
  agility?: number;
  vitality?: number;
  intelligence?: number;
  dexterity?: number;
  luck?: number;
}

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  stackable: boolean;
  maxStack: number;
  value: number;
  requiredLevel?: number;
  equipSlot?: EquipmentSlot;
  bonuses?: ItemBonuses;
  healHp?: number;
  healMp?: number;
  iconColor: string;
  iconGlyph: string;
}

export interface InventoryItemInstance {
  uid: string;
  itemId: string;
  quantity: number;
}

export type EquipmentState = Partial<Record<EquipmentSlot, InventoryItemInstance>>;

export interface CharacterAttributes {
  strength: number;
  agility: number;
  vitality: number;
  intelligence: number;
  dexterity: number;
  luck: number;
}

export interface DerivedStats {
  maxHp: number;
  maxMp: number;
  attack: number;
  magicAttack: number;
  defense: number;
  magicDefense: number;
  hit: number;
  flee: number;
  aspd: number; // 150..193 RO-style ASPD scale
  speed: number;
  critRate: number; // 0..1
}

export type QuestState = 'not_started' | 'in_progress' | 'completed' | 'claimed';

export type QuestObjectiveType = 'kill' | 'collect' | 'explore' | 'deliver';

export interface QuestObjective {
  type: QuestObjectiveType;
  targetId: string; // monsterTemplateId, itemId, zoneId, or npcId
  targetName: string;
  required: number;
  deliverItemId?: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  giverNpcId: string;
  description: string;
  recommendedLevel: number;
  objective: QuestObjective;
  rewardExp: number;
  rewardGold: number;
  rewardItemId?: string;
}

export interface PlayerQuestRecord {
  questId: string;
  state: QuestState;
  progress: number;
}

export interface CraftingRecipe {
  id: string;
  resultItemId: string;
  goldCost: number;
  materials: Array<{ itemId: string; quantity: number }>;
}

export interface PlayerState {
  id: string;
  name: string;
  jobClass: JobClassId;
  level: number;
  exp: number;
  expToNext: number;
  jobLevel: number;
  jobExp: number;
  jobExpToNext: number;
  hp: number;
  mp: number;
  gold: number;
  attributePoints: number;
  skillPoints: number;
  attributes: CharacterAttributes;
  stats: DerivedStats;
  zoneId: string;
  x: number;
  y: number;
  facing: Direction;
  inventory: InventoryItemInstance[];
  bank: InventoryItemInstance[];
  equipment: EquipmentState;
  quests: Record<string, PlayerQuestRecord>;
  discoveredZones: string[];
  openedChests: string[];
}

export type MonsterAIState =
  | 'idle'
  | 'patrol'
  | 'chase'
  | 'attack'
  | 'return'
  | 'dead';

export interface DropEntry {
  itemId: string;
  chance: number; // 0..1
  minQty: number;
  maxQty: number;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldownMs: number;
  leashRange: number;
  expReward: number;
  goldMin: number;
  goldMax: number;
  respawnMs: number;
  spriteKey: string;
  isBoss?: boolean;
  isMiniBoss?: boolean;
  specialCooldownMs?: number;
  specialRadius?: number;
  specialName?: string;
  drops: DropEntry[];
}

export interface ZoneDefinition {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  safeZone: boolean;
  recommendedLevel: [number, number];
  bounds: { x1: number; y1: number; x2: number; y2: number }; // in tiles
}

export interface WorldInteractable {
  id: string;
  type: 'sign' | 'npc' | 'chest' | 'fountain';
  name: string;
  role?: 'Town Guide' | 'Quest Giver' | 'Merchant' | 'Blacksmith' | 'Healer' | 'Banker';
  tileX: number;
  tileY: number;
  dialogue: string[];
  chestLoot?: { gold: number; itemId: string };
}

export interface ChatMessage {
  id: string;
  channel: 'system' | 'local' | 'global' | 'combat' | 'loot' | 'quest';
  sender: string;
  text: string;
  timestamp: number;
}
