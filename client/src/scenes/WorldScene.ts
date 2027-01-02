import Phaser from 'phaser';
import {
  ATTRIBUTE_META,
  calculateDamage,
  getZoneAtTile,
  ITEMS_BY_ID,
  JOB_CLASSES,
  MONSTER_TEMPLATES,
  SOLID_TILES,
  TILE_SIZE,
  type AttributeKey,
  type ChatMessage,
  type EquipmentSlot,
  type JobClassId,
  type OnlinePlayerSnapshot,
  type OnlineSocialState,
  type PlayerState,
  type WorldInteractable,
} from '@bond-world/shared';
import { Monster } from '../entities/Monster';
import { Player, type EmoteType } from '../entities/Player';
import { WorldItemDrop } from '../entities/WorldItemDrop';
import { OnlineNetworkClient } from '../network/NetworkClient';
import { AudioSystem } from '../systems/AudioSystem';
import { InventorySystem } from '../systems/InventorySystem';
import { buildInitialWorldMap, type BuiltWorldMap } from '../systems/MapBuilder';
import { NpcServiceSystem } from '../systems/NpcServiceSystem';
import { ProgressionSystem } from '../systems/ProgressionSystem';
import { QuestSystem } from '../systems/QuestSystem';
import { SaveSystem } from '../systems/SaveSystem';

export interface ActiveBossHudInfo {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
}

export interface TargetHudInfo {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  kind: 'monster' | 'boss';
}

export interface WorldCallbacks {
  onStateChange: (
    player: Player,
    zoneName: string,
    zoneCode: string,
    safeZone: boolean,
    monsterBlips: Array<{ x: number; y: number; isBoss?: boolean }>,
    activeBoss: ActiveBossHudInfo | null,
    selectedTarget: TargetHudInfo | null,
    isSitting: boolean
  ) => void;
  onMapReady: (map: BuiltWorldMap) => void;
  onChatMessage: (msg: ChatMessage) => void;
  onDialogueOpen: (interactable: WorldInteractable) => void;
  onDialogueAdvance: () => boolean;
  onTogglePanel: (
    panel:
      | 'inventory'
      | 'character'
      | 'map'
      | 'skills'
      | 'quests'
      | 'shop'
      | 'blacksmith'
      | 'bank'
      | 'party'
      | 'settings'
  ) => void;
  onFocusChat: () => void;
  onSocialUpdate?: (state: OnlineSocialState) => void;
  onAutoResumed?: (state: PlayerState, source: 'local' | 'postgresql') => void;
}

const MONSTER_SPAWNS: Array<{ templateId: string; tx: number; ty: number }> = [
  // AREA 02: Green Forest — Slimes, Wild Boars, Timber Wolves, Goblin Raiders
  { templateId: 'slime', tx: 35, ty: 12 },
  { templateId: 'slime', tx: 37, ty: 16 },
  { templateId: 'slime', tx: 40, ty: 10 },
  { templateId: 'wild_boar', tx: 42, ty: 16 },
  { templateId: 'wild_boar', tx: 45, ty: 8 },
  { templateId: 'wolf', tx: 38, ty: 28 },
  { templateId: 'wolf', tx: 44, ty: 31 },
  { templateId: 'goblin', tx: 57, ty: 21 },
  { templateId: 'goblin', tx: 61, ty: 26 },
  // AREA 02B: Whispering Glade
  { templateId: 'slime', tx: 13, ty: 32 },
  { templateId: 'slime', tx: 19, ty: 33 },
  { templateId: 'wild_boar', tx: 22, ty: 37 },
  // AREA 03: Abandoned City (Eldergate Ruins) — Skeletons & Orcs
  { templateId: 'skeleton', tx: 76, ty: 12 },
  { templateId: 'skeleton', tx: 85, ty: 15 },
  { templateId: 'skeleton', tx: 92, ty: 24 },
  { templateId: 'orc', tx: 102, ty: 15 },
  { templateId: 'orc', tx: 105, ty: 28 },
  // AREA 04: Dark Cave (Shadowdeep Cavern) — Skeletons, Orcs & Shadow Dark Knight Mini-Boss
  { templateId: 'skeleton', tx: 15, ty: 60 },
  { templateId: 'orc', tx: 30, ty: 64 },
  { templateId: 'dark_knight', tx: 18, ty: 74 },
  // AREA 05: Desert Wasteland (Sunscorch Wastes) — Orcs & Dark Knight Patrol
  { templateId: 'orc', tx: 55, ty: 47 },
  { templateId: 'orc', tx: 67, ty: 60 },
  { templateId: 'dark_knight', tx: 72, ty: 71 },
  // AREA 06: Mysterious Island (Aether Isle) — Ancient Crimson Dragon Boss
  { templateId: 'dragon', tx: 103, ty: 61 },
];

interface RemotePlayerEntity {
  id: string;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  label: Phaser.GameObjects.Text;
  targetX: number;
  targetY: number;
  snapshot: OnlinePlayerSnapshot;
}

export class WorldScene extends Phaser.Scene {
  public player!: Player;
  public worldMap!: BuiltWorldMap;
  public audio = new AudioSystem();
  public network = new OnlineNetworkClient();

  private callbacks?: WorldCallbacks;
  private collisionLayer!: Phaser.Tilemaps.TilemapLayer;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private interactBubble!: Phaser.GameObjects.Image;
  private nearestInteractable: WorldInteractable | null = null;
  private lastZoneId = '';
  private inputBlocked = false;
  private monsters: Monster[] = [];
  private lootDrops: WorldItemDrop[] = [];
  private chestSprites = new Map<string, Phaser.GameObjects.Image>();
  private remotePlayers = new Map<string, RemotePlayerEntity>();
  private lastHudEmit = 0;
  private lastNetSync = 0;

