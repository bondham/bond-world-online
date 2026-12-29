import {
  MAP_HEIGHT,
  MAP_WIDTH,
  SOLID_TILES,
  TileType,
  type WorldInteractable,
} from '@bond-world/shared';

export interface BuiltWorldMap {
  width: number;
  height: number;
  tiles: TileType[][];
  spawnTile: { x: number; y: number };
  interactables: WorldInteractable[];
}

export const TILE_MINIMAP_COLORS: Record<TileType, string> = {
  [TileType.Grass]: '#4f8f45',
  [TileType.GrassFlower]: '#63a852',
  [TileType.GrassDark]: '#376e35',
  [TileType.DirtPath]: '#b58958',
  [TileType.Cobble]: '#8c96a6',
  [TileType.Water]: '#2665a8',
  [TileType.Bridge]: '#a67042',
  [TileType.Tree]: '#24592c',
  [TileType.PineTree]: '#1a4731',
  [TileType.Rock]: '#697382',
  [TileType.Fence]: '#966134',
  [TileType.WallStone]: '#5c6678',
  [TileType.RoofRed]: '#b33840',
  [TileType.RoofBlue]: '#3969a6',
  [TileType.HouseWall]: '#d9c8a9',
  [TileType.HouseDoor]: '#784727',
  [TileType.Bush]: '#3d8f42',
  [TileType.Fountain]: '#4ea5f0',
  [TileType.Signpost]: '#c7925b',
  [TileType.Sand]: '#d9c084',
  [TileType.CaveFloor]: '#3b3745',
  [TileType.CaveWall]: '#1f1c26',
  [TileType.RuinsFloor]: '#646a73',
  [TileType.Cactus]: '#2f8a47',
  [TileType.MysticGrass]: '#2f7a78',
  [TileType.ShrineTile]: '#4de3e8',
};

/**
 * Builds the seamless 120x84 6-Region Open World:
 * - AREA 01: Bondhaven Starting Town (0..31, 0..26)
 * - AREA 02: Green Forest (32..67, 0..41) & Whispering Glade (0..31, 27..52)
 * - AREA 03: Abandoned City — Eldergate Ruins (68..119, 0..41)
 * - AREA 04: Dark Cave — Shadowdeep Cavern (0..41, 53..83)
 * - AREA 05: Desert Wasteland — Sunscorch Wastes (42..83, 42..83)
 * - AREA 06: Mysterious Island — Aether Isle (84..119, 42..83)
 */
