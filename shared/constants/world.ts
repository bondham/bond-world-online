import type { ZoneDefinition } from '../types/game.ts';

export const TILE_SIZE = 32;
export const MAP_WIDTH = 120;
export const MAP_HEIGHT = 84;

export const TileType = {
  Grass: 0,
  GrassFlower: 1,
  GrassDark: 2,
  DirtPath: 3,
  Cobble: 4,
  Water: 5,
  Bridge: 6,
  Tree: 7,
  PineTree: 8,
  Rock: 9,
  Fence: 10,
  WallStone: 11,
  RoofRed: 12,
  RoofBlue: 13,
  HouseWall: 14,
  HouseDoor: 15,
  Bush: 16,
  Fountain: 17,
  Signpost: 18,
  Sand: 19,
  CaveFloor: 20,
  CaveWall: 21,
  RuinsFloor: 22,
  Cactus: 23,
  MysticGrass: 24,
  ShrineTile: 25,
} as const;

export type TileType = (typeof TileType)[keyof typeof TileType];

export const SOLID_TILES = new Set<TileType>([
  TileType.Water,
  TileType.Tree,
  TileType.PineTree,
  TileType.Rock,
  TileType.Fence,
  TileType.WallStone,
  TileType.RoofRed,
  TileType.RoofBlue,
  TileType.HouseWall,
  TileType.Fountain,
  TileType.CaveWall,
  TileType.Cactus,
]);

export const WORLD_ZONES: ZoneDefinition[] = [
  {
    id: 'starting_town',
    code: 'พื้นที่ 01',
    name: 'เมืองบอนด์เฮเวน',
    subtitle: 'เมืองเริ่มต้น — เขตปลอดภัย',
    safeZone: true,
    recommendedLevel: [1, 5],
    bounds: { x1: 0, y1: 0, x2: 31, y2: 26 },
  },
  {
    id: 'green_forest',
    code: 'พื้นที่ 02',
    name: 'ป่ามรกต',
    subtitle: 'ป่าเริ่มต้น — ลานล่ามอนสเตอร์',
    safeZone: false,
    recommendedLevel: [1, 10],
    bounds: { x1: 32, y1: 0, x2: 67, y2: 41 },
  },
  {
    id: 'south_meadow',
    code: 'พื้นที่ 02B',
    name: 'ทุ่งกระซิบ',
    subtitle: 'ชานเมืองทางใต้ — ทุ่งมอนสเตอร์',
    safeZone: false,
    recommendedLevel: [2, 10],
    bounds: { x1: 0, y1: 27, x2: 31, y2: 52 },
  },
  {
    id: 'abandoned_city',
    code: 'พื้นที่ 03',
    name: 'เมืองร้างเอลเดอร์เกต',
    subtitle: 'ซากเมืองโบราณ — โครงกระดูก & ออร์ค',
    safeZone: false,
    recommendedLevel: [10, 20],
    bounds: { x1: 68, y1: 0, x2: 119, y2: 41 },
  },
  {
    id: 'dark_cave',
    code: 'พื้นที่ 04',
    name: 'ถ้ำมืดชาโดว์ดีป',
    subtitle: 'ดันเจี้ยนใต้ดิน — มินิบอสอัศวินเงา',
    safeZone: false,
    recommendedLevel: [16, 28],
    bounds: { x1: 0, y1: 53, x2: 41, y2: 83 },
  },
  {
    id: 'desert_wasteland',
    code: 'พื้นที่ 05',
    name: 'ทะเลทรายซันสกอร์ช',
    subtitle: 'ทะเลทรายเพลิง — โบราณสถาน & มอนสเตอร์โหด',
    safeZone: false,
    recommendedLevel: [24, 40],
    bounds: { x1: 42, y1: 42, x2: 83, y2: 83 },
  },
  {
    id: 'mysterious_island',
    code: 'พื้นที่ 06',
    name: 'เกาะลึกลับเอเธอร์',
    subtitle: 'วิหารศักดิ์สิทธิ์ — บอสมังกรแดงโบราณ',
    safeZone: false,
    recommendedLevel: [35, 100],
    bounds: { x1: 84, y1: 42, x2: 119, y2: 83 },
  },
];

export const PLANNED_WORLD_REGIONS = [
  { id: 'starting_town', code: 'พื้นที่ 01', name: 'เมืองเริ่มต้น (บอนด์เฮเวน)', level: 'Lv. 1–5', status: 'เปิดแล้ว' },
  { id: 'green_forest', code: 'พื้นที่ 02', name: 'ป่ามรกต & ทุ่งกระซิบ', level: 'Lv. 1–10', status: 'เปิดแล้ว' },
  { id: 'abandoned_city', code: 'พื้นที่ 03', name: 'เมืองร้าง (เอลเดอร์เกต)', level: 'Lv. 10–20', status: 'เปิดแล้ว' },
  { id: 'dark_cave', code: 'พื้นที่ 04', name: 'ถ้ำมืด (ชาโดว์ดีป)', level: 'Lv. 16–28', status: 'เปิดแล้ว' },
  { id: 'desert_wasteland', code: 'พื้นที่ 05', name: 'ทะเลทรายเพลิง (ซันสกอร์ช)', level: 'Lv. 24–40', status: 'เปิดแล้ว' },
  { id: 'mysterious_island', code: 'พื้นที่ 06', name: 'เกาะลึกลับ (เอเธอร์)', level: 'Lv. 35–100', status: 'เปิดแล้ว' },
] as const;

export function getZoneAtTile(tileX: number, tileY: number): ZoneDefinition {
  for (const zone of WORLD_ZONES) {
    if (
      tileX >= zone.bounds.x1 &&
      tileX <= zone.bounds.x2 &&
      tileY >= zone.bounds.y1 &&
      tileY <= zone.bounds.y2
    ) {
      return zone;
    }
  }
  return WORLD_ZONES[0];
}
