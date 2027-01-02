import Phaser from 'phaser';
import {
  computeDerivedStats,
  getExpRequiredForLevel,
  getJobExpRequiredForLevel,
  JOB_CLASSES,
  type Direction,
  type JobClassId,
  type PlayerState,
} from '@bond-world/shared';
import { AudioSystem } from '../systems/AudioSystem';
import { ProgressionSystem } from '../systems/ProgressionSystem';

export type HeroPosture = 'idle' | 'walk' | 'attack' | 'hit' | 'dead' | 'sit' | 'cheer';
export type EmoteType = 'hi' | 'heart' | 'cheer' | 'alert' | 'sweat';

const EMOTE_FRAME: Record<EmoteType, number> = {
  hi: 0,
  heart: 1,
  cheer: 2,
  alert: 3,
  sweat: 4,
};

export function createInitialPlayerState(
  x: number,
  y: number,
  jobClass: JobClassId = 'swordsman'
): PlayerState {
  const jobDef = JOB_CLASSES[jobClass] ?? JOB_CLASSES.swordsman;
  const attributes = { ...jobDef.startingAttributes };
  const equipment = {
    weapon: { uid: 'eq-w1', itemId: 'wooden_sword', quantity: 1 },
    armor: { uid: 'eq-a1', itemId: 'cloth_tunic', quantity: 1 },
    boots: { uid: 'eq-b1', itemId: 'wanderer_boots', quantity: 1 },
  };
  const stats = computeDerivedStats(1, attributes, equipment, jobDef.id, 1);

  return {
    id: 'local-hero-1',
    name: 'Bond',
    jobClass: jobDef.id,
    level: 1,
    exp: 0,
    expToNext: getExpRequiredForLevel(1),
    jobLevel: 1,
    jobExp: 0,
    jobExpToNext: getJobExpRequiredForLevel(1),
    hp: stats.maxHp,
    mp: stats.maxMp,
    gold: 50,
    attributePoints: 6,
    skillPoints: 0,
    attributes,
    stats,
    zoneId: 'starting_town',
    x,
    y,
    facing: 'down',
    inventory: [
      { uid: 'inv-1', itemId: 'hp_potion_small', quantity: 5 },
      { uid: 'inv-2', itemId: 'mp_potion_small', quantity: 3 },
    ],
    bank: [],
    equipment,
    quests: {},
    discoveredZones: ['starting_town'],
    openedChests: [],
  };
}

export class Player {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly nameLabel: Phaser.GameObjects.Text;
  public state: PlayerState;
  public posture: HeroPosture = 'idle';