  // ===== Ragnarok Online Mouse Control State =====
  private clickMarker!: Phaser.GameObjects.Image;
  private targetRing!: Phaser.GameObjects.Image;
  private moveGoal: { x: number; y: number } | null = null;
  private mouseHoldingMove = false;
  private targetMonster: Monster | null = null;
  private targetInteractable: WorldInteractable | null = null;
  private targetLoot: WorldItemDrop | null = null;
  private lastMoveCheckPos = { x: 0, y: 0 };
  private stuckMs = 0;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public setCallbacks(callbacks: WorldCallbacks): void {
    this.callbacks = callbacks;
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked && this.player) {
      this.clearMouseTargets();
      this.player.updateMovement(0, 0, 0, this.time.now);
    }
  }

  private clearMouseTargets(): void {
    this.moveGoal = null;
    this.mouseHoldingMove = false;
    this.targetMonster = null;
    this.targetInteractable = null;
    this.targetLoot = null;
    this.stuckMs = 0;
    if (this.clickMarker) this.clickMarker.setVisible(false);
    if (this.targetRing) this.targetRing.setVisible(false);
  }

  create(): void {
    this.worldMap = buildInitialWorldMap();
    const mapPixelW = this.worldMap.width * TILE_SIZE;
    const mapPixelH = this.worldMap.height * TILE_SIZE;

    const tilemap = this.make.tilemap({
      data: this.worldMap.tiles,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tileset = tilemap.addTilesetImage(
      'world-tiles',
      'world-tiles',
      TILE_SIZE,
      TILE_SIZE,
      2,
      4
    );
    if (!tileset) {
      throw new Error('Failed to load procedural world-tiles tileset');
    }

    const layer = tilemap.createLayer(0, tileset, 0, 0);
    if (!layer) {
      throw new Error('Failed to create world tilemap layer');
    }
    this.collisionLayer = layer;
    this.collisionLayer.setDepth(1);
    this.collisionLayer.setCollision(Array.from(SOLID_TILES));

    this.physics.world.setBounds(0, 0, mapPixelW, mapPixelH);

    const spawnX = this.worldMap.spawnTile.x * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = this.worldMap.spawnTile.y * TILE_SIZE + TILE_SIZE / 2;
    this.player = new Player(this, spawnX, spawnY, this.audio);
    this.physics.add.collider(this.player.sprite, this.collisionLayer);

    this.spawnNpcsAndChests();
    this.spawnMonsters();
    this.spawnAtmosphericEffects(mapPixelW, mapPixelH);

    // RO Green Tile Click Marker & Red Monster Lock-On Ring
    this.clickMarker = this.add
      .image(0, 0, 'click_marker')
      .setDepth(4)
      .setVisible(false);

    this.targetRing = this.add
      .image(0, 0, 'target_ring')
      .setDepth(8)
      .setVisible(false);

    this.interactBubble = this.add
      .image(0, 0, 'interact_bubble')
      .setDepth(25)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.interactBubble.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      if (this.nearestInteractable) {
        this.triggerInteract(this.nearestInteractable);
      }
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, mapPixelW, mapPixelH);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14);
    cam.setZoom(1.5);
    cam.setRoundPixels(true);

    this.bindKeyboardControls();
    this.bindRagnarokMouseControls();

    this.callbacks?.onMapReady(this.worldMap);

    // Auto-Resume immediately if a saved game exists
    const existingLocal = SaveSystem.loadLocal();
    if (existingLocal.ok && existingLocal.state) {
      this.loadSavedPlayerState(existingLocal.state, true);
      this.callbacks?.onAutoResumed?.(existingLocal.state, 'local');
    } else {
      this.emitZoneAndState(true);
    }

    // Periodic 15-second Auto-Save (PostgreSQL Cloud when signed in + Local backup)
    this.time.addEvent({
      delay: 15000,
      loop: true,
      callback: () => {
        if (this.player) {
          SaveSystem.scheduleAutoSave(this.player.state, true);
        }
      },
    });

    // Save immediately when switching tabs or closing browser
    const saveNow = () => {
      if (this.player) {
        SaveSystem.scheduleAutoSave(this.player.state, true);
      }
    };
    window.addEventListener('beforeunload', saveNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow();
    });

    this.initMultiplayer();
    this.pushChat(
      'system',
      'ระบบ',
      'พร้อมผจญภัย! คลิกพื้นเพื่อเดิน (หรือกดค้าง), คลิกมอนสเตอร์เพื่อวิ่งโจมตี, คลิก NPC/หีบ/ไอเทมเพื่อโต้ตอบ หรือกด [นั่งพัก] เพื่อฟื้นพลัง'
    );
  }

  private bindKeyboardControls(): void {
    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.wasd = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    kb.on('keydown-SPACE', () => {
      if (this.isChatInputActive()) return;
      if (this.inputBlocked) {
        this.callbacks?.onDialogueAdvance();
        return;
      }
      this.triggerPrimaryAttack();
    });

    kb.on('keydown-E', () => {
      if (this.isChatInputActive()) return;
      if (this.inputBlocked) {
        this.callbacks?.onDialogueAdvance();
        return;
      }
      this.triggerInteract();
    });

    kb.on('keydown-INSERT', () => {
      if (this.isChatInputActive() || this.inputBlocked) return;
      this.toggleSit();
    });

    kb.on('keydown-ONE', () => {
      if (this.isChatInputActive()) return;
      this.useQuickSlot(1);
    });

    kb.on('keydown-TWO', () => {
      if (this.isChatInputActive()) return;
      this.useQuickSlot(2);
    });

    kb.on('keydown-Q', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('quests');
    });

    kb.on('keydown-I', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('inventory');
    });

    kb.on('keydown-C', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('character');
    });

    kb.on('keydown-M', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('map');
    });

    kb.on('keydown-K', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('skills');
    });

    kb.on('keydown-P', () => {
      if (this.isChatInputActive()) return;
      this.audio.playUiClick();
      this.callbacks?.onTogglePanel('party');
    });

    kb.on('keydown-ENTER', () => {
      if (this.isChatInputActive()) return;
      this.callbacks?.onFocusChat();
    });
  }

  public setCameraZoom(zoom: number): void {
    const clamped = Phaser.Math.Clamp(zoom, 1.2, 2.0);
    this.cameras.main.setZoom(clamped);
  }

  public renameHero(newName: string): void {
    const clean = newName.trim().slice(0, 16);
    if (!clean || !this.player) return;
    this.player.state.name = clean;
    this.player.refreshNameLabel();
    this.emitZoneAndState(true);
  }

  private bindRagnarokMouseControls(): void {
    // Disable browser context menu on game canvas so right-click cancels smoothly
    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inputBlocked || this.player.isDead()) return;
      // Ignore clicks that originated on HTML HUD overlays
      if (pointer.event.target !== this.game.canvas) return;

      // Blur chat input if user clicks back into world
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      // Right-click cancels auto-walk / target lock
      if (pointer.rightButtonDown()) {
        this.clearMouseTargets();
        return;
      }

      const wx = pointer.worldX;
      const wy = pointer.worldY;

      // 1. Check if clicking a Monster (RO click-to-attack)
      const clickedMonster = this.findMonsterAt(wx, wy);
      if (clickedMonster) {
        this.clearMouseTargets();
        this.targetMonster = clickedMonster;
        this.audio.playUiClick();
        this.emitZoneAndState(true);
        return;
      }

      // 2. Check if clicking an NPC, Signpost, or Chest (RO click-to-interact)
      const clickedInteractable = this.findInteractableAt(wx, wy);
      if (clickedInteractable) {
        this.clearMouseTargets();
        this.targetInteractable = clickedInteractable;
        this.audio.playUiClick();
        return;
      }

      // 3. Check if clicking a Ground Loot Bag (RO click-to-loot)
      const clickedLoot = this.findLootAt(wx, wy);
      if (clickedLoot) {
        this.clearMouseTargets();
        this.targetLoot = clickedLoot;
        this.audio.playUiClick();
        return;
      }

      // 4. Otherwise: Click Ground to Walk (RO green tile marker!)
      this.clearMouseTargets();
      this.mouseHoldingMove = true;
      this.setGroundMoveGoal(wx, wy, true);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.inputBlocked) return;
      const wx = pointer.worldX;
      const wy = pointer.worldY;

      // Continuous steering while holding left mouse button (classic RO!)
      if (this.mouseHoldingMove && pointer.isDown && pointer.event.target === this.game.canvas) {
        this.setGroundMoveGoal(wx, wy, false);
      }

      // Context-sensitive cursor icon feedback
      if (pointer.event.target === this.game.canvas) {
        if (this.findMonsterAt(wx, wy)) {
          this.game.canvas.style.cursor = 'crosshair';
        } else if (this.findInteractableAt(wx, wy) || this.findLootAt(wx, wy)) {
          this.game.canvas.style.cursor = 'pointer';
        } else {
          this.game.canvas.style.cursor = 'default';
        }
      }
    });

    this.input.on('pointerup', () => {
      this.mouseHoldingMove = false;
    });
  }

  private setGroundMoveGoal(wx: number, wy: number, animateMarker: boolean): void {
    const tx = Phaser.Math.Clamp(Math.floor(wx / TILE_SIZE), 0, this.worldMap.width - 1);
    const ty = Phaser.Math.Clamp(Math.floor(wy / TILE_SIZE), 0, this.worldMap.height - 1);
    const centerX = tx * TILE_SIZE + TILE_SIZE / 2;
    const centerY = ty * TILE_SIZE + TILE_SIZE / 2;

    this.moveGoal = { x: centerX, y: centerY };
    this.stuckMs = 0;
    this.lastMoveCheckPos = { x: this.player.sprite.x, y: this.player.sprite.y };

    this.clickMarker.setPosition(centerX, centerY).setVisible(true).setAlpha(0.95);
    if (animateMarker) {
      this.clickMarker.setScale(1.2);
      this.tweens.killTweensOf(this.clickMarker);
      this.tweens.add({
        targets: this.clickMarker,
        scale: 0.92,
        duration: 240,
        ease: 'Quad.Out',
      });
    }
  }

  private findMonsterAt(wx: number, wy: number): Monster | null {
    let best: Monster | null = null;
    let bestDist = Infinity;
    for (const m of this.monsters) {
      if (!m.isAlive()) continue;
      const hitRadius = m.template.isBoss ? 36 : m.template.isMiniBoss ? 28 : 22;
      const d = Phaser.Math.Distance.Between(wx, wy, m.sprite.x, m.sprite.y);
      if (d <= hitRadius && d < bestDist) {
        best = m;
        bestDist = d;
      }
    }
    return best;
  }

  private findInteractableAt(wx: number, wy: number): WorldInteractable | null {
    for (const item of this.worldMap.interactables) {
      const ix = item.tileX * TILE_SIZE + TILE_SIZE / 2;
      const iy = item.tileY * TILE_SIZE + TILE_SIZE / 2;
      if (
        Phaser.Math.Distance.Between(wx, wy, ix, iy) <= 40 ||
        Phaser.Math.Distance.Between(wx, wy, ix, iy - 16) <= 28
      ) {
        return item;
      }
    }
    return null;
  }

  private findLootAt(wx: number, wy: number): WorldItemDrop | null {
    for (const drop of this.lootDrops) {
      if (Phaser.Math.Distance.Between(wx, wy, drop.x, drop.y) <= 22) {
        return drop;
      }
    }
    return null;
  }

  private spawnAtmosphericEffects(mapPixelW: number, mapPixelH: number): void {
    // Soft glowing golden sun-mote / firefly particle texture
    if (!this.textures.exists('ambient_spark')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffe999, 0.35);
      g.fillCircle(6, 6, 6);
      g.fillStyle(0xfff6d1, 0.9);
      g.fillCircle(6, 6, 2.5);
      g.generateTexture('ambient_spark', 12, 12);
      g.destroy();
    }

    // Gentle floating golden fireflies / pollen across the sunlit world
    const emitter = this.add.particles(0, 0, 'ambient_spark', {
      x: { min: 0, max: mapPixelW },
      y: { min: 0, max: mapPixelH },
      lifespan: { min: 4500, max: 8500 },
      speedX: { min: -10, max: 14 },
      speedY: { min: -12, max: -3 },
      scale: { start: 0.25, end: 0.75 },
      alpha: { start: 0, end: 0.65, ease: 'Sine.easeInOut' },
      quantity: 2,
      frequency: 160,
      blendMode: 'ADD',
    });
    emitter.setDepth(18);
  }

  private spawnNpcsAndChests(): void {
    const npcTextureByRole: Record<string, string> = {
      'Quest Giver': 'npc_guide',
      'Town Guide': 'npc_guide',
      Healer: 'npc_healer',
      Blacksmith: 'npc_blacksmith',
      Merchant: 'npc_merchant',
      Banker: 'npc_banker',
    };

    const npcRoleLabelTh: Record<string, string> = {
      'Quest Giver': 'ผู้มอบเควสต์',
      'Town Guide': 'ผู้นำทาง',
      Healer: 'นักบวชรักษา',
      Blacksmith: 'ช่างตีเหล็ก',
      Merchant: 'แม่ค้า',
      Banker: 'นายธนาคาร',
    };

    for (const item of this.worldMap.interactables) {
      const x = item.tileX * TILE_SIZE + TILE_SIZE / 2;
      const y = item.tileY * TILE_SIZE + TILE_SIZE / 2;

      if (item.type === 'npc') {
        const texKey = npcTextureByRole[item.role ?? ''] ?? 'npc_guide';
        this.add.ellipse(x, y + 13, 20, 8, 0x0a0e1a, 0.42).setDepth(6);
        const npcSprite = this.add.sprite(x, y, texKey, 0).setDepth(9);
        if (this.anims.exists(`${texKey}-idle`)) {
          npcSprite.play(`${texKey}-idle`);
        }

        this.add
          .text(x, y - 22, `${item.name}`, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: '10px',
            color: '#9bf2a9',
            stroke: '#101522',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(19);

        if (item.role) {
          this.add
            .text(x, y - 11, `<${npcRoleLabelTh[item.role] ?? item.role}>`, {
              fontFamily: '"Chakra Petch", sans-serif',
              fontSize: '9px',
              color: '#f5d061',
              stroke: '#101522',
              strokeThickness: 2,
            })
            .setOrigin(0.5)
            .setDepth(19);
        }
      } else if (item.type === 'chest') {
        const img = this.add.image(x, y, 'chest_closed').setDepth(8);
        this.chestSprites.set(item.id, img);
        this.add
          .text(x, y - 18, item.name, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: '9px',
            color: '#ffe169',
            stroke: '#101522',
            strokeThickness: 2,
          })
          .setOrigin(0.5)
          .setDepth(18);
      }
    }
  }

  private spawnMonsters(): void {
    MONSTER_SPAWNS.forEach((spawn, idx) => {
      const tpl = MONSTER_TEMPLATES[spawn.templateId];
      if (!tpl) return;
      const x = spawn.tx * TILE_SIZE + TILE_SIZE / 2;
      const y = spawn.ty * TILE_SIZE + TILE_SIZE / 2;
      const monster = new Monster(this, `mob-${idx + 1}`, tpl, x, y);
      this.physics.add.collider(monster.sprite, this.collisionLayer);
      this.monsters.push(monster);
    });
  }

  private isChatInputActive(): boolean {
    const el = document.activeElement;
    return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
  }

  public toggleSit(): void {
    this.clearMouseTargets();
    const seated = this.player.toggleSit();
    this.pushChat(
      'system',
      'ท่าทาง',
      seated
        ? `${this.player.state.name} นั่งพักลงกับพื้น (ฟื้นฟู HP/MP เร็วขึ้น)`
        : `${this.player.state.name} ลุกขึ้นยืนแล้ว`
    );
    this.emitZoneAndState(true);
  }

  public triggerEmote(emote: EmoteType): void {
    this.player.triggerEmote(emote, this.time.now);
    this.network.sendEmote(emote);
    const labels: Record<EmoteType, string> = {
      hi: 'โบกมือทักทาย!',
      heart: 'ส่งหัวใจให้ ♥',
      cheer: 'ชูมือเฮลั่น! ★',
      alert: 'ตกใจ! !',
      sweat: 'เหงื่อตก...',
    };
    this.pushChat('local', this.player.state.name, `*${labels[emote]}*`);
  }

  public triggerPrimaryAttack(): void {
    const res = this.player.performSlash(this, this.time.now);
    if (!res.executed) return;
    this.network.sendAttack(res.hitX, res.hitY, this.player.state.facing);

    // Phase 5: Check melee PVP hit against nearby PVP-enabled remote players
    for (const remote of this.remotePlayers.values()) {
      if (!remote.snapshot.pvpEnabled) continue;
      const d = Phaser.Math.Distance.Between(res.hitX, res.hitY, remote.sprite.x, remote.sprite.y);
      if (d <= res.radius + 24) {
        this.network.attackPvpPlayer(remote.id);
      }
    }

    let hitAny = false;
    for (const monster of this.monsters) {
      if (!monster.isAlive()) continue;
      const extraHit = monster.template.isBoss ? 28 : monster.template.isMiniBoss ? 22 : 16;
      const dist = Phaser.Math.Distance.Between(
        res.hitX,
        res.hitY,
        monster.sprite.x,
        monster.sprite.y
      );
      if (dist <= res.radius + extraHit) {
        hitAny = true;
        const dmg = calculateDamage(
          this.player.state.stats.attack,
          monster.template.defense,
          this.player.state.stats.critRate
        );
        const died = monster.takeDamage(
          this,
          dmg.damage,
          this.player.sprite.x,
          this.player.sprite.y,
          this.time.now
        );
        this.spawnFloatingText(
          monster.sprite.x,
          monster.sprite.y - 18,
          dmg.isCritical ? `${dmg.damage}!` : `${dmg.damage}`,
          dmg.isCritical ? '#ffe14d' : '#ffffff',
          dmg.isCritical ? '14px' : '11px'
        );

        if (died) {
          if (this.targetMonster === monster) {
            this.targetMonster = null;
            this.targetRing.setVisible(false);
          }
          this.handleMonsterDeath(monster);
        }
      }
    }

    if (hitAny) {
      this.audio.playHit();
      this.emitZoneAndState(true);
    }
  }

  private handleMonsterDeath(monster: Monster): void {
    this.audio.playMonsterDeath();
    const tpl = monster.template;

    const goldGain =
      tpl.goldMin +
      Math.floor(Math.random() * Math.max(1, tpl.goldMax - tpl.goldMin + 1));
    this.player.state.gold += goldGain;

    const expResult = ProgressionSystem.grantExp(this.player.state, tpl.expReward);
    this.network.sharePartyExp(tpl.expReward, tpl.name);
    this.pushChat(
      'combat',
      tpl.isBoss ? 'ปราบบอสสำเร็จ' : 'ต่อสู้',
      `กำจัด ${tpl.name} (Lv.${tpl.level})! ได้รับ +${tpl.expReward} EXP, +${goldGain} G`
    );

    if (expResult.leveledUp) {
      this.handleLevelUp(expResult.newLevel, expResult.levelsGained);
    }

    const questNotes = QuestSystem.onMonsterKilled(this.player.state, tpl.id);
    for (const note of questNotes) {
      this.pushChat('quest', 'เควสต์', note);
    }

    for (const drop of tpl.drops) {
      if (Math.random() <= drop.chance) {
        const qty =
          drop.minQty +
          Math.floor(Math.random() * Math.max(1, drop.maxQty - drop.minQty + 1));
        const ox = (Math.random() - 0.5) * 28;
        const oy = (Math.random() - 0.5) * 28;
        this.lootDrops.push(
          new WorldItemDrop(
            this,
            monster.sprite.x + ox,
            monster.sprite.y + oy,
            drop.itemId,
            qty
          )
        );
      }
    }

    this.emitZoneAndState(true);
  }

  private handleLevelUp(newLevel: number, levelsGained: number): void {
    this.player.recalculateStats(true);
    this.audio.playLevelUp();
    this.player.triggerEmote('cheer', this.time.now);
    const pillar = this.add
      .sprite(this.player.sprite.x, this.player.sprite.y - 6, 'levelup_vfx', 0)
      .setDepth(28);
    pillar.play('levelup-vfx');
    pillar.once('animationcomplete', () => pillar.destroy());
    this.spawnFloatingText(
      this.player.sprite.x,
      this.player.sprite.y - 34,
      `LEVEL UP! Lv.${newLevel}`,
      '#ffe14d',
      '13px'
    );
    this.pushChat(
      'system',
      'เลเวลอัพ',
      `ยินดีด้วย! คุณเลื่อนระดับเป็น Lv.${newLevel} (ได้รับ +${levelsGained * 3} แต้มสถานะ และฟื้นฟู HP/MP เต็ม)`
    );
  }

  private handleMonsterAttackPlayer(monster: Monster, multiplier = 1): void {
    if (this.player.isDead()) return;

    const dmg = calculateDamage(
      Math.round(monster.template.attack * multiplier),
      this.player.state.stats.defense,
      0.05
    );
    this.player.state.hp = Math.max(0, this.player.state.hp - dmg.damage);
    this.audio.playHit();

    this.spawnFloatingText(
      this.player.sprite.x,
      this.player.sprite.y - 24,
      `-${dmg.damage}`,
      '#ff5c6c',
      multiplier > 1 ? '14px' : '12px'
    );

    if (this.player.state.hp <= 0) {
      this.clearMouseTargets();
      this.player.playDeathPose();
      this.pushChat(
        'combat',
        'ระบบ',
        `คุณพ่ายแพ้ต่อ ${monster.template.name}! กำลังคืนชีพที่น้ำพุเมืองบอนด์เฮเวน...`
      );
      this.time.delayedCall(1100, () => {
        const spawnX = this.worldMap.spawnTile.x * TILE_SIZE + TILE_SIZE / 2;
        const spawnY = this.worldMap.spawnTile.y * TILE_SIZE + TILE_SIZE / 2;
        this.player.reviveAt(spawnX, spawnY);
        this.audio.playHeal();
        this.emitZoneAndState(true);
      });
    } else {
      this.player.playHitReaction(this.time.now);
    }

    this.emitZoneAndState(true);
  }

  private handleBossSpecial(
    monster: Monster,
    cx: number,
    cy: number,
    radius: number
  ): void {
    const nova = this.add.image(cx, cy, 'boss_nova').setDepth(22).setScale(0.4);
    this.tweens.add({
      targets: nova,
      scale: (radius * 2) / 64,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.Out',
      onComplete: () => nova.destroy(),
    });
    const dist = Phaser.Math.Distance.Between(
      this.player.sprite.x,
      this.player.sprite.y,
      cx,
      cy
    );
    this.pushChat(
      'combat',
      'สกิลบอส',
      `${monster.template.name} ใช้สกิล ${monster.template.specialName ?? 'Dark Nova'}!`
    );
    if (dist <= radius) {
      this.handleMonsterAttackPlayer(monster, 1.45);
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    fontSize = '11px'
  ): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: '"Silkscreen", monospace',
        fontSize,
        color,
        stroke: '#101522',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: txt,
      y: y - 26,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.Out',
      onComplete: () => txt.destroy(),
    });
  }

  public triggerInteract(explicitTarget?: WorldInteractable): void {
    if (!explicitTarget && this.tryPickupNearbyLoot(52)) {
      return;
    }

    if (!explicitTarget) {
      this.updateNearestInteractable();
    }
    const target = explicitTarget ?? this.nearestInteractable;
    if (!target) {
      this.pushChat('system', 'ระบบ', 'เดินเข้าใกล้หีบสมบัติหรือ NPC อีกนิดแล้วกดปุ่ม [คุย/เก็บ] หรือแตะที่หีบได้เลย');
      return;
    }

    this.clearMouseTargets();
    this.audio.playInteract();

    if (target.type === 'npc') {
      const deliverNotes = QuestSystem.onTalkToNpc(this.player.state, target.id);
      for (const note of deliverNotes) {
        this.pushChat('quest', 'QUEST', note);
      }
    }

    if (target.type === 'chest' && target.chestLoot) {
      const cx = target.tileX * TILE_SIZE + TILE_SIZE / 2;
      const cy = target.tileY * TILE_SIZE + TILE_SIZE / 2;
      if (this.player.state.openedChests.includes(target.id)) {
        this.spawnFloatingText(cx, cy - 16, 'เปิดไปแล้ว', '#b9b5a9');
        this.pushChat('system', 'หีบสมบัติ', `${target.name} ถูกเปิดไปแล้ว`);
        return;
      }
      this.player.state.openedChests.push(target.id);
      const sprite = this.chestSprites.get(target.id);
      sprite?.setTexture('chest_open');
      this.player.state.gold += target.chestLoot.gold;
      InventorySystem.addItem(this.player.state, target.chestLoot.itemId, 1);
      const itemDef = ITEMS_BY_ID[target.chestLoot.itemId];
      this.audio.playLevelUp();
      this.player.triggerEmote('cheer', this.time.now);
      this.spawnFloatingText(
        cx,
        cy - 18,
        `+${target.chestLoot.gold} G · ${itemDef?.name ?? target.chestLoot.itemId}`,
        '#f1d28a'
      );
      this.pushChat(
        'loot',
        'หีบสมบัติ',
        `เปิด ${target.name} สำเร็จ! ได้รับ +${target.chestLoot.gold} G และ ${itemDef?.name ?? target.chestLoot.itemId}!`
      );
      this.emitZoneAndState(true);
      return;
    }

    if (target.role === 'Healer') {
      this.player.state.hp = this.player.state.stats.maxHp;
      this.player.state.mp = this.player.state.stats.maxMp;
      this.audio.playHeal();
      this.player.triggerEmote('heart', this.time.now);
      this.emitZoneAndState(true);
      this.callbacks?.onDialogueOpen(target);
      return;
    }
    if (target.role === 'Quest Giver') {
      this.callbacks?.onTogglePanel('quests');
      this.emitZoneAndState(true);
      return;
    }
    if (target.role === 'Merchant') {
      this.callbacks?.onTogglePanel('shop');
      this.emitZoneAndState(true);
      return;
    }
    if (target.role === 'Blacksmith') {
      this.callbacks?.onTogglePanel('blacksmith');
      this.emitZoneAndState(true);
      return;
    }
    if (target.role === 'Banker') {
      this.callbacks?.onTogglePanel('bank');
      this.emitZoneAndState(true);
      return;
    }

    this.callbacks?.onDialogueOpen(target);
  }

  private tryPickupNearbyLoot(radius: number): boolean {
    let pickedAny = false;
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      const dist = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        drop.x,
        drop.y
      );
      if (dist <= radius) {
        const res = InventorySystem.addItem(
          this.player.state,
          drop.itemId,
          drop.quantity
        );
        if (res.ok) {
          if (this.targetLoot === drop) this.targetLoot = null;
          drop.destroy();
          this.lootDrops.splice(i, 1);
          this.audio.playPickup();
          this.pushChat('loot', 'LOOT', res.message);
          pickedAny = true;
        } else {
          this.pushChat('system', 'INVENTORY', res.message);
        }
      }
    }
    if (pickedAny) {
      const notes = QuestSystem.onInventoryChanged(this.player.state);
      for (const n of notes) this.pushChat('quest', 'QUEST', n);
      this.emitZoneAndState(true);
    }
    return pickedAny;
  }

  // ===== Inventory, Equipment, Progression, Quest & NPC Service Actions =====

  public useQuickSlot(slot: number): void {
    const itemId = slot === 1 ? 'hp_potion_small' : 'mp_potion_small';
    const res = InventorySystem.usePotionByItemId(this.player.state, itemId);
    if (res.ok) {
      this.audio.playHeal();
      this.spawnFloatingText(
        this.player.sprite.x,
        this.player.sprite.y - 24,
        slot === 1 ? '+HP' : '+MP',
        slot === 1 ? '#6ef29c' : '#7cd4ff',
        '11px'
      );
    }
    this.pushChat(res.ok ? 'loot' : 'system', 'ITEM', res.message);
    this.emitZoneAndState(true);
  }

  public useInventoryItem(uid: string): void {
    const res = InventorySystem.useItem(this.player.state, uid);
    if (res.ok) this.audio.playHeal();
    this.pushChat(res.ok ? 'loot' : 'system', 'ITEM', res.message);
    this.emitZoneAndState(true);
  }

  public equipInventoryItem(uid: string): void {
    const res = InventorySystem.equipItem(this.player.state, uid);
    if (res.ok) {
      this.player.recalculateStats(false);
      this.audio.playUiClick();
    }
    this.pushChat(res.ok ? 'loot' : 'system', 'EQUIP', res.message);
    this.emitZoneAndState(true);
  }

  public unequipSlot(slot: EquipmentSlot): void {
    const res = InventorySystem.unequipSlot(this.player.state, slot);
    if (res.ok) {
      this.player.recalculateStats(false);
      this.audio.playUiClick();
    }
    this.pushChat('system', 'EQUIP', res.message);
    this.emitZoneAndState(true);
  }

  public dropInventoryItem(uid: string): void {
    const res = InventorySystem.dropItem(this.player.state, uid);
    if (res.ok && res.droppedItemId && res.droppedQty) {
      this.lootDrops.push(
        new WorldItemDrop(
          this,
          this.player.sprite.x + 28,
          this.player.sprite.y + 8,
          res.droppedItemId,
          res.droppedQty
        )
      );
      this.audio.playUiClick();
    }
    this.pushChat('system', 'ITEM', res.message);
    this.emitZoneAndState(true);
  }

  public sortInventory(): void {
    InventorySystem.sortInventory(this.player.state);
    this.audio.playUiClick();
    this.emitZoneAndState(true);
  }

  public spendAttribute(attr: AttributeKey): void {
    if (ProgressionSystem.spendAttributePoint(this.player.state, attr)) {
      this.player.recalculateStats(false);
      this.audio.playUiClick();
      const meta = ATTRIBUTE_META[attr];
      this.pushChat('system', 'สเตตัส', `อัพ ${meta.code} (${meta.nameTh}) +1 สำเร็จ!`);
      this.emitZoneAndState(true);
    }
  }

  public changeJobClass(jobClass: JobClassId, resetStats = false): void {
    if (!this.player) return;
    const def = JOB_CLASSES[jobClass];
    if (!def) return;
    this.player.setJobClass(jobClass, resetStats);
    this.audio.playLevelUp();
    this.pushChat(
      'system',
      'เปลี่ยนอาชีพ',
      `เปลี่ยนสายอาชีพเป็น [${def.nameTh} · ${def.nameEn}] เรียบร้อย!`
    );
    this.emitZoneAndState(true);
  }

  public resetAttributes(): void {
    if (!this.player) return;
    ProgressionSystem.resetAttributes(this.player.state);
    this.player.refreshNameLabel();
    this.audio.playUiClick();
    this.pushChat('system', 'สเตตัส', 'รีเซ็ตแต้มสเตตัสเรียบร้อย พร้อมจัดสายใหม่!');
    this.emitZoneAndState(true);
  }

  public acceptQuest(questId: string): void {
    const res = QuestSystem.acceptQuest(this.player.state, questId);
    if (res.ok) this.audio.playInteract();
    this.pushChat('quest', 'QUEST', res.message);
    this.emitZoneAndState(true);
  }

  public claimQuest(questId: string): void {
    const res = QuestSystem.claimReward(this.player.state, questId);
    if (res.ok) {
      this.audio.playLevelUp();
      if (res.leveledUp && res.newLevel) {
        this.handleLevelUp(res.newLevel, 1);
      }
    }
    this.pushChat('quest', 'QUEST', res.message);
    this.emitZoneAndState(true);
  }

  public buyShopItem(itemId: string): void {
    const res = NpcServiceSystem.buyItem(this.player.state, itemId);
    if (res.ok) this.audio.playPickup();
    this.pushChat(res.ok ? 'loot' : 'system', 'SHOP', res.message);
    this.emitZoneAndState(true);
  }

  public sellShopItem(uid: string): void {
    const res = NpcServiceSystem.sellItem(this.player.state, uid);
    if (res.ok) this.audio.playPickup();
    this.pushChat(res.ok ? 'loot' : 'system', 'SHOP', res.message);
    this.emitZoneAndState(true);
  }

  public craftBlacksmithRecipe(recipeId: string): void {
    const res = NpcServiceSystem.craftRecipe(this.player.state, recipeId);
    if (res.ok) this.audio.playLevelUp();
    this.pushChat(res.ok ? 'loot' : 'system', 'FORGE', res.message);
    this.emitZoneAndState(true);
  }

  public depositBankItem(uid: string): void {
    const res = NpcServiceSystem.depositToBank(this.player.state, uid);
    if (res.ok) this.audio.playUiClick();
    this.pushChat('system', 'BANK', res.message);
    this.emitZoneAndState(true);
  }

  public withdrawBankItem(uid: string): void {
    const res = NpcServiceSystem.withdrawFromBank(this.player.state, uid);
    if (res.ok) this.audio.playUiClick();
    this.pushChat('system', 'BANK', res.message);
    this.emitZoneAndState(true);
  }

  public fastTravelToRegion(regionId: string): void {
    const waypoints: Record<string, { tx: number; ty: number }> = {
      starting_town: { tx: 16, ty: 15 },
      green_forest: { tx: 33, ty: 14 },
      abandoned_city: { tx: 71, ty: 14 },
      dark_cave: { tx: 15, ty: 56 },
      desert_wasteland: { tx: 46, ty: 67 },
      mysterious_island: { tx: 94, ty: 67 },
    };
    const wp = waypoints[regionId];
    if (!wp) return;
    this.clearMouseTargets();
    this.player.standUp();
    this.player.sprite.setPosition(
      wp.tx * TILE_SIZE + TILE_SIZE / 2,
      wp.ty * TILE_SIZE + TILE_SIZE / 2
    );
    this.player.updateMovement(0, 0, 0, this.time.now);
    this.audio.playInteract();
    this.emitZoneAndState(true);
  }

  public pushChat(
    channel: ChatMessage['channel'],
    sender: string,
    text: string
  ): void {
    this.callbacks?.onChatMessage({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channel,
      sender,
      text,
      timestamp: Date.now(),
    });
  }

  update(time: number, delta: number): void {
    if (!this.player) return;
    this.updateRemotePlayers(time);

    let vx = 0;
    let vy = 0;

    if (!this.inputBlocked && !this.isChatInputActive() && !this.player.isDead()) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;

      if (vx !== 0 || vy !== 0) {
        // Manual keyboard movement overrides mouse auto-pilot cleanly
        this.clearMouseTargets();
      } else {
        const autoVec = this.computeRagnarokMouseSteering(delta);
        vx = autoVec.vx;
        vy = autoVec.vy;
      }
    }

    this.player.updateMovement(vx, vy, delta, time, (hpGain, mpGain) => {
      const label = hpGain > 0 && mpGain > 0
        ? `+${hpGain} HP +${mpGain} MP`
        : hpGain > 0
        ? `+${hpGain} HP`
        : `+${mpGain} MP`;
      this.spawnFloatingText(
        this.player.sprite.x,
        this.player.sprite.y - 24,
        label,
        '#7af5a8',
        '10px'
      );
      this.emitZoneAndState(true);
    });

    if (this.lootDrops.length > 0) {
      this.tryPickupNearbyLoot(24);
    }

    // Update target lock ring visual on targeted monster
    if (this.targetMonster && this.targetMonster.isAlive()) {
      const pulse = 1 + Math.sin(time / 160) * 0.08;
      this.targetRing
        .setPosition(this.targetMonster.sprite.x, this.targetMonster.sprite.y + 8)
        .setScale(this.targetMonster.template.isBoss ? 1.5 * pulse : pulse)
        .setVisible(true);
    } else {
      this.targetMonster = null;
      this.targetRing.setVisible(false);
    }

    const tx = Math.floor(this.player.sprite.x / TILE_SIZE);
    const ty = Math.floor(this.player.sprite.y / TILE_SIZE);
    const playerZone = getZoneAtTile(tx, ty);
    for (const monster of this.monsters) {
      monster.update(
        this,
        time,
        this.player.sprite.x,
        this.player.sprite.y,
        playerZone.safeZone,
        (m, mult) => this.handleMonsterAttackPlayer(m, mult),
        (m, cx, cy, r) => this.handleBossSpecial(m, cx, cy, r)
      );
    }

    this.updateNearestInteractable();

    if (time - this.lastHudEmit >= 80) {
      this.lastHudEmit = time;
      this.emitZoneAndState(false);
    }
  }

  private computeRagnarokMouseSteering(deltaMs: number): { vx: number; vy: number } {
    // 1. Auto-Approach & Auto-Attack Targeted Monster (classic RO!)
    if (this.targetMonster) {
      if (!this.targetMonster.isAlive()) {
        this.targetMonster = null;
        return { vx: 0, vy: 0 };
      }
      const attackDist = this.targetMonster.template.isBoss
        ? 54
        : this.targetMonster.template.isMiniBoss
        ? 46
        : 38;
      const dx = this.targetMonster.sprite.x - this.player.sprite.x;
      const dy = this.targetMonster.sprite.y - this.player.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= attackDist) {
        this.player.faceTowards(
          this.targetMonster.sprite.x,
          this.targetMonster.sprite.y
        );
        this.triggerPrimaryAttack();
        return { vx: 0, vy: 0 };
      }
      return { vx: dx, vy: dy };
    }

    // 2. Auto-Walk to Clicked NPC / Chest / Signpost and Interact
    if (this.targetInteractable) {
      const ix = this.targetInteractable.tileX * TILE_SIZE + TILE_SIZE / 2;
      const iy = this.targetInteractable.tileY * TILE_SIZE + TILE_SIZE / 2;
      const dx = ix - this.player.sprite.x;
      const dy = iy - (this.player.sprite.y + 10);
      const dist = Math.hypot(dx, dy);
      if (dist <= 64) {
        const chosen = this.targetInteractable;
        this.player.faceTowards(ix, iy);
        this.targetInteractable = null;
        this.triggerInteract(chosen);
        return { vx: 0, vy: 0 };
      }
      return { vx: dx, vy: dy };
    }

    // 3. Auto-Walk to Clicked Loot Bag and Pick Up
    if (this.targetLoot) {
      if (this.targetLoot.pickedUp) {
        this.targetLoot = null;
        return { vx: 0, vy: 0 };
      }
      const dx = this.targetLoot.x - this.player.sprite.x;
      const dy = this.targetLoot.y - this.player.sprite.y;
      if (Math.hypot(dx, dy) <= 24) {
        this.tryPickupNearbyLoot(32);
        this.targetLoot = null;
        return { vx: 0, vy: 0 };
      }
      return { vx: dx, vy: dy };
    }

    // 4. Auto-Walk to Clicked Ground Tile
    if (this.moveGoal) {
      const dx = this.moveGoal.x - this.player.sprite.x;
      const dy = this.moveGoal.y - this.player.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 6) {
        this.moveGoal = null;
        this.clickMarker.setVisible(false);
        return { vx: 0, vy: 0 };
      }

      // Stop cleanly if blocked by a solid wall/obstacle for >350ms
      const moved = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        this.lastMoveCheckPos.x,
        this.lastMoveCheckPos.y
      );
      if (moved < 1.5) {
        this.stuckMs += deltaMs;
        if (this.stuckMs > 380 && !this.mouseHoldingMove) {
          this.moveGoal = null;
          this.clickMarker.setVisible(false);
          this.stuckMs = 0;
          return { vx: 0, vy: 0 };
        }
      } else {
        this.stuckMs = 0;
        this.lastMoveCheckPos = { x: this.player.sprite.x, y: this.player.sprite.y };
      }

      return { vx: dx, vy: dy };
    }

    return { vx: 0, vy: 0 };
  }

  private updateNearestInteractable(): void {
    let closest: WorldInteractable | null = null;
    let bestDist = 80;
    const px = this.player.sprite.x;
    const py = this.player.sprite.y + 10;

    for (const item of this.worldMap.interactables) {
      const ix = item.tileX * TILE_SIZE + TILE_SIZE / 2;
      const iy = item.tileY * TILE_SIZE + TILE_SIZE / 2;
      const d = Phaser.Math.Distance.Between(px, py, ix, iy);
      if (d < bestDist) {
        bestDist = d;
        closest = item;
      }
    }

    this.nearestInteractable = closest;
    if (closest) {
      const ix = closest.tileX * TILE_SIZE + TILE_SIZE / 2;
      const iy = closest.tileY * TILE_SIZE - 14;
      this.interactBubble.setPosition(ix, iy + Math.sin(this.time.now / 180) * 3);
      this.interactBubble.setVisible(true);
    } else {
      this.interactBubble.setVisible(false);
    }
  }

  private emitZoneAndState(force: boolean): void {
    if (force) {
      this.lastHudEmit = this.time.now;
    }
    const tx = Math.floor(this.player.sprite.x / TILE_SIZE);
    const ty = Math.floor(this.player.sprite.y / TILE_SIZE);
    const zone = getZoneAtTile(tx, ty);

    if (zone.id !== this.lastZoneId) {
      this.lastZoneId = zone.id;
      this.player.state.zoneId = zone.id;
      this.pushChat(
        'system',
        'แผนที่',
        `เข้าสู่ ${zone.code}: ${zone.name} (${zone.subtitle})`
      );
      const exploreNotes = QuestSystem.onZoneEntered(this.player.state, zone.id);
      for (const note of exploreNotes) {
        this.pushChat('quest', 'เควสต์', note);
      }
    }

    const monsterBlips = this.monsters
      .filter((m) => m.isAlive())
      .map((m) => ({
        x: m.sprite.x,
        y: m.sprite.y,
        isBoss: Boolean(m.template.isBoss || m.template.isMiniBoss),
      }));

    let activeBoss: ActiveBossHudInfo | null = null;
    for (const m of this.monsters) {
      if (!m.isAlive()) continue;
      if (!m.template.isBoss && !m.template.isMiniBoss) continue;
      const d = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        m.sprite.x,
        m.sprite.y
      );
      if (d <= 360) {
        activeBoss = {
          name: m.template.name,
          level: m.template.level,
          hp: m.hp,
          maxHp: m.template.maxHp,
          isBoss: Boolean(m.template.isBoss),
        };
        break;
      }
    }

    const selectedTarget: TargetHudInfo | null =
      this.targetMonster && this.targetMonster.isAlive()
        ? {
            name: this.targetMonster.template.name,
            level: this.targetMonster.template.level,
            hp: this.targetMonster.hp,
            maxHp: this.targetMonster.template.maxHp,
            kind:
              this.targetMonster.template.isBoss || this.targetMonster.template.isMiniBoss
                ? 'boss'
                : 'monster',
          }
        : null;

    if (force) {
      SaveSystem.scheduleAutoSave(this.player.state);
    }

    this.callbacks?.onStateChange(
      this.player,
      zone.name,
      zone.code,
      zone.safeZone,
      monsterBlips,
      activeBoss,
      selectedTarget,
      this.player.isSitting()
    );
  }

  public loadSavedPlayerState(saved: PlayerState, silent = false): void {
    if (!this.player) return;
    this.clearMouseTargets();
    this.player.state = ProgressionSystem.normalizeLoadedState(structuredClone(saved));
    const mapPixelW = this.worldMap.width * TILE_SIZE;
    const mapPixelH = this.worldMap.height * TILE_SIZE;
    const safeX = Phaser.Math.Clamp(saved.x || 384, TILE_SIZE, mapPixelW - TILE_SIZE);
    const safeY = Phaser.Math.Clamp(saved.y || 384, TILE_SIZE, mapPixelH - TILE_SIZE);
    this.player.sprite.setPosition(safeX, safeY);
    this.player.state.x = Math.round(safeX);
    this.player.state.y = Math.round(safeY);
    this.player.syncJobTexture();

    // Update opened chest textures
    for (const chestId of this.player.state.openedChests ?? []) {
      const sprite = this.chestSprites.get(chestId);
      if (sprite) sprite.setTexture('chest_open');
    }

    this.lastZoneId = '';
    this.emitZoneAndState(false);
    if (!silent) {
      this.pushChat(
        'system',
        'ระบบเซฟ',
        `โหลดข้อมูลตัวละคร "${this.player.state.name}" (Lv.${this.player.state.level}, ${this.player.state.gold} G) สำเร็จ!`
      );
    }
  }

  public sendOnlineChat(rawText: string): void {
    if (!this.player) return;
    const text = rawText.trim();
    if (!text) return;
    if (text.startsWith('/p ')) {
      const msg = text.slice(3).trim();
      if (msg) this.network.sendChat('party', msg);
      return;
    }
    if (text.startsWith('/g ')) {
      const msg = text.slice(3).trim();
      if (msg) this.network.sendChat('guild', msg);
      return;
    }
    this.pushChat('local', this.player.state.name, text);
    this.network.sendChat('global', text);
  }

  private initMultiplayer(): void {
    this.network.setCallbacks({
      onConnectionChange: (connected) => {
        if (connected && this.player) {
          this.network.sendHello({
            name: this.player.state.name,
            level: this.player.state.level,
            hp: this.player.state.hp,
            maxHp: this.player.state.stats.maxHp,
            mp: this.player.state.mp,
            maxMp: this.player.state.stats.maxMp,
            zoneId: this.player.state.zoneId,
            x: this.player.state.x,
            y: this.player.state.y,
            facing: this.player.state.facing,
            sitting: this.player.isSitting(),
          });
        }
      },
      onSocialUpdate: (social) => {
        for (const p of social.players) {
          if (p.id !== social.selfId) {
            this.upsertRemotePlayer(p);
          }
        }
        const activeIds = new Set(social.players.map((p) => p.id));
        for (const id of Array.from(this.remotePlayers.keys())) {
          if (!activeIds.has(id)) this.removeRemotePlayer(id);
        }
        this.callbacks?.onSocialUpdate?.(social);
      },
      onPlayerJoin: (p) => {
        if (p.id !== this.network.selfId) this.upsertRemotePlayer(p);
      },
      onPlayerMoved: (p) => {
        if (p.id !== this.network.selfId) this.upsertRemotePlayer(p);
      },
      onPlayerLeave: (id) => {
        this.removeRemotePlayer(id);
      },
      onPlayerAttack: (data) => {
        const remote = this.remotePlayers.get(data.playerId);
        if (!remote) return;
        const slash = this.add.sprite(data.x, data.y, 'slash_arc', 0).setDepth(14);
        slash.play('slash-vfx');
        slash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => slash.destroy());
      },
      onPlayerEmote: (data) => {
        const remote = this.remotePlayers.get(data.playerId);
        if (!remote) return;
        this.spawnFloatingText(remote.sprite.x, remote.sprite.y - 34, `✦ ${data.emote}`, '#ffe38a', '11px');
      },
      onChat: (msg) => {
        this.pushChat(msg.channel, msg.sender, msg.text);
      },
      onPartyExpBonus: (data) => {
        if (!this.player) return;
        const res = ProgressionSystem.grantExp(this.player.state, data.exp);
        this.pushChat(
          'quest',
          'ปาร์ตี้ EXP',
          `ได้รับโบนัสปาร์ตี้ +${data.exp} EXP จาก ${data.fromName} ที่กำจัด ${data.monsterName}!`
        );
        if (res.leveledUp) this.handleLevelUp(res.newLevel, res.levelsGained);
        this.emitZoneAndState(true);
      },
      onPvpHit: (data) => {
        if (data.targetId === this.network.selfId && this.player) {
          this.player.state.hp = Math.max(0, data.targetHp);
          this.spawnFloatingText(
            this.player.sprite.x,
            this.player.sprite.y - 22,
            `-${data.damage} PVP`,
            '#ff5464',
            '13px'
          );
          this.audio.playHit();
          this.emitZoneAndState(true);
        } else {
          const remote = this.remotePlayers.get(data.targetId);
          if (remote) {
            this.spawnFloatingText(
              remote.sprite.x,
              remote.sprite.y - 22,
              `-${data.damage} PVP`,
              '#ff8f4d',
              '13px'
            );
          }
        }
      },
      onPvpKill: (data) => {
        this.pushChat('combat', '⚔ PVP ARENA', `${data.winnerName} เอาชนะ ${data.loserName} ในการประลอง PVP!`);
        if (data.loserId === this.network.selfId && this.player) {
          this.player.state.hp = this.player.state.stats.maxHp;
          this.player.sprite.setPosition(16 * TILE_SIZE + 16, 15 * TILE_SIZE + 16);
          this.emitZoneAndState(true);
        }
      },
      onSystemNotice: (text) => {
        this.pushChat('system', 'ออนไลน์', text);
      },
    });

    void this.network.connect();
  }

  private upsertRemotePlayer(snap: OnlinePlayerSnapshot): void {
    let ent = this.remotePlayers.get(snap.id);
    const jobDef = JOB_CLASSES[snap.jobClass ?? 'swordsman'] ?? JOB_CLASSES.swordsman;
    const texKey = this.textures.exists(jobDef.spriteKey) ? jobDef.spriteKey : 'hero';
    const tagPrefix = snap.guildTag ? `[${snap.guildTag}] ` : `[${jobDef.nameTh}] `;
    const pvpBadge = snap.pvpEnabled ? ' [PVP]' : '';
    const labelText = `${tagPrefix}${snap.name} Lv.${snap.level}${pvpBadge}`;

    if (!ent) {
      const shadow = this.add.ellipse(snap.x, snap.y + 19, 24, 9, 0x090d13, 0.42).setDepth(6);
      const sprite = this.add.sprite(snap.x, snap.y, texKey, 16).setDepth(9.5);
      sprite.setTint(snap.pvpEnabled ? 0xffb3b8 : 0xffffff);
      sprite.play(`${texKey}-idle-down`);
      const label = this.add
        .text(snap.x, snap.y - 28, labelText, {
          fontFamily: '"Noto Sans Thai", "Inter", sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: snap.pvpEnabled ? '#ff808b' : '#55c5bd',
          stroke: '#090d13',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(19);
      ent = { id: snap.id, sprite, shadow, label, targetX: snap.x, targetY: snap.y, snapshot: snap };
      this.remotePlayers.set(snap.id, ent);
    } else {
      ent.targetX = snap.x;
      ent.targetY = snap.y;
      ent.snapshot = snap;
      if (ent.sprite.texture.key !== texKey) {
        ent.sprite.setTexture(texKey, 16);
      }
      ent.label.setText(labelText);
      ent.label.setColor(snap.pvpEnabled ? '#ff808b' : '#55c5bd');
      ent.sprite.setTint(snap.pvpEnabled ? 0xffb3b8 : 0xffffff);
    }
  }

  private removeRemotePlayer(id: string): void {
    const ent = this.remotePlayers.get(id);
    if (!ent) return;
    ent.sprite.destroy();
    ent.shadow.destroy();
    ent.label.destroy();
    this.remotePlayers.delete(id);
  }

  private updateRemotePlayers(time: number): void {
    // Smooth interpolation for remote players
    for (const ent of this.remotePlayers.values()) {
      const dx = ent.targetX - ent.sprite.x;
      const dy = ent.targetY - ent.sprite.y;
      const moving = Math.hypot(dx, dy) > 2;
      ent.sprite.x += dx * 0.22;
      ent.sprite.y += dy * 0.22;
      ent.shadow.setPosition(ent.sprite.x, ent.sprite.y + 19);
      ent.label.setPosition(ent.sprite.x, ent.sprite.y - 28);

      const jobDef = JOB_CLASSES[ent.snapshot.jobClass ?? 'swordsman'] ?? JOB_CLASSES.swordsman;
      const texKey = this.textures.exists(jobDef.spriteKey) ? jobDef.spriteKey : 'hero';
      const dir = ent.snapshot.facing || 'down';
      const animKey = ent.snapshot.sitting
        ? `${texKey}-sit-${dir}`
        : moving
          ? `${texKey}-walk-${dir}`
          : `${texKey}-idle-${dir}`;
      if (ent.sprite.anims.currentAnim?.key !== animKey && this.anims.exists(animKey)) {
        ent.sprite.play(animKey, true);
      }
    }

    // 10Hz state sync to WebSocket server
    if (this.network.connected && time - this.lastNetSync >= 100) {
      this.lastNetSync = time;
      this.network.sendSync({
        name: this.player.state.name,
        jobClass: this.player.state.jobClass,
        level: this.player.state.level,
        hp: this.player.state.hp,
        maxHp: this.player.state.stats.maxHp,
        mp: this.player.state.mp,
        maxMp: this.player.state.stats.maxMp,
        zoneId: this.player.state.zoneId,
        x: this.player.state.x,
        y: this.player.state.y,
        facing: this.player.state.facing,
        sitting: this.player.isSitting(),
      });
    }
  }
}
