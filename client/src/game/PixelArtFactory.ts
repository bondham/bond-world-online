import Phaser from 'phaser';
import { TILE_SIZE, TileType } from '@bond-world/shared';

/**
 * Generates crisp 16-bit retro pixel art textures on offscreen canvases.
 * All sprites & tiles are authored on a 16x16 pixel grid and scaled 2x (32x32)
 * with nearest-neighbor rendering so every pixel stays razor sharp.
 */
export class PixelArtFactory {
  private static createPixelCanvas(
    width: number,
    height: number
  ): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  private static px(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    scale = 2
  ): void {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * scale, oy + y * scale, w * scale, h * scale);
  }

  static generateAll(scene: Phaser.Scene): void {
    this.generateTileset(scene);
    this.generateHeroSheet(scene);
    this.generateNpcTextures(scene);
    this.generateMonsterTextures(scene);
    this.generateLootBag(scene);
    this.generateChestTextures(scene);
    this.generateSlashVfx(scene);
    this.generateInteractBubble(scene);
  }

  static generatePortraitDataUrl(): string {
    const { canvas, ctx } = this.createPixelCanvas(48, 48);
    // Warm parchment/navy retro portrait backdrop
    ctx.fillStyle = '#1b263b';
    ctx.fillRect(0, 0, 48, 48);
    ctx.fillStyle = '#283858';
    ctx.fillRect(3, 3, 42, 42);
    // Draw hero bust at 3x scale
    const s = 3;
    // Cape
    this.px(ctx, 0, 0, 3, 11, 10, 5, '#a62639', s);
    // Tunic
    this.px(ctx, 0, 0, 4, 11, 8, 5, '#2b5ea8', s);
    this.px(ctx, 0, 0, 7, 11, 2, 5, '#d4af37', s);
    // Neck & head
    this.px(ctx, 0, 0, 6, 9, 4, 2, '#f2c19b', s);
    this.px(ctx, 0, 0, 4, 4, 8, 6, '#f6cca8', s);
    // Hair
    this.px(ctx, 0, 0, 4, 2, 8, 3, '#5c3317', s);
    this.px(ctx, 0, 0, 3, 3, 2, 4, '#5c3317', s);
    this.px(ctx, 0, 0, 11, 3, 2, 4, '#5c3317', s);
    this.px(ctx, 0, 0, 5, 2, 4, 1, '#7c4824', s);
    // Eyes
    this.px(ctx, 0, 0, 5, 6, 2, 2, '#1a1c2c', s);
    this.px(ctx, 0, 0, 9, 6, 2, 2, '#1a1c2c', s);
    this.px(ctx, 0, 0, 5, 6, 1, 1, '#ffffff', s);
    this.px(ctx, 0, 0, 9, 6, 1, 1, '#ffffff', s);
    // Headband
    this.px(ctx, 0, 0, 4, 4, 8, 1, '#d93848', s);
    return canvas.toDataURL();
  }

  private static generateTileset(scene: Phaser.Scene): void {
    const tileCount = 26;
    const { canvas, ctx } = this.createPixelCanvas(tileCount * TILE_SIZE, TILE_SIZE);

    for (let t = 0; t < tileCount; t++) {
      const ox = t * TILE_SIZE;
      this.drawTile(ctx, ox, 0, t as TileType);
    }

    if (scene.textures.exists('world-tiles')) {
      scene.textures.remove('world-tiles');
    }
    scene.textures.addCanvas('world-tiles', canvas);
  }

  private static drawTile(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    tile: TileType
  ): void {
    const p = (x: number, y: number, w: number, h: number, c: string) =>
      this.px(ctx, ox, oy, x, y, w, h, c, 2);

    // Base grass helper
    const fillGrass = (base = '#4f8f45', hi = '#63a852', lo = '#3d7436') => {
      p(0, 0, 16, 16, base);
      p(2, 3, 1, 2, hi);
      p(10, 2, 1, 2, hi);
      p(6, 10, 1, 2, hi);
      p(13, 12, 1, 2, hi);
      p(4, 7, 1, 1, lo);
      p(12, 6, 1, 1, lo);
      p(8, 14, 1, 1, lo);
    };

    switch (tile) {
      case TileType.Grass:
        fillGrass();
        break;

      case TileType.GrassFlower:
        fillGrass();
        p(3, 4, 2, 2, '#f5e050');
        p(4, 3, 1, 1, '#ffffff');
        p(11, 10, 2, 2, '#f0719b');
        p(11, 10, 1, 1, '#ffd966');
        p(6, 12, 1, 1, '#7cd4ff');
        break;

      case TileType.GrassDark:
        fillGrass('#376e35', '#468240', '#295428');
        break;

      case TileType.DirtPath:
        p(0, 0, 16, 16, '#b58958');
        p(1, 2, 3, 2, '#c79b69');
        p(9, 5, 4, 2, '#a37748');
        p(3, 11, 4, 2, '#a37748');
        p(11, 12, 3, 2, '#c79b69');
        p(6, 8, 2, 1, '#8f6438');
        break;

      case TileType.Cobble:
        p(0, 0, 16, 16, '#6d7582');
        for (let r = 0; r < 4; r++) {
          const offset = r % 2 === 0 ? 0 : 2;
          for (let c = 0; c < 4; c++) {
            const bx = (c * 4 + offset) % 16;
            p(bx, r * 4, 3, 3, (r + c) % 2 === 0 ? '#8c96a6' : '#7c8696');
            p(bx, r * 4, 3, 1, '#a7b2c2');
          }
        }
        break;

      case TileType.Water:
        p(0, 0, 16, 16, '#2665a8');
        p(1, 3, 5, 1, '#4d9de0');
        p(9, 7, 5, 1, '#4d9de0');
        p(3, 12, 6, 1, '#4d9de0');
        p(6, 4, 2, 1, '#84c9ff');
        p(11, 13, 2, 1, '#84c9ff');
        p(0, 15, 16, 1, '#1d4f87');
        break;

      case TileType.Bridge:
        p(0, 0, 16, 16, '#2665a8');
        p(0, 1, 16, 14, '#8a5a32');
        for (let x = 0; x < 16; x += 4) {
          p(x, 1, 3, 14, '#a67042');
          p(x + 3, 1, 1, 14, '#5e3b1e');
        }
        p(0, 1, 16, 2, '#5e3b1e');
        p(0, 13, 16, 2, '#5e3b1e');
        break;

      case TileType.Tree:
        fillGrass('#376e35', '#468240', '#295428');
        // Shadow
        p(3, 13, 10, 3, '#224722');
        // Trunk
        p(6, 9, 4, 6, '#6e4226');
        p(7, 9, 1, 6, '#8a5534');
        // Lush leafy canopy
        p(3, 2, 10, 9, '#24592c');
        p(2, 4, 12, 6, '#2f7337');
        p(4, 1, 8, 8, '#3f8f44');
        p(5, 2, 5, 4, '#5bb358');
        p(6, 3, 2, 2, '#7ad16d');
        break;

      case TileType.PineTree:
        fillGrass('#376e35', '#468240', '#295428');
        p(4, 13, 8, 2, '#1c3d22');
        p(7, 11, 2, 4, '#5e381f');
        p(2, 9, 12, 3, '#1a4731');
        p(3, 6, 10, 4, '#246142');
        p(5, 3, 6, 4, '#2f7d54');
        p(7, 1, 2, 3, '#46a370');
        break;

      case TileType.Rock:
        fillGrass();
        p(3, 11, 10, 3, '#3b424d');
        p(2, 6, 12, 6, '#697382');
        p(4, 4, 8, 6, '#8793a3');
        p(5, 5, 4, 2, '#adb8c7');
        p(10, 8, 2, 2, '#525b69');
        break;

      case TileType.Fence:
        fillGrass();
        p(1, 5, 2, 9, '#7a4d28');
        p(13, 5, 2, 9, '#7a4d28');
        p(0, 6, 16, 2, '#a36b3b');
        p(0, 10, 16, 2, '#966134');
        p(1, 5, 2, 1, '#c48a54');
        p(13, 5, 2, 1, '#c48a54');
        break;

      case TileType.WallStone:
        p(0, 0, 16, 16, '#4c5463');
        p(0, 0, 16, 3, '#8894a6');
        p(1, 4, 6, 4, '#6b7587');
        p(9, 4, 6, 4, '#6b7587');
        p(0, 9, 4, 4, '#636d7d');
        p(5, 9, 6, 4, '#727c8f');
        p(12, 9, 4, 4, '#636d7d');
        p(0, 14, 16, 2, '#353b47');
        break;

      case TileType.RoofRed:
        p(0, 0, 16, 16, '#8f2930');
        for (let y = 0; y < 16; y += 4) {
          p(0, y, 16, 2, '#b33840');
          p(0, y + 3, 16, 1, '#661a20');
          for (let x = (y % 8 === 0 ? 0 : 2); x < 16; x += 4) {
            p(x, y, 1, 3, '#782026');
          }
        }
        break;

      case TileType.RoofBlue:
        p(0, 0, 16, 16, '#294c7a');
        for (let y = 0; y < 16; y += 4) {
          p(0, y, 16, 2, '#3969a6');
          p(0, y + 3, 16, 1, '#1c3557');
          for (let x = (y % 8 === 0 ? 0 : 2); x < 16; x += 4) {
            p(x, y, 1, 3, '#213f66');
          }
        }
        break;

      case TileType.HouseWall:
        p(0, 0, 16, 16, '#d9c8a9');
        p(0, 0, 16, 2, '#6e472b');
        p(0, 13, 16, 3, '#6c7480');
        p(0, 0, 2, 13, '#6e472b');
        p(14, 0, 2, 13, '#6e472b');
        // Glowing retro window
        p(5, 4, 6, 6, '#52341f');
        p(6, 5, 4, 4, '#f7d560');
        p(6, 5, 2, 2, '#fff1a8');
        p(7, 5, 1, 4, '#52341f');
        p(6, 7, 4, 1, '#52341f');
        break;

      case TileType.HouseDoor:
        p(0, 0, 16, 16, '#d9c8a9');
        p(0, 0, 16, 2, '#6e472b');
        p(0, 13, 16, 3, '#8c96a6');
        p(4, 3, 8, 12, '#4f2e19');
        p(5, 4, 6, 11, '#784727');
        p(9, 9, 1, 2, '#f0c441');
        break;

      case TileType.Bush:
        fillGrass();
        p(3, 6, 10, 7, '#27632d');
        p(4, 5, 8, 6, '#3d8f42');
        p(5, 6, 2, 2, '#e34b5c');
        p(10, 8, 2, 2, '#e34b5c');
        break;

      case TileType.Fountain:
        p(0, 0, 16, 16, '#8c96a6');
        p(1, 2, 14, 12, '#5a6370');
        p(2, 3, 12, 10, '#2c7ac9');
        p(3, 4, 10, 8, '#4ea5f0');
        p(6, 5, 4, 6, '#a5b1c2');
        p(7, 3, 2, 4, '#9ee0ff');
        p(5, 7, 2, 1, '#ffffff');
        p(9, 9, 2, 1, '#ffffff');
        break;

      case TileType.Signpost:
        fillGrass();
        p(7, 8, 2, 6, '#6e4226');
        p(3, 3, 10, 6, '#a67042');
        p(4, 4, 8, 4, '#c7925b');
        p(5, 5, 6, 1, '#5c381c');
        p(5, 7, 4, 1, '#5c381c');
        break;

      case TileType.Sand:
        p(0, 0, 16, 16, '#d9c084');
        p(3, 4, 2, 1, '#ebd49b');
        p(10, 9, 3, 1, '#c2a669');
        p(6, 13, 2, 1, '#ebd49b');
        break;

      case TileType.CaveFloor:
        p(0, 0, 16, 16, '#3b3745');
        p(2, 3, 3, 2, '#4a4557');
        p(10, 10, 3, 2, '#2d2a36');
        break;

      case TileType.CaveWall:
        p(0, 0, 16, 16, '#1f1c26');
        p(1, 1, 14, 4, '#342f40');
        p(0, 5, 7, 5, '#2b2736');
        p(8, 5, 8, 5, '#262230');
        p(2, 11, 12, 4, '#18151f');
        p(4, 2, 2, 1, '#4c455e');
        break;

      case TileType.RuinsFloor:
        p(0, 0, 16, 16, '#646a73');
        p(1, 1, 6, 6, '#767d87');
        p(9, 1, 6, 6, '#6f7680');
        p(1, 9, 6, 6, '#6f7680');
        p(9, 9, 6, 6, '#767d87');
        p(4, 5, 2, 2, '#3d7436'); // moss crack
        p(11, 11, 2, 2, '#4c525c'); // crack
        break;

      case TileType.Cactus:
        p(0, 0, 16, 16, '#d9c084');
        p(6, 3, 4, 11, '#2f8a47');
        p(7, 3, 1, 11, '#48ad61');
        p(3, 6, 3, 3, '#2f8a47');
        p(3, 5, 2, 2, '#48ad61');
        p(10, 7, 3, 3, '#2f8a47');
        p(11, 6, 2, 2, '#48ad61');
        p(6, 13, 4, 2, '#a89058');
        break;

      case TileType.MysticGrass:
        fillGrass('#2f7a78', '#43a19d', '#225c5c');
        p(4, 5, 1, 1, '#8ef7ff');
        p(12, 11, 1, 1, '#c98aff');
        break;

      case TileType.ShrineTile:
        p(0, 0, 16, 16, '#394661');
        p(1, 1, 14, 14, '#4c5e82');
        p(3, 3, 10, 10, '#2c374f');
        p(5, 5, 6, 6, '#4de3e8');
        p(6, 6, 4, 4, '#a6fbff');
        break;
    }
  }

  private static generateHeroSheet(scene: Phaser.Scene): void {
    // 4 columns (walk frames) x 4 rows (down, up, left, right), 32x32 each
    const cols = 4;
    const rows = 4;
    const { canvas, ctx } = this.createPixelCanvas(cols * TILE_SIZE, rows * TILE_SIZE);

    for (let dir = 0; dir < rows; dir++) {
      for (let frame = 0; frame < cols; frame++) {
        this.drawHumanoid(ctx, frame * TILE_SIZE, dir * TILE_SIZE, dir, frame, {
          hair: '#5c3317',
          skin: '#f6cca8',
          tunic: '#2b5ea8',
          trim: '#d4af37',
          cape: '#b82e3d',
          boots: '#472c1b',
          hasSword: true,
        });
      }
    }

    if (scene.textures.exists('hero')) {
      scene.textures.remove('hero');
    }
    const tex = scene.textures.addCanvas('hero', canvas)!;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tex.add(idx++, 0, c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  private static generateNpcTextures(scene: Phaser.Scene): void {
    const npcs: Array<{
      key: string;
      hair: string;
      skin: string;
      tunic: string;
      trim: string;
      cape: string;
      boots: string;
    }> = [
      {
        key: 'npc_guide',
        hair: '#d9dde6',
        skin: '#f2c4a0',
        tunic: '#3c7a47',
        trim: '#e6c24c',
        cape: '#2a5733',
        boots: '#4d321d',
      },
      {
        key: 'npc_merchant',
        hair: '#8f3d29',
        skin: '#f5cba7',
        tunic: '#9e5227',
        trim: '#f0cc5b',
        cape: '#6e3416',
        boots: '#3d2516',
      },
      {
        key: 'npc_blacksmith',
        hair: '#2a2a33',
        skin: '#e0ad86',
        tunic: '#575e6b',
        trim: '#c97b36',
        cape: '#3b3f47',
        boots: '#2b221c',
      },
      {
        key: 'npc_healer',
        hair: '#e6bd53',
        skin: '#fae0c8',
        tunic: '#e6eef5',
        trim: '#4fa3e3',
        cape: '#c9dcf0',
        boots: '#694a38',
      },
      {
        key: 'npc_banker',
        hair: '#4a3c5c',
        skin: '#f2c4a0',
        tunic: '#693482',
        trim: '#f5c842',
        cape: '#451f59',
        boots: '#2d2233',
      },
    ];

    for (const npc of npcs) {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      this.drawHumanoid(ctx, 0, 0, 0, 0, { ...npc, hasSword: false });
      if (scene.textures.exists(npc.key)) {
        scene.textures.remove(npc.key);
      }
      scene.textures.addCanvas(npc.key, canvas);
    }
  }

  private static drawHumanoid(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    dir: number, // 0=down, 1=up, 2=left, 3=right
    frame: number,
    palette: {
      hair: string;
      skin: string;
      tunic: string;
      trim: string;
      cape: string;
      boots: string;
      hasSword: boolean;
    }
  ): void {
    const p = (x: number, y: number, w: number, h: number, c: string) =>
      this.px(ctx, ox, oy, x, y, w, h, c, 2);

    const bob = frame === 1 || frame === 3 ? -1 : 0;
    const leftLegY = frame === 1 ? 12 : 13;
    const rightLegY = frame === 3 ? 12 : 13;

    // Ground shadow
    p(4, 14, 8, 2, 'rgba(0,0,0,0.32)');

    // Boots / legs
    p(5, leftLegY, 2, 2, palette.boots);
    p(9, rightLegY, 2, 2, palette.boots);

    // Cape behind torso (when facing down/sides)
    if (dir === 0) {
      p(4, 8 + bob, 8, 5, palette.cape);
    }

    // Torso
    p(5, 7 + bob, 6, 6, palette.tunic);
    p(5, 10 + bob, 6, 1, palette.trim); // Belt

    // Cape over back when facing up
    if (dir === 1) {
      p(4, 7 + bob, 8, 6, palette.cape);
    }

    // Arms
    const armSwing = frame === 1 ? 1 : frame === 3 ? -1 : 0;
    if (dir === 0 || dir === 1) {
      p(3, 8 + bob + armSwing, 2, 4, palette.tunic);
      p(11, 8 + bob - armSwing, 2, 4, palette.tunic);
      p(3, 11 + bob + armSwing, 2, 1, palette.skin);
      p(11, 11 + bob - armSwing, 2, 1, palette.skin);
    } else if (dir === 2) {
      p(6, 8 + bob + armSwing, 3, 4, palette.tunic);
      p(6, 11 + bob + armSwing, 2, 1, palette.skin);
    } else {
      p(7, 8 + bob + armSwing, 3, 4, palette.tunic);
      p(8, 11 + bob + armSwing, 2, 1, palette.skin);
    }

    // Sword at hip/back
    if (palette.hasSword) {
      if (dir === 0 || dir === 3) {
        p(12, 6 + bob, 1, 6, '#d9e4f0');
        p(11, 9 + bob, 3, 1, '#d4af37');
      } else if (dir === 2) {
        p(3, 6 + bob, 1, 6, '#d9e4f0');
        p(2, 9 + bob, 3, 1, '#d4af37');
      }
    }

    // Head
    p(4, 2 + bob, 8, 6, palette.skin);
    // Hair
    p(4, 1 + bob, 8, 2, palette.hair);
    p(3, 2 + bob, 1, 3, palette.hair);
    p(12, 2 + bob, 1, 3, palette.hair);

    if (dir === 1) {
      // Back of head covered in hair
      p(4, 2 + bob, 8, 5, palette.hair);
    } else if (dir === 0) {
      // Eyes facing down
      p(5, 5 + bob, 2, 2, '#1a1c2c');
      p(9, 5 + bob, 2, 2, '#1a1c2c');
      p(5, 5 + bob, 1, 1, '#ffffff');
      p(9, 5 + bob, 1, 1, '#ffffff');
    } else if (dir === 2) {
      // Facing left
      p(5, 5 + bob, 2, 2, '#1a1c2c');
      p(5, 5 + bob, 1, 1, '#ffffff');
      p(8, 2 + bob, 4, 4, palette.hair);
    } else {
      // Facing right
      p(9, 5 + bob, 2, 2, '#1a1c2c');
      p(10, 5 + bob, 1, 1, '#ffffff');
      p(4, 2 + bob, 4, 4, palette.hair);
    }
  }

  private static generateSlashVfx(scene: Phaser.Scene): void {
    const { canvas, ctx } = this.createPixelCanvas(36, 36);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(18, 18, 13, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    ctx.strokeStyle = '#7cd4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(18, 18, 10, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();

    if (scene.textures.exists('slash_arc')) {
      scene.textures.remove('slash_arc');
    }
    scene.textures.addCanvas('slash_arc', canvas);
  }

  private static generateInteractBubble(scene: Phaser.Scene): void {
    const { canvas, ctx } = this.createPixelCanvas(22, 22);
    ctx.fillStyle = '#182032';
    ctx.fillRect(2, 2, 18, 15);
    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 18, 15);
    ctx.fillStyle = '#f5d061';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('E', 11, 13);

    if (scene.textures.exists('interact_bubble')) {
      scene.textures.remove('interact_bubble');
    }
    scene.textures.addCanvas('interact_bubble', canvas);
  }

  private static generateMonsterTextures(scene: Phaser.Scene): void {
    // 1. Green Slime
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(3, 13, 10, 2, 'rgba(0,0,0,0.3)');
      p(3, 8, 10, 6, '#269e50');
      p(4, 6, 8, 7, '#38c766');
      p(5, 5, 6, 2, '#5ce685');
      p(5, 7, 2, 2, '#a3ffbe'); // glossy shine
      p(5, 10, 2, 2, '#101522');
      p(9, 10, 2, 2, '#101522');
      p(5, 10, 1, 1, '#ffffff');
      p(9, 10, 1, 1, '#ffffff');
      if (scene.textures.exists('monster_slime')) scene.textures.remove('monster_slime');
      scene.textures.addCanvas('monster_slime', canvas);
    }

    // 2. Wild Boar
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(2, 13, 12, 2, 'rgba(0,0,0,0.32)');
      p(3, 7, 10, 6, '#7a4b2e');
      p(4, 6, 8, 5, '#965d3a');
      p(5, 5, 6, 2, '#59331d'); // dark bristle mane
      p(3, 12, 2, 2, '#3b2112');
      p(11, 12, 2, 2, '#3b2112');
      p(6, 9, 4, 3, '#c9886b'); // snout
      p(5, 10, 1, 2, '#fff8e7'); // left tusk
      p(10, 10, 1, 2, '#fff8e7'); // right tusk
      p(5, 8, 1, 1, '#ff3b3b');
      p(10, 8, 1, 1, '#ff3b3b');
      if (scene.textures.exists('monster_boar')) scene.textures.remove('monster_boar');
      scene.textures.addCanvas('monster_boar', canvas);
    }

    // 3. Timber Wolf
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(2, 13, 12, 2, 'rgba(0,0,0,0.32)');
      p(3, 7, 10, 5, '#6b778a');
      p(4, 5, 8, 5, '#8a98ad');
      p(4, 3, 2, 2, '#525c6b'); // ears
      p(10, 3, 2, 2, '#525c6b');
      p(5, 9, 6, 3, '#cbd5e3'); // chest & muzzle
      p(4, 12, 2, 2, '#414a57');
      p(10, 12, 2, 2, '#414a57');
      p(5, 6, 2, 1, '#ffcf40'); // yellow eyes
      p(9, 6, 2, 1, '#ffcf40');
      p(7, 8, 2, 1, '#1a1c2c'); // nose
      if (scene.textures.exists('monster_wolf')) scene.textures.remove('monster_wolf');
      scene.textures.addCanvas('monster_wolf', canvas);
    }

    // 4. Goblin Raider
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(4, 14, 8, 2, 'rgba(0,0,0,0.32)');
      p(5, 12, 2, 2, '#4a2e1a');
      p(9, 12, 2, 2, '#4a2e1a');
      p(5, 8, 6, 5, '#7a3529'); // red leather armor
      p(5, 10, 6, 1, '#c9a45c');
      p(4, 3, 8, 5, '#59a644'); // green goblin head
      p(2, 4, 2, 2, '#59a644'); // pointy ears
      p(12, 4, 2, 2, '#59a644');
      p(5, 5, 2, 1, '#ff4d4d'); // glowing red eyes
      p(9, 5, 2, 1, '#ff4d4d');
      p(12, 6, 2, 6, '#b8c4d4'); // dagger
      if (scene.textures.exists('monster_goblin')) scene.textures.remove('monster_goblin');
      scene.textures.addCanvas('monster_goblin', canvas);
    }

    // 5. Ruins Skeleton
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(4, 14, 8, 2, 'rgba(0,0,0,0.32)');
      p(5, 11, 2, 3, '#d9dfe6');
      p(9, 11, 2, 3, '#d9dfe6');
      p(5, 7, 6, 4, '#cfd6de'); // ribcage
      p(6, 8, 4, 1, '#262b38');
      p(6, 10, 4, 1, '#262b38');
      p(4, 2, 8, 5, '#edf2f7'); // skull
      p(5, 4, 2, 2, '#101522'); // eye sockets
      p(9, 4, 2, 2, '#101522');
      p(5, 4, 1, 1, '#ff4d5a'); // red glow
      p(9, 4, 1, 1, '#ff4d5a');
      p(12, 4, 2, 8, '#a0b0c4'); // bone sword
      if (scene.textures.exists('monster_skeleton')) scene.textures.remove('monster_skeleton');
      scene.textures.addCanvas('monster_skeleton', canvas);
    }

    // 6. Orc Vanguard
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(3, 14, 10, 2, 'rgba(0,0,0,0.35)');
      p(4, 12, 3, 2, '#3d281c');
      p(9, 12, 3, 2, '#3d281c');
      p(3, 7, 10, 6, '#525c6b'); // heavy iron armor
      p(4, 8, 8, 4, '#3c434f');
      p(4, 2, 8, 5, '#4c803b'); // orc head
      p(5, 4, 2, 1, '#ff4545');
      p(9, 4, 2, 1, '#ff4545');
      p(5, 6, 1, 1, '#ffffff'); // tusks
      p(10, 6, 1, 1, '#ffffff');
      p(13, 3, 2, 9, '#8b99ab'); // battleaxe
      p(12, 3, 4, 3, '#c4d0de');
      if (scene.textures.exists('monster_orc')) scene.textures.remove('monster_orc');
      scene.textures.addCanvas('monster_orc', canvas);
    }

    // 7. Shadow Dark Knight (Mini-Boss — 40x40)
    {
      const { canvas, ctx } = this.createPixelCanvas(40, 40);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 4, 4, x, y, w, h, c, 2);
      p(2, 14, 12, 2, 'rgba(130, 40, 220, 0.45)');
      p(3, 7, 10, 7, '#271e38'); // dark cape
      p(4, 7, 8, 6, '#3c3352'); // plate armor
      p(5, 9, 6, 1, '#b56bff'); // rune trim
      p(4, 2, 8, 5, '#2b243b'); // horned helm
      p(2, 1, 2, 3, '#b8c4d4'); // left horn
      p(12, 1, 2, 3, '#b8c4d4'); // right horn
      p(5, 4, 2, 1, '#d96bff'); // glowing violet eyes
      p(9, 4, 2, 1, '#d96bff');
      p(13, 1, 2, 12, '#8d47e8'); // shadow greatsword
      p(12, 10, 4, 1, '#f5c842');
      if (scene.textures.exists('monster_dark_knight')) scene.textures.remove('monster_dark_knight');
      scene.textures.addCanvas('monster_dark_knight', canvas);
    }

    // 8. Ancient Crimson Dragon (Boss — 48x48)
    {
      const { canvas, ctx } = this.createPixelCanvas(48, 48);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 3);
      p(2, 14, 12, 2, 'rgba(255, 80, 40, 0.42)');
      // Wings
      p(0, 4, 4, 6, '#7a1922');
      p(1, 5, 3, 4, '#b32834');
      p(12, 4, 4, 6, '#7a1922');
      p(12, 5, 3, 4, '#b32834');
      // Body & scales
      p(4, 6, 8, 8, '#a6212c');
      p(6, 8, 4, 5, '#f0b849'); // golden belly scales
      // Head & horns
      p(5, 2, 6, 5, '#c72c38');
      p(4, 0, 2, 3, '#f5e0a3'); // left horn
      p(10, 0, 2, 3, '#f5e0a3'); // right horn
      // Glowing eyes & fire snout
      p(6, 4, 1, 1, '#ffe94d');
      p(9, 4, 1, 1, '#ffe94d');
      p(6, 6, 4, 1, '#ff7b29');
      if (scene.textures.exists('monster_dragon')) scene.textures.remove('monster_dragon');
      scene.textures.addCanvas('monster_dragon', canvas);
    }
  }

  private static generateLootBag(scene: Phaser.Scene): void {
    const { canvas, ctx } = this.createPixelCanvas(24, 24);
    const p = (x: number, y: number, w: number, h: number, c: string) =>
      this.px(ctx, 0, 0, x, y, w, h, c, 2);
    p(3, 10, 6, 2, 'rgba(0,0,0,0.35)');
    p(4, 2, 4, 2, '#d4af37'); // tie
    p(3, 4, 6, 6, '#9e6231'); // pouch
    p(4, 5, 4, 4, '#c28146');
    p(5, 6, 2, 2, '#ffe169'); // gold glint
    if (scene.textures.exists('loot_bag')) scene.textures.remove('loot_bag');
    scene.textures.addCanvas('loot_bag', canvas);
  }

  private static generateChestTextures(scene: Phaser.Scene): void {
    // Closed Treasure Chest
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(2, 13, 12, 2, 'rgba(0,0,0,0.35)');
      p(2, 5, 12, 9, '#7a451f');
      p(3, 6, 10, 3, '#a6602d');
      p(2, 8, 12, 1, '#f5c842'); // gold trim
      p(7, 8, 2, 3, '#ffe169'); // lock
      if (scene.textures.exists('chest_closed')) scene.textures.remove('chest_closed');
      scene.textures.addCanvas('chest_closed', canvas);
    }
    // Open Treasure Chest
    {
      const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
      const p = (x: number, y: number, w: number, h: number, c: string) =>
        this.px(ctx, 0, 0, x, y, w, h, c, 2);
      p(2, 13, 12, 2, 'rgba(0,0,0,0.35)');
      p(2, 3, 12, 4, '#5e3416'); // open lid
      p(2, 7, 12, 7, '#7a451f');
      p(3, 7, 10, 3, '#211610'); // empty interior
      p(2, 9, 12, 1, '#c9a45c');
      if (scene.textures.exists('chest_open')) scene.textures.remove('chest_open');
      scene.textures.addCanvas('chest_open', canvas);
    }
  }
}
