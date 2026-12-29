import Phaser from 'phaser';
import {
  getZoneAtTile,
  TILE_SIZE,
  type MonsterAIState,
  type MonsterTemplate,
} from '@bond-world/shared';

export class Monster {
  public readonly uid: string;
  public readonly template: MonsterTemplate;
  public readonly spawnX: number;
  public readonly spawnY: number;
  public readonly sprite: Phaser.Physics.Arcade.Sprite;

  public hp: number;
  public aiState: MonsterAIState = 'idle';

  private nameText: Phaser.GameObjects.Text;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFill: Phaser.GameObjects.Rectangle;
  private hpBarWidth: number;
  private patrolTarget: { x: number; y: number } | null = null;
  private nextPatrolAt = 0;
  private lastAttackAt = 0;
  private lastSpecialAt = 0;
  private respawnAt = 0;
  private knockbackUntil = 0;

  constructor(
    scene: Phaser.Scene,
    uid: string,
    template: MonsterTemplate,
    spawnX: number,
    spawnY: number
  ) {
    this.uid = uid;
    this.template = template;
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.hp = template.maxHp;

    this.sprite = scene.physics.add.sprite(spawnX, spawnY, template.spriteKey, 0);
    this.sprite.setDepth(template.isBoss || template.isMiniBoss ? 10 : 9);
    this.sprite.setCollideWorldBounds(true);
    if (scene.anims.exists(`${template.spriteKey}-anim`)) {
      this.sprite.play(`${template.spriteKey}-anim`);
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (template.isBoss) {
      body.setSize(42, 36);
      body.setOffset(11, 20);
    } else if (template.isMiniBoss) {
      body.setSize(30, 26);
      body.setOffset(9, 16);
    } else {
      body.setSize(20, 18);
      body.setOffset(6, 12);
    }

    const prefix = template.isBoss
      ? '★ BOSS '
      : template.isMiniBoss
      ? '◆ MINI-BOSS '
      : '';
    const nameColor = template.isBoss
      ? '#ffca45'
      : template.isMiniBoss
      ? '#d58cff'
      : '#ffb4a2';

    this.hpBarWidth = template.isBoss ? 52 : template.isMiniBoss ? 40 : 28;
    const yOffset = template.isBoss ? 34 : template.isMiniBoss ? 28 : 24;

    this.nameText = scene.add
      .text(spawnX, spawnY - yOffset, `${prefix}${template.name} Lv.${template.level}`, {
        fontFamily: '"Silkscreen", monospace',
        fontSize: template.isBoss ? '9px' : '8px',
        color: nameColor,
        stroke: '#101522',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(19);

    this.hpBarBg = scene.add
      .rectangle(spawnX, spawnY - yOffset + 9, this.hpBarWidth, 4, 0x101522)
      .setDepth(19);
    this.hpBarFill = scene.add
      .rectangle(
        spawnX - this.hpBarWidth / 2,
        spawnY - yOffset + 9,
        this.hpBarWidth,
        4,
        template.isBoss ? 0xff7b29 : template.isMiniBoss ? 0xb56bff : 0xe84855
      )
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.nextPatrolAt = scene.time.now + 1000 + Math.random() * 2500;
  }

  public isAlive(): boolean {
    return this.aiState !== 'dead';
  }

  public takeDamage(
    scene: Phaser.Scene,
    amount: number,
    fromX: number,
    fromY: number,
    now: number
  ): boolean {
    if (!this.isAlive()) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.updateHpBar();

    this.sprite.setTint(0xff6b6b);
    scene.time.delayedCall(120, () => {
      if (this.sprite.active) this.sprite.clearTint();
    });

    // Bosses resist knockback slightly
    const kbForce = this.template.isBoss ? 45 : this.template.isMiniBoss ? 75 : 140;
    const angle = Phaser.Math.Angle.Between(fromX, fromY, this.sprite.x, this.sprite.y);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(angle) * kbForce, Math.sin(angle) * kbForce);
    this.knockbackUntil = now + 130;

    if (this.hp > 0) {
      this.aiState = 'chase';
      return false;
    }

    this.die(now);
    return true;
  }

  private die(now: number): void {
    this.aiState = 'dead';
    this.respawnAt = now + this.template.respawnMs;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    this.sprite.setVisible(false);
    this.nameText.setVisible(false);
    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);
  }

  private respawn(now: number): void {
    this.hp = this.template.maxHp;
    this.aiState = 'idle';
    this.sprite.setPosition(this.spawnX, this.spawnY);
    this.sprite.clearTint();
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setVelocity(0, 0);
    this.sprite.setVisible(true);
    this.nameText.setVisible(true);
    this.hpBarBg.setVisible(true);
    this.hpBarFill.setVisible(true);
    this.nextPatrolAt = now + 1500;
    this.updateHpBar();
    this.syncOverlay();
  }

  public update(
    scene: Phaser.Scene,
    now: number,
    playerX: number,
    playerY: number,
    playerInSafeZone: boolean,
    onAttackPlayer: (monster: Monster, multiplier?: number) => void,
    onBossSpecial?: (monster: Monster, cx: number, cy: number, radius: number) => void
  ): void {
    if (this.aiState === 'dead') {
      if (now >= this.respawnAt) {
        this.respawn(now);
      }
      return;
    }

    if (now < this.knockbackUntil) {
      this.syncOverlay();
      return;
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const distToPlayer = Phaser.Math.Distance.Between(
      this.sprite.x,
      this.sprite.y,
      playerX,
      playerY
    );
    const distFromSpawn = Phaser.Math.Distance.Between(
      this.sprite.x,
      this.sprite.y,
      this.spawnX,
      this.spawnY
    );

    const tileZone = getZoneAtTile(
      Math.floor(this.sprite.x / TILE_SIZE),
      Math.floor(this.sprite.y / TILE_SIZE)
    );
    if (
      (playerInSafeZone || distFromSpawn > this.template.leashRange || tileZone.safeZone) &&
      (this.aiState === 'chase' || this.aiState === 'attack')
    ) {
      this.aiState = 'return';
    }

    if (this.aiState === 'return') {
      if (distFromSpawn < 12) {
        body.setVelocity(0, 0);
        this.hp = this.template.maxHp;
        this.updateHpBar();
        this.aiState = 'idle';
        this.nextPatrolAt = now + 1800;
      } else {
        const angle = Phaser.Math.Angle.Between(
          this.sprite.x,
          this.sprite.y,
          this.spawnX,
          this.spawnY
        );
        body.setVelocity(
          Math.cos(angle) * this.template.speed * 1.15,
          Math.sin(angle) * this.template.speed * 1.15
        );
      }
      this.syncOverlay();
      return;
    }

    if (!playerInSafeZone && distToPlayer <= this.template.aggroRange) {
      // Boss / Mini-Boss AoE telegraph skill
      if (
        (this.template.isBoss || this.template.isMiniBoss) &&
        this.template.specialCooldownMs &&
        this.template.specialRadius &&
        now - this.lastSpecialAt >= this.template.specialCooldownMs &&
        distToPlayer <= this.template.specialRadius + 30
      ) {
        this.lastSpecialAt = now;
        const cx = this.sprite.x;
        const cy = this.sprite.y;
        const radius = this.template.specialRadius;
        const color = this.template.isBoss ? 0xff4d29 : 0xb56bff;
        const ring = scene.add.circle(cx, cy, radius, color, 0.22).setDepth(6);
        ring.setStrokeStyle(2, color, 0.9);
        scene.tweens.add({
          targets: ring,
          alpha: 0.65,
          duration: 650,
          onComplete: () => {
            ring.destroy();
            if (this.isAlive()) {
              onBossSpecial?.(this, cx, cy, radius);
            }
          },
        });
      }

      if (distToPlayer <= this.template.attackRange) {
        this.aiState = 'attack';
        body.setVelocity(0, 0);
        if (now - this.lastAttackAt >= this.template.attackCooldownMs) {
          this.lastAttackAt = now;
          onAttackPlayer(this, 1);
        }
      } else {
        this.aiState = 'chase';
        const angle = Phaser.Math.Angle.Between(
          this.sprite.x,
          this.sprite.y,
          playerX,
          playerY
        );
        body.setVelocity(
          Math.cos(angle) * this.template.speed,
          Math.sin(angle) * this.template.speed
        );
      }
      this.syncOverlay();
      return;
    }

    if (this.aiState === 'chase' || this.aiState === 'attack') {
      this.aiState = 'return';
      this.syncOverlay();
      return;
    }

    if (this.aiState === 'idle') {
      body.setVelocity(0, 0);
      if (now >= this.nextPatrolAt) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 24 + Math.random() * 48;
        this.patrolTarget = {
          x: this.spawnX + Math.cos(angle) * radius,
          y: this.spawnY + Math.sin(angle) * radius,
        };
        this.aiState = 'patrol';
      }
    } else if (this.aiState === 'patrol' && this.patrolTarget) {
      const dist = Phaser.Math.Distance.Between(
        this.sprite.x,
        this.sprite.y,
        this.patrolTarget.x,
        this.patrolTarget.y
      );
      if (dist < 10) {
        body.setVelocity(0, 0);
        this.aiState = 'idle';
        this.nextPatrolAt = now + 1800 + Math.random() * 2200;
      } else {
        const angle = Phaser.Math.Angle.Between(
          this.sprite.x,
          this.sprite.y,
          this.patrolTarget.x,
          this.patrolTarget.y
        );
        body.setVelocity(
          Math.cos(angle) * this.template.speed * 0.55,
          Math.sin(angle) * this.template.speed * 0.55
        );
      }
    }

    this.syncOverlay();
  }

  private updateHpBar(): void {
    const pct = Math.max(0, Math.min(1, this.hp / this.template.maxHp));
    this.hpBarFill.setSize(Math.round(this.hpBarWidth * pct), 4);
  }

  private syncOverlay(): void {
    const yOffset = this.template.isBoss ? 34 : this.template.isMiniBoss ? 28 : 24;
    this.nameText.setPosition(this.sprite.x, this.sprite.y - yOffset);
    this.hpBarBg.setPosition(this.sprite.x, this.sprite.y - yOffset + 9);
    this.hpBarFill.setPosition(
      this.sprite.x - this.hpBarWidth / 2,
      this.sprite.y - yOffset + 9
    );
  }
}