export function buildInitialWorldMap(): BuiltWorldMap {
  const tiles: TileType[][] = Array.from({ length: MAP_HEIGHT }, (_, y) =>
    Array.from({ length: MAP_WIDTH }, (_, x) => {
      const hash = (x * 37 + y * 17) % 19;
      // AREA 04: Dark Cave
      if (x <= 41 && y >= 53) {
        return TileType.CaveFloor;
      }
      // AREA 05: Desert Wasteland
      if (x >= 42 && x <= 83 && y >= 42) {
        return TileType.Sand;
      }
      // AREA 06: Mysterious Island (ocean surrounded)
      if (x >= 84 && y >= 42) {
        return TileType.Water;
      }
      // AREA 03: Abandoned City
      if (x >= 68 && y <= 41) {
        return hash % 4 === 0 ? TileType.GrassDark : TileType.RuinsFloor;
      }
      // AREA 01 & AREA 02: Grasslands & Forest
      if (x >= 32 || y >= 27) {
        if (hash === 0) return TileType.GrassFlower;
        if (hash % 3 === 0) return TileType.GrassDark;
        return TileType.Grass;
      }
      return hash === 0 ? TileType.GrassFlower : TileType.Grass;
    })
  );

  const fillRect = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tile: TileType
  ) => {
    for (let y = Math.max(0, y1); y <= Math.min(MAP_HEIGHT - 1, y2); y++) {
      for (let x = Math.max(0, x1); x <= Math.min(MAP_WIDTH - 1, x2); x++) {
        tiles[y][x] = tile;
      }
    }
  };

  const setTile = (x: number, y: number, tile: TileType) => {
    if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
      tiles[y][x] = tile;
    }
  };

  // World outer border
  for (let x = 0; x < MAP_WIDTH; x++) {
    setTile(x, 0, x >= 68 ? TileType.WallStone : TileType.PineTree);
    setTile(x, 1, x >= 68 ? TileType.WallStone : TileType.Tree);
    setTile(x, MAP_HEIGHT - 1, x <= 41 ? TileType.CaveWall : x >= 84 ? TileType.Water : TileType.Rock);
    setTile(x, MAP_HEIGHT - 2, x <= 41 ? TileType.CaveWall : x >= 84 ? TileType.Water : TileType.Rock);
  }
  for (let y = 0; y < MAP_HEIGHT; y++) {
    setTile(0, y, y >= 53 ? TileType.CaveWall : TileType.PineTree);
    setTile(1, y, y >= 53 ? TileType.CaveWall : TileType.Tree);
    setTile(MAP_WIDTH - 1, y, y >= 42 ? TileType.Water : TileType.WallStone);
    setTile(MAP_WIDTH - 2, y, y >= 42 ? TileType.Water : TileType.WallStone);
  }

  // ===== AREA 01: STARTING TOWN (BONDHAVEN) [3..30, 3..25] =====
  fillRect(3, 3, 30, 3, TileType.WallStone);
  fillRect(3, 25, 30, 25, TileType.WallStone);
  fillRect(3, 3, 3, 25, TileType.WallStone);
  fillRect(30, 3, 30, 25, TileType.WallStone);

  // East Gate -> Green Forest | South Gate -> Whispering Glade
  fillRect(30, 12, 30, 15, TileType.Cobble);
  fillRect(14, 25, 17, 25, TileType.Cobble);

  // Central Cobblestone Town Square & Roads
  fillRect(11, 10, 21, 17, TileType.Cobble);
  fillRect(5, 13, 30, 14, TileType.Cobble);
  fillRect(15, 5, 16, 25, TileType.Cobble);
  setTile(16, 13, TileType.Fountain);

  const buildHouse = (
    x: number,
    y: number,
    w: number,
    roof: typeof TileType.RoofRed | typeof TileType.RoofBlue,
    doorOffsetX: number
  ) => {
    fillRect(x, y, x + w - 1, y + 1, roof);
    fillRect(x, y + 2, x + w - 1, y + 2, TileType.HouseWall);
    setTile(x + doorOffsetX, y + 2, TileType.HouseDoor);
  };

  buildHouse(6, 5, 5, TileType.RoofBlue, 2); // Healer Sanctuary
  buildHouse(21, 5, 6, TileType.RoofRed, 2); // Blacksmith Forge
  buildHouse(6, 19, 5, TileType.RoofBlue, 2); // Merchant Shop
  buildHouse(22, 19, 5, TileType.RoofRed, 2); // Bank & Vault Hall

  fillRect(25, 9, 28, 11, TileType.Water);
  setTile(26, 11, TileType.Bridge);

  fillRect(5, 9, 9, 9, TileType.Fence);
  setTile(6, 10, TileType.GrassFlower);
  setTile(8, 10, TileType.GrassFlower);
  setTile(12, 6, TileType.Bush);
  setTile(19, 6, TileType.Bush);
  setTile(12, 21, TileType.Bush);
  setTile(19, 21, TileType.Bush);

  setTile(14, 11, TileType.Signpost);
  setTile(29, 11, TileType.Signpost);
  setTile(13, 24, TileType.Signpost);

  // ===== AREA 02: GREEN FOREST & WHISPERING GLADE =====
  fillRect(31, 13, 72, 14, TileType.DirtPath); // Main East Highway -> Abandoned City
  fillRect(46, 6, 47, 14, TileType.DirtPath);
  fillRect(40, 14, 41, 46, TileType.DirtPath); // South Highway -> Desert Wasteland
  fillRect(15, 26, 16, 56, TileType.DirtPath); // South Road -> Dark Cave entrance
  fillRect(15, 36, 41, 37, TileType.DirtPath);

  // Forest Stream with bridges
  fillRect(51, 3, 52, 41, TileType.Water);
  fillRect(51, 13, 52, 14, TileType.Bridge);
  fillRect(51, 32, 52, 33, TileType.Bridge);
  fillRect(53, 32, 66, 33, TileType.DirtPath);

  // Forest trees & rocks
  const isProtectedForest = (x: number, y: number): boolean => {
    const t = tiles[y][x];
    if (
      t === TileType.DirtPath ||
      t === TileType.Cobble ||
      t === TileType.Water ||
      t === TileType.Bridge
    ) {
      return true;
    }
    if (x >= 3 && x <= 30 && y >= 3 && y <= 25) return true;
    if (x >= 33 && x <= 44 && y >= 8 && y <= 19) return true;
    if (x >= 43 && x <= 50 && y >= 4 && y <= 10) return true;
    if (x >= 34 && x <= 48 && y >= 25 && y <= 35) return true;
    if (x >= 54 && x <= 65 && y >= 16 && y <= 30) return true;
    if (x >= 8 && x <= 26 && y >= 30 && y <= 46) return true;
    return false;
  };

  for (let y = 2; y <= 51; y++) {
    for (let x = 2; x <= 67; x++) {
      if (x >= 42 && y >= 42) continue;
      if (isProtectedForest(x, y)) continue;
      const v = (x * 73 + y * 41 + x * y * 7) % 23;
      if (v < 5) {
        setTile(x, y, v % 2 === 0 ? TileType.Tree : TileType.PineTree);
      } else if (v === 6) {
        setTile(x, y, TileType.Rock);
      } else if (v === 7) {
        setTile(x, y, TileType.Bush);
      }
    }
  }

  // ===== AREA 03: ABANDONED CITY — ELDERGATE RUINS [68..117, 2..41] =====
  // Ruined city perimeter wall with West Gate
  fillRect(68, 2, 68, 41, TileType.WallStone);
  fillRect(68, 12, 68, 15, TileType.RuinsFloor); // West Gate from Green Forest
  fillRect(68, 41, 117, 41, TileType.WallStone);
  fillRect(76, 41, 79, 41, TileType.RuinsFloor); // South Gate -> Desert Wasteland

  // Main ruined boulevards
  fillRect(69, 13, 112, 15, TileType.Cobble);
  fillRect(90, 5, 92, 36, TileType.Cobble);
  fillRect(77, 15, 78, 44, TileType.DirtPath);

  // Ruined buildings & courtyards
  buildHouse(73, 5, 6, TileType.RoofRed, 2);
  buildHouse(82, 5, 5, TileType.RoofBlue, 2);
  buildHouse(97, 6, 7, TileType.RoofRed, 3);
  buildHouse(73, 21, 6, TileType.RoofBlue, 2);
  buildHouse(98, 22, 6, TileType.RoofRed, 2);
  // Crumbled stone pillars & rubble
  setTile(86, 20, TileType.WallStone);
  setTile(86, 26, TileType.WallStone);
  setTile(95, 20, TileType.WallStone);
  setTile(95, 26, TileType.WallStone);
  setTile(108, 28, TileType.Rock);
  setTile(111, 8, TileType.Rock);
  setTile(70, 11, TileType.Signpost);

  // ===== AREA 04: DARK CAVE — SHADOWDEEP CAVERN [2..41, 53..81] =====
  // Solid cave walls around dungeon perimeter with North Mouth from Whispering Glade
  fillRect(2, 53, 41, 54, TileType.CaveWall);
  fillRect(14, 53, 17, 54, TileType.CaveFloor); // Cave Mouth
  fillRect(40, 53, 41, 81, TileType.CaveWall);
  fillRect(40, 66, 41, 69, TileType.CaveFloor); // East Cavern Tunnel -> Desert Wasteland

  // Interior cave pillars & chambers
  fillRect(2, 55, 5, 81, TileType.CaveWall);
  fillRect(6, 62, 12, 64, TileType.CaveWall);
  fillRect(22, 58, 26, 62, TileType.CaveWall);
  fillRect(22, 72, 27, 74, TileType.CaveWall);
  setTile(13, 55, TileType.Signpost);

  // ===== AREA 05: DESERT WASTELAND — SUNSCORCH WASTES [42..83, 42..81] =====
  // Ancient desert roads connecting Forest (north), Cave (west), City (north-east), Island Bridge (east)
  fillRect(42, 67, 83, 68, TileType.DirtPath);
  fillRect(60, 42, 61, 68, TileType.DirtPath);
  fillRect(40, 44, 61, 45, TileType.DirtPath);
  fillRect(61, 44, 78, 45, TileType.DirtPath);

  // Desert Oasis
  fillRect(50, 52, 55, 56, TileType.Water);
  setTile(49, 53, TileType.Grass);
  setTile(56, 54, TileType.Grass);

  // Ancient Desert Ruins Pillars & Cacti
  const desertObstacles: Array<[number, number, TileType]> = [
    [46, 48, TileType.Cactus],
    [48, 60, TileType.Cactus],
    [54, 74, TileType.Cactus],
    [66, 50, TileType.Cactus],
    [72, 60, TileType.Cactus],
    [77, 73, TileType.Cactus],
    [65, 56, TileType.WallStone],
    [69, 56, TileType.WallStone],
    [65, 62, TileType.WallStone],
    [69, 62, TileType.WallStone],
    [45, 76, TileType.Rock],
    [74, 49, TileType.Rock],
  ];
  for (const [cx, cy, ct] of desertObstacles) {
    setTile(cx, cy, ct);
  }
  setTile(44, 65, TileType.Signpost);

  // ===== AREA 06: MYSTERIOUS ISLAND — AETHER ISLE [84..117, 42..81] =====
  // Island landmass surrounded by ocean water
  fillRect(92, 48, 114, 76, TileType.MysticGrass);
  fillRect(90, 53, 91, 71, TileType.Sand); // Western beach
  fillRect(114, 52, 115, 72, TileType.Sand); // Eastern beach

  // Long Wooden Sea-Bridge connecting Desert Coast (x=83) -> Mysterious Island (x=92)
  fillRect(83, 66, 92, 69, TileType.Bridge);

  // Central Glowing Aether Sanctum Plaza
  fillRect(98, 56, 108, 66, TileType.ShrineTile);
  fillRect(92, 67, 102, 68, TileType.Cobble);
  fillRect(102, 66, 103, 68, TileType.Cobble);

  // Island mystic trees & rocks
  setTile(94, 50, TileType.PineTree);
  setTile(96, 51, TileType.PineTree);
  setTile(111, 50, TileType.PineTree);
  setTile(112, 73, TileType.PineTree);
  setTile(95, 73, TileType.Rock);
  setTile(93, 65, TileType.Signpost);

  const interactables: WorldInteractable[] = [
    // ป้ายบอกทางในโลก
    {
      id: 'sign_town_square',
      type: 'sign',
      name: 'ป้ายประกาศเมืองบอนด์เฮเวน',
      tileX: 14,
      tileY: 11,
      dialogue: [
        'ยินดีต้อนรับสู่ เมืองบอนด์เฮเวน — เมืองเริ่มต้นแห่ง Bond World Online!',
        'ประตูตะวันออก: ป่ามรกต -> เมืองร้างเอลเดอร์เกต | ประตูใต้: ทุ่งกระซิบ -> ถ้ำมืด -> ทะเลทรายเพลิง -> เกาะลึกลับ',
        'ควบคุมด้วยเมาส์แบบ RO (คลิกพื้นเพื่อเดิน คลิกมอนสเตอร์เพื่อโจมตี คลิก NPC เพื่อคุย) หรือกด [Q] เควสต์ [I] กระเป๋า [C] สถานะ [M] แผนที่',
      ],
    },
    {
      id: 'sign_east_gate',
      type: 'sign',
      name: 'ป้ายเตือนประตูตะวันออก',
      tileX: 29,
      tileY: 11,
      dialogue: [
        'คำเตือน: กำลังออกจากเขตปลอดภัยของเมืองบอนด์เฮเวน!',
        'ด้านหน้าคือ ป่ามรกต (Lv. 1–10) เดินตรงไปทางตะวันออกต่อจะเข้าสู่ พื้นที่ 03: เมืองร้างเอลเดอร์เกต',
      ],
    },
    {
      id: 'sign_south_gate',
      type: 'sign',
      name: 'ป้ายบอกทางประตูใต้',
      tileX: 13,
      tileY: 24,
      dialogue: [
        'ทุ่งกระซิบอยู่ทางทิศใต้ และหากลงใต้ต่อไปจะพบทางเข้า พื้นที่ 04: ถ้ำมืดชาโดว์ดีป',
      ],
    },
    {
      id: 'sign_ruins_gate',
      type: 'sign',
      name: 'ศิลาจารึกเมืองร้างเอลเดอร์เกต',
      tileX: 70,
      tileY: 11,
      dialogue: [
        'พื้นที่ 03: เมืองร้างเอลเดอร์เกต (Lv. 10–20) โปรดระวังโครงกระดูกและนักรบออร์ค!',
      ],
    },
    {
      id: 'sign_cave_mouth',
      type: 'sign',
      name: 'ป้ายเตือนถ้ำชาโดว์ดีป',
      tileX: 13,
      tileY: 55,
      dialogue: [
        'พื้นที่ 04: ถ้ำมืดชาโดว์ดีป (Lv. 16–28) มินิบอสอัศวินเงาชาโดว์เฝ้าอยู่ในห้องโถงด้านล่าง!',
      ],
    },
    {
      id: 'sign_desert_entry',
      type: 'sign',
      name: 'หลักเขตทะเลทรายซันสกอร์ช',
      tileX: 44,
      tileY: 65,
      dialogue: [
        'พื้นที่ 05: ทะเลทรายซันสกอร์ช (Lv. 24–40) ข้ามสะพานทะเลทางตะวันออกเพื่อไปยัง พื้นที่ 06: เกาะลึกลับเอเธอร์!',
      ],
    },
    {
      id: 'sign_aether_isle',
      type: 'sign',
      name: 'แท่นจารึกวิหารเอเธอร์',
      tileX: 93,
      tileY: 65,
      dialogue: [
        'พื้นที่ 06: เกาะลึกลับเอเธอร์ (Lv. 35–100) บอสมังกรแดงโบราณเฝ้าแท่นวิหารศักดิ์สิทธิ์อยู่เบื้องหน้า!',
      ],
    },

    // NPC ในเมือง (ครบทุกอาชีพ)
    {
      id: 'npc_elder_rowan',
      type: 'npc',
      name: 'ผู้เฒ่าโรแวน',
      role: 'Quest Giver',
      tileX: 15,
      tileY: 11,
      dialogue: [
        'ยินดีต้อนรับนักผจญภัย! ข้ามีภารกิจทั่วทั้ง 6 ดินแดนให้เจ้าเลือกทำ เปิดกระดานเควสต์เพื่อรับภารกิจและรางวัลได้เลย',
      ],
    },
    {
      id: 'npc_sister_lyra',
      type: 'npc',
      name: 'ซิสเตอร์ไลร่า',
      role: 'Healer',
      tileX: 8,
      tileY: 8,
      dialogue: [
        'ขอแสงศักดิ์สิทธิ์แห่งบอนด์เฮเวนฟื้นฟูกำลังให้เจ้า! HP และ MP ของเจ้าถูกฟื้นฟูเต็ม 100% แล้ว',
      ],
    },
    {
      id: 'npc_forge_torin',
      type: 'npc',
      name: 'โทริน',
      role: 'Blacksmith',
      tileX: 23,
      tileY: 8,
      dialogue: [
        'นำทองและวัตถุดิบจากมอนสเตอร์มาให้ข้า ข้าจะตีอาวุธและชุดเกราะระดับตำนานให้เจ้าเอง!',
      ],
    },
    {
      id: 'npc_mara_merchant',
      type: 'npc',
      name: 'มาร่า',
      role: 'Merchant',
      tileX: 8,
      tileY: 22,
      dialogue: [
        'ยินดีต้อนรับสู่ร้านค้าของมาร่า! เลือกซื้อยาและอุปกรณ์ หรือขายของดรอปจากมอนสเตอร์เป็นทองได้ทันที',
      ],
    },
    {
      id: 'npc_bram_banker',
      type: 'npc',
      name: 'แบรม',
      role: 'Banker',
      tileX: 24,
      tileY: 22,
      dialogue: [
        'ยินดีต้อนรับสู่คลังธนาคารบอนด์เฮเวน ฝากเก็บไอเทมล้ำค่าของเจ้าอย่างปลอดภัยได้ทุกเมื่อ!',
      ],
    },

    // หีบสมบัติลับตามโซนต่างๆ
    {
      id: 'chest_green_forest',
      type: 'chest',
      name: 'หีบสมบัติป่ามรกต',
      tileX: 48,
      tileY: 6,
      dialogue: ['คุณค้นพบหีบสมบัติป่ามรกต!'],
      chestLoot: { gold: 75, itemId: 'forest_fang_blade' },
    },
    {
      id: 'chest_abandoned_city',
      type: 'chest',
      name: 'หีบสมบัติเมืองร้าง',
      tileX: 109,
      tileY: 9,
      dialogue: ['คุณเปิดหีบสมบัติโบราณแห่งเอลเดอร์เกต!'],
      chestLoot: { gold: 220, itemId: 'ruin_knight_blade' },
    },
    {
      id: 'chest_dark_cave',
      type: 'chest',
      name: 'หีบสมบัติถ้ำมืด',
      tileX: 10,
      tileY: 77,
      dialogue: ['คุณปลดล็อกหีบสมบัติแห่งถ้ำชาโดว์ดีป!'],
      chestLoot: { gold: 400, itemId: 'obsidian_plate' },
    },
    {
      id: 'chest_mysterious_island',
      type: 'chest',
      name: 'หีบสมบัติตำนานเอเธอร์',
      tileX: 111,
      tileY: 54,
      dialogue: ['คุณค้นพบหีบสมบัติในตำนานแห่งเกาะเอเธอร์!'],
      chestLoot: { gold: 800, itemId: 'aether_crown' },
    },
  ];

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles,
    spawnTile: { x: 16, y: 15 },
    interactables,
  };
}

export function isTileSolid(tile: TileType): boolean {
  return SOLID_TILES.has(tile);
}