  private scene: Phaser.Scene;
  private audio: AudioSystem;
  private stepTimer = 0;
  private attackCooldownUntil = 0;
  private actionLockUntil = 0;
  private sitRegenTimer = 0;
  private emoteBubble: Phaser.GameObjects.Image | null = null;
  private emoteHideTimer?: Phaser.Time.TimerEvent;
  private shadow: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, y: number, audio: AudioSystem) {
    this.scene = scene;
    this.audio = audio;
    this.state = createInitialPlayerState(x, y, 'swordsman');

    this.shadow = scene.add.ellipse(x, y + 19, 24, 9, 0x090d13, 0.44).setDepth(6);

    const texKey = this.getSpriteKey();
    this.sprite = scene.physics.add.sprite(x, y, texKey, 16);
    this.sprite.setDepth(10);
    this.sprite.setCollideWorldBounds(true);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(18, 14);
    body.setOffset(15, 29);

    this.sprite.play(`${texKey}-idle-down`);

    this.nameLabel = scene.add
      .text(x, y - 28, this.formatNameLabel(), {
        fontFamily: '"Noto Sans Thai", "Inter", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f2ead8',
        stroke: '#090d13',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  public getSpriteKey(): string {
    const def = JOB_CLASSES[this.state.jobClass] ?? JOB_CLASSES.swordsman;
    return this.scene.textures.exists(def.spriteKey) ? def.spriteKey : 'hero';
  }

  private formatNameLabel(): string {
    const job = JOB_CLASSES[this.state.jobClass] ?? JOB_CLASSES.swordsman;
    return `[${job.nameTh}] ${this.state.name} Lv.${this.state.level}`;
  }

  public syncJobTexture(): void {
    const texKey = this.getSpriteKey();
    if (this.sprite.texture.key !== texKey) {
      this.sprite.setTexture(texKey, 16);
    }
    if (this.posture === 'sit') {
      this.sprite.setFrame(this.getSitFrame());
    } else if (this.posture !== 'dead') {
      this.sprite.play(`${texKey}-idle-${this.state.facing}`, true);
    }
    this.refreshNameLabel();
  }

  public setJobClass(jobClass: JobClassId, resetStats = false): void {
    ProgressionSystem.changeJobClass(this.state, jobClass, resetStats);
    this.syncJobTexture();
  }

  public isSitting(): boolean {
    return this.posture === 'sit';
  }

  public isDead(): boolean {
    return this.posture === 'dead';
  }

  private getSitFrame(): number {
    const dirIndex: Record<Direction, number> = { down: 0, up: 1, left: 2, right: 3 };
    return 48 + dirIndex[this.state.facing];
  }

  public toggleSit(): boolean {
    if (this.posture === 'dead') return false;
    if (this.posture === 'sit') {
      this.standUp();
      return false;
    }
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.posture = 'sit';
    this.sitRegenTimer = 0;
    this.sprite.stop();
    this.sprite.setFrame(this.getSitFrame());
    this.audio.playUiClick();
    return true;
  }

  public standUp(): void {
    if (this.posture === 'sit') {
      this.posture = 'idle';
      this.actionLockUntil = 0;
      this.sprite.play(`${this.getSpriteKey()}-idle-${this.state.facing}`, true);
    }
  }

  public faceTowards(targetX: number, targetY: number): void {
    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.state.facing = dx < 0 ? 'left' : 'right';
    } else {
      this.state.facing = dy < 0 ? 'up' : 'down';
    }
  }

  public playHitReaction(now: number): void {
    if (this.posture === 'dead') return;
    this.standUp();
    this.posture = 'hit';
    this.actionLockUntil = now + 220;
    this.sprite.setTint(0xff6b6b);
    this.sprite.play(`${this.getSpriteKey()}-hit`, true);
    this.scene.time.delayedCall(180, () => {
      if (this.sprite.active) this.sprite.clearTint();
    });
  }

  public playDeathPose(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.posture = 'dead';
    this.actionLockUntil = this.scene.time.now + 1100;
    this.sprite.play(`${this.getSpriteKey()}-death`, true);
  }

  public reviveAt(x: number, y: number): void {
    this.sprite.setPosition(x, y);
    this.sprite.clearTint();
    this.posture = 'idle';
    this.actionLockUntil = 0;
    this.state.hp = this.state.stats.maxHp;
    this.state.mp = this.state.stats.maxMp;
    this.sprite.play(`${this.getSpriteKey()}-idle-${this.state.facing}`, true);
    this.syncVisuals();
  }

  public triggerEmote(emote: EmoteType, now: number): void {
    if (this.posture === 'dead') return;
    this.audio.playInteract();

    if ((emote === 'hi' || emote === 'cheer') && this.posture !== 'sit') {
      this.posture = 'cheer';
      this.actionLockUntil = now + 900;
      this.sprite.play(`${this.getSpriteKey()}-cheer`, true);
    }

    if (this.emoteBubble) {
      this.emoteBubble.destroy();
      this.emoteBubble = null;
    }
    this.emoteHideTimer?.remove(false);

    this.emoteBubble = this.scene.add
      .image(this.sprite.x, this.sprite.y - 44, 'emote_sheet', EMOTE_FRAME[emote])
      .setDepth(32)
      .setScale(0.2);

    this.scene.tweens.add({
      targets: this.emoteBubble,
      scale: 1.05,
      duration: 180,
      ease: 'Back.Out',
    });

    this.emoteHideTimer = this.scene.time.delayedCall(2200, () => {
      if (this.emoteBubble) {
        this.emoteBubble.destroy();
        this.emoteBubble = null;
      }
    });
  }

  public updateMovement(
    vx: number,
    vy: number,
    deltaMs: number,
    now: number,
    onSitRegenTick?: (hpGain: number, mpGain: number) => void
  ): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.posture === 'dead') {
      body.setVelocity(0, 0);
      this.syncVisuals();
      return;
    }

    const texKey = this.getSpriteKey();
    const isMoving = Math.abs(vx) > 0.01 || Math.abs(vy) > 0.01;

    if (isMoving) {
      if (this.posture === 'sit' || this.posture === 'cheer') {
        this.posture = 'walk';
        this.actionLockUntil = 0;
      }

      const len = Math.hypot(vx, vy);
      const speed = this.state.stats.speed;
      body.setVelocity((vx / len) * speed, (vy / len) * speed);

      if (Math.abs(vx) >= Math.abs(vy)) {
        this.state.facing = vx < 0 ? 'left' : 'right';
      } else {
        this.state.facing = vy < 0 ? 'up' : 'down';
      }

      if (now >= this.actionLockUntil) {
        this.posture = 'walk';
        const animKey = `${texKey}-walk-${this.state.facing}`;
        if (this.sprite.anims.currentAnim?.key !== animKey) {
          this.sprite.play(animKey, true);
        }
      }

      this.stepTimer += deltaMs;
      if (this.stepTimer >= 270) {
        this.stepTimer = 0;
        this.audio.playStep();
      }
    } else {
      body.setVelocity(0, 0);

      if (this.posture === 'sit') {
        const sitFrame = this.getSitFrame();
        if (this.sprite.anims.isPlaying) {
          this.sprite.stop();
        }
        if (this.sprite.frame.name !== String(sitFrame)) {
          this.sprite.setFrame(sitFrame);
        }
        // Classic RO Sit Recovery boosted by VIT (HP) and INT (MP)
        this.sitRegenTimer += deltaMs;
        if (this.sitRegenTimer >= 1400) {
          this.sitRegenTimer = 0;
          const hpBefore = this.state.hp;
          const mpBefore = this.state.mp;
          const vitBonus = Math.floor((this.state.attributes.vitality ?? 5) * 0.6);
          const intBonus = Math.floor((this.state.attributes.intelligence ?? 5) * 0.5);
          this.state.hp = Math.min(
            this.state.stats.maxHp,
            this.state.hp + Math.max(4, Math.round(this.state.stats.maxHp * 0.06) + vitBonus)
          );
          this.state.mp = Math.min(
            this.state.stats.maxMp,
            this.state.mp + Math.max(3, Math.round(this.state.stats.maxMp * 0.08) + intBonus)
          );
          const hpGain = this.state.hp - hpBefore;
          const mpGain = this.state.mp - mpBefore;
          if (hpGain > 0 || mpGain > 0) {
            onSitRegenTick?.(hpGain, mpGain);
          }
        }
      } else if (now >= this.actionLockUntil) {
        this.posture = 'idle';
        const idleKey = `${texKey}-idle-${this.state.facing}`;
        if (this.sprite.anims.currentAnim?.key !== idleKey) {
          this.sprite.play(idleKey, true);
        }
      }
    }

    this.syncVisuals();
  }

  private syncVisuals(): void {
    this.state.x = Math.round(this.sprite.x);
    this.state.y = Math.round(this.sprite.y);
    const labelOffset = this.posture === 'sit' ? 22 : 28;
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 19);
    this.nameLabel.setPosition(this.sprite.x, this.sprite.y - labelOffset);
    if (this.emoteBubble) {
      this.emoteBubble.setPosition(this.sprite.x, this.sprite.y - 44);
    }
  }

  public refreshNameLabel(): void {
    this.nameLabel.setText(this.formatNameLabel());
  }

  public recalculateStats(fullHeal = false): void {
    const prevMaxHp = this.state.stats.maxHp;
    const prevMaxMp = this.state.stats.maxMp;
    this.state.stats = computeDerivedStats(
      this.state.level,
      this.state.attributes,
      this.state.equipment,
      this.state.jobClass ?? 'swordsman',
      this.state.jobLevel ?? 1
    );
    if (fullHeal) {
      this.state.hp = this.state.stats.maxHp;
      this.state.mp = this.state.stats.maxMp;
    } else {
      const hpDiff = Math.max(0, this.state.stats.maxHp - prevMaxHp);
      const mpDiff = Math.max(0, this.state.stats.maxMp - prevMaxMp);
      this.state.hp = Math.min(this.state.stats.maxHp, this.state.hp + hpDiff);
      this.state.mp = Math.min(this.state.stats.maxMp, this.state.mp + mpDiff);
    }
    this.refreshNameLabel();
  }

  public performSlash(scene: Phaser.Scene, now: number): {
    executed: boolean;
    hitX: number;
    hitY: number;
    radius: number;
  } {
    const jobDef = JOB_CLASSES[this.state.jobClass] ?? JOB_CLASSES.swordsman;
    const reach = Math.min(64, Math.round(jobDef.attackRangePx * 0.55));
    const offsets: Record<Direction, { dx: number; dy: number; angle: number }> = {
      right: { dx: reach, dy: 0, angle: 0 },
      down: { dx: 0, dy: reach, angle: 90 },
      left: { dx: -reach, dy: 0, angle: 180 },
      up: { dx: 0, dy: -reach, angle: 270 },
    };
    const off = offsets[this.state.facing];
    const hitX = this.sprite.x + off.dx;
    const hitY = this.sprite.y + off.dy;
    const hitRadius = jobDef.attackRangePx > 80 ? 48 : 36;

    if (this.posture === 'dead' || now < this.attackCooldownUntil) {
      return { executed: false, hitX, hitY, radius: hitRadius };
    }

    // RO ASPD scales attack speed smoothly (150..193 -> 430ms..190ms)
    const cooldownMs = Math.max(190, Math.round(430 - Math.max(0, (this.state.stats.aspd ?? 156) - 150) * 5.5));
    this.standUp();
    this.posture = 'attack';
    this.attackCooldownUntil = now + cooldownMs;
    this.actionLockUntil = now + Math.min(260, cooldownMs - 20);
    this.audio.playSlash();
    this.sprite.play(`${this.getSpriteKey()}-attack-${this.state.facing}`, true);

    const slash = scene.add
      .sprite(hitX, hitY, 'slash_arc', 0)
      .setDepth(18)
      .setAngle(off.angle)
      .setScale(jobDef.attackRangePx > 80 ? 1.25 : 1.1);
    if (jobDef.id === 'mage') slash.setTint(0x579fe0);
    else if (jobDef.id === 'acolyte') slash.setTint(0xf1d28a);
    else if (jobDef.id === 'archer') slash.setTint(0x70b879);
    else if (jobDef.id === 'thief') slash.setTint(0x8f83df);
    slash.play('slash-vfx');
    slash.once('animationcomplete', () => slash.destroy());

    return { executed: true, hitX, hitY, radius: hitRadius };
  }
}
