import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    const { width, height } = this.scale;
    const barBg = this.add.rectangle(width / 2, height / 2, 280, 18, 0x161e33).setStrokeStyle(2, 0xc9a45c);
    const barFill = this.add.rectangle(width / 2 - 136, height / 2, 0, 12, 0xf5c842).setOrigin(0, 0.5);
    const label = this.add
      .text(width / 2, height / 2 - 24, 'กำลังโหลดโลก BOND WORLD ONLINE...', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        color: '#ffe9a8',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.round(272 * val);
    });

    this.load.on('complete', () => {
      barBg.destroy();
      barFill.destroy();
      label.destroy();
    });

    const v = '?v=6';

    // Master 32x32 pixel-art tileset
    this.load.image('world-tiles', `/assets/tilesets/world_tileset.png${v}`);

    // Player Hero Sprite Sheet (32x32, 4 cols x 15 rows = 60 frames)
    this.load.spritesheet('hero', `/assets/characters/player/hero_sheet.png${v}`, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // NPC Idle Sprite Sheets (32x32, 4 frames each)
    this.load.spritesheet('npc_guide', `/assets/characters/npc/elder.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('npc_healer', `/assets/characters/npc/healer.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('npc_blacksmith', `/assets/characters/npc/blacksmith.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('npc_merchant', `/assets/characters/npc/merchant.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('npc_banker', `/assets/characters/npc/banker.png${v}`, { frameWidth: 32, frameHeight: 32 });

    // Monster & Boss Animated Sprite Sheets
    this.load.spritesheet('monster_slime', `/assets/monsters/slime/slime_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_boar', `/assets/monsters/wolf/boar_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_wolf', `/assets/monsters/wolf/wolf_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_goblin', `/assets/monsters/goblin/goblin_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_skeleton', `/assets/monsters/goblin/skeleton_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_orc', `/assets/monsters/goblin/orc_sheet.png${v}`, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('monster_dark_knight', `/assets/monsters/boss/dark_knight_sheet.png${v}`, { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('monster_dragon', `/assets/monsters/boss/dragon_sheet.png${v}`, { frameWidth: 64, frameHeight: 64 });

    // UI, RO Cursors, Emotes & World Props
    this.load.image('chest_closed', `/assets/ui/icons/chest_closed.png${v}`);
    this.load.image('chest_open', `/assets/ui/icons/chest_open.png${v}`);
    this.load.image('loot_bag', `/assets/ui/icons/loot_bag.png${v}`);
    this.load.image('interact_bubble', `/assets/ui/buttons/interact_e.png${v}`);
    this.load.image('click_marker', `/assets/ui/icons/click_marker.png${v}`);
    this.load.image('target_ring', `/assets/ui/icons/target_ring.png${v}`);
    this.load.spritesheet('emote_sheet', `/assets/ui/icons/emote_sheet.png${v}`, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // Combat & Magic VFX Sprite Sheets
    this.load.spritesheet('slash_arc', `/assets/effects/combat/slash_sheet.png${v}`, { frameWidth: 40, frameHeight: 40 });
    this.load.spritesheet('levelup_vfx', `/assets/effects/magic/levelup_sheet.png${v}`, { frameWidth: 48, frameHeight: 48 });
    this.load.image('boss_nova', `/assets/effects/magic/boss_nova.png${v}`);
  }

  create(): void {
    // Hero Walk (rows 0-3), Idle breathing (rows 4-7), Attack 4-frame combo (rows 8-11), Sit (row 12)
    const directions = [
      { key: 'down', row: 0 },
      { key: 'up', row: 1 },
      { key: 'left', row: 2 },
      { key: 'right', row: 3 },
    ] as const;

    for (const dir of directions) {
      const walkStart = dir.row * 4;
      const idleStart = (4 + dir.row) * 4;
      const atkStart = (8 + dir.row) * 4;
      const sitFrame = 12 * 4 + dir.row;

      if (!this.anims.exists(`hero-walk-${dir.key}`)) {
        this.anims.create({
          key: `hero-walk-${dir.key}`,
          frames: this.anims.generateFrameNumbers('hero', { start: walkStart, end: walkStart + 3 }),
          frameRate: 10,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`hero-idle-${dir.key}`)) {
        this.anims.create({
          key: `hero-idle-${dir.key}`,
          frames: this.anims.generateFrameNumbers('hero', { start: idleStart, end: idleStart + 3 }),
          frameRate: 3,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`hero-attack-${dir.key}`)) {
        this.anims.create({
          key: `hero-attack-${dir.key}`,
          frames: this.anims.generateFrameNumbers('hero', { start: atkStart, end: atkStart + 3 }),
          frameRate: 16,
          repeat: 0,
        });
      }
      if (!this.anims.exists(`hero-sit-${dir.key}`)) {
        this.anims.create({
          key: `hero-sit-${dir.key}`,
          frames: [{ key: 'hero', frame: sitFrame }],
          frameRate: 2,
          repeat: -1,
        });
      }
    }

    // Hero Hit recoil (row 13, frames 0-1), Death collapse (row 13, frames 2-3), Cheer/Wave (row 14, frames 0-3)
    if (!this.anims.exists('hero-hit')) {
      this.anims.create({
        key: 'hero-hit',
        frames: this.anims.generateFrameNumbers('hero', { start: 52, end: 53 }),
        frameRate: 10,
        repeat: 0,
      });
    }
    if (!this.anims.exists('hero-death')) {
      this.anims.create({
        key: 'hero-death',
        frames: this.anims.generateFrameNumbers('hero', { start: 54, end: 55 }),
        frameRate: 4,
        repeat: 0,
      });
    }
    if (!this.anims.exists('hero-cheer')) {
      this.anims.create({
        key: 'hero-cheer',
        frames: this.anims.generateFrameNumbers('hero', { start: 56, end: 59 }),
        frameRate: 7,
        repeat: 2,
      });
    }

    // NPC Idle Animations
    for (const npcKey of ['npc_guide', 'npc_healer', 'npc_blacksmith', 'npc_merchant', 'npc_banker']) {
      if (!this.anims.exists(`${npcKey}-idle`)) {
        this.anims.create({
          key: `${npcKey}-idle`,
          frames: this.anims.generateFrameNumbers(npcKey, { start: 0, end: 3 }),
          frameRate: 3,
          repeat: -1,
        });
      }
    }

    // Monster & Boss Loop Animations
    const mobKeys = [
      { key: 'monster_slime', fps: 6 },
      { key: 'monster_boar', fps: 7 },
      { key: 'monster_wolf', fps: 8 },
      { key: 'monster_goblin', fps: 7 },
      { key: 'monster_skeleton', fps: 6 },
      { key: 'monster_orc', fps: 6 },
      { key: 'monster_dark_knight', fps: 6 },
      { key: 'monster_dragon', fps: 7 },
    ];
    for (const m of mobKeys) {
      if (!this.anims.exists(`${m.key}-anim`)) {
        this.anims.create({
          key: `${m.key}-anim`,
          frames: this.anims.generateFrameNumbers(m.key, { start: 0, end: 3 }),
          frameRate: m.fps,
          repeat: -1,
        });
      }
    }

    // Combat Slash & Level-Up VFX Animations
    if (!this.anims.exists('slash-vfx')) {
      this.anims.create({
        key: 'slash-vfx',
        frames: this.anims.generateFrameNumbers('slash_arc', { start: 0, end: 3 }),
        frameRate: 24,
        repeat: 0,
      });
    }
    if (!this.anims.exists('levelup-vfx')) {
      this.anims.create({
        key: 'levelup-vfx',
        frames: this.anims.generateFrameNumbers('levelup_vfx', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: 0,
      });
    }

    this.scene.start('WorldScene');
  }
}
