import type { CraftingRecipe, QuestDefinition } from '../types/game.ts';

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'quest_slime_outbreak',
    title: 'กำจัดสไลม์บุกชานเมือง',
    giverNpcId: 'npc_elder_rowan',
    description:
      'สไลม์เขียวออกมารวมตัวนอกประตูตะวันออกเมืองบอนด์เฮเวน กำจัดสไลม์เขียว 3 ตัวเพื่อให้เส้นทางปลอดภัย',
    recommendedLevel: 1,
    objective: {
      type: 'kill',
      targetId: 'slime',
      targetName: 'สไลม์เขียว',
      required: 3,
    },
    rewardExp: 120,
    rewardGold: 60,
    rewardItemId: 'iron_shortsword',
  },
  {
    id: 'quest_alchemist_gel',
    title: 'เก็บเจลสไลม์ปรุงยา',
    giverNpcId: 'npc_mara_merchant',
    description:
      'รวบรวม Slime Gel 3 ชิ้นจากสไลม์เขียว เพื่อให้มาร่านำไปปรุงยาฟื้นพลังให้ชาวเมือง',
    recommendedLevel: 2,
    objective: {
      type: 'collect',
      targetId: 'slime_gel',
      targetName: 'เจลสไลม์',
      required: 3,
    },
    rewardExp: 140,
    rewardGold: 85,
    rewardItemId: 'hp_potion_large',
  },
  {
    id: 'quest_forge_tusk',
    title: 'ส่งเขี้ยวหมูป่าให้ช่างตีเหล็ก',
    giverNpcId: 'npc_elder_rowan',
    description:
      'นำ Wild Boar Tusk 1 ชิ้นไปมอบให้ช่างตีเหล็กโทริน เพื่อใช้เสริมความแข็งแกร่งของอาวุธ',
    recommendedLevel: 3,
    objective: {
      type: 'deliver',
      targetId: 'npc_forge_torin',
      targetName: 'โทริน (ช่างตีเหล็ก)',
      required: 1,
      deliverItemId: 'boar_tusk',
    },
    rewardExp: 180,
    rewardGold: 110,
    rewardItemId: 'leather_jerkin',
  },
  {
    id: 'quest_explore_ruins',
    title: 'สำรวจเมืองร้างเอลเดอร์เกต',
    giverNpcId: 'npc_elder_rowan',
    description:
      'เดินทางไปทางตะวันออกผ่านป่ามรกต เพื่อค้นพบ พื้นที่ 03: เมืองร้างเอลเดอร์เกต',
    recommendedLevel: 8,
    objective: {
      type: 'explore',
      targetId: 'abandoned_city',
      targetName: 'เมืองร้างเอลเดอร์เกต',
      required: 1,
    },
    rewardExp: 350,
    rewardGold: 180,
    rewardItemId: 'windrunner_greaves',
  },
  {
    id: 'quest_skeleton_purge',
    title: 'กวาดล้างโครงกระดูกเมืองร้าง',
    giverNpcId: 'npc_elder_rowan',
    description:
      'ทหารโครงกระดูกเดินเพ่นพ่านอยู่ในเมืองร้างเอลเดอร์เกต จงกำจัดโครงกระดูกเมืองร้าง 3 ตัว',
    recommendedLevel: 10,
    objective: {
      type: 'kill',
      targetId: 'skeleton',
      targetName: 'โครงกระดูกเมืองร้าง',
      required: 3,
    },
    rewardExp: 720,
    rewardGold: 320,
    rewardItemId: 'ruin_knight_blade',
  },
  {
    id: 'quest_dark_knight_boss',
    title: 'เงามืดแห่งถ้ำชาโดว์ดีป',
    giverNpcId: 'npc_elder_rowan',
    description:
      'ลงใต้จากทุ่งกระซิบเข้าสู่ พื้นที่ 04: ถ้ำมืดชาโดว์ดีป และปราบมินิบอสอัศวินเงา',
    recommendedLevel: 18,
    objective: {
      type: 'kill',
      targetId: 'dark_knight',
      targetName: 'อัศวินเงาชาโดว์',
      required: 1,
    },
    rewardExp: 2000,
    rewardGold: 750,
    rewardItemId: 'shadowblade',
  },
  {
    id: 'quest_crimson_dragon',
    title: 'ตำนานมังกรแดงโบราณ',
    giverNpcId: 'npc_elder_rowan',
    description:
      'ข้ามทะเลทรายซันสกอร์ชสู่เกาะลึกลับเอเธอร์ และโค่นบอสมังกรแดงโบราณลงให้ได้',
    recommendedLevel: 30,
    objective: {
      type: 'kill',
      targetId: 'dragon',
      targetName: 'มังกรแดงโบราณ',
      required: 1,
    },
    rewardExp: 6500,
    rewardGold: 2000,
    rewardItemId: 'aether_crown',
  },
];

export const QUESTS_BY_ID: Record<string, QuestDefinition> = Object.fromEntries(
  QUEST_CATALOG.map((q) => [q.id, q])
);

export const MERCHANT_SHOP_ITEMS: string[] = [
  'hp_potion_small',
  'mp_potion_small',
  'hp_potion_large',
  'iron_shortsword',
  'leather_jerkin',
  'leather_cap',
  'wanderer_boots',
  'iron_helm',
];

export const BLACKSMITH_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_iron_shortsword',
    resultItemId: 'iron_shortsword',
    goldCost: 50,
    materials: [{ itemId: 'boar_tusk', quantity: 2 }],
  },
  {
    id: 'craft_forest_fang',
    resultItemId: 'forest_fang_blade',
    goldCost: 140,
    materials: [
      { itemId: 'wolf_pelt', quantity: 2 },
      { itemId: 'boar_tusk', quantity: 2 },
    ],
  },
  {
    id: 'craft_ruin_knight_blade',
    resultItemId: 'ruin_knight_blade',
    goldCost: 300,
    materials: [
      { itemId: 'ancient_bone', quantity: 3 },
      { itemId: 'orc_iron_shard', quantity: 2 },
    ],
  },
  {
    id: 'craft_obsidian_plate',
    resultItemId: 'obsidian_plate',
    goldCost: 420,
    materials: [
      { itemId: 'orc_iron_shard', quantity: 3 },
      { itemId: 'shadow_core', quantity: 1 },
    ],
  },
  {
    id: 'craft_dragonbone_sword',
    resultItemId: 'dragonbone_greatsword',
    goldCost: 900,
    materials: [
      { itemId: 'dragon_scale', quantity: 2 },
      { itemId: 'shadow_core', quantity: 2 },
    ],
  },
];
