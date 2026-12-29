import Phaser from 'phaser';
import { ITEMS_BY_ID, RARITY_COLORS } from '@bond-world/shared';

export class WorldItemDrop {
  public readonly id: string;
  public readonly itemId: string;
  public readonly quantity: number;
  public readonly sprite: Phaser.GameObjects.Image;
  public readonly label: Phaser.GameObjects.Text;
  public pickedUp = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    itemId: string,
    quantity: number
  ) {
    this.id = `drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.itemId = itemId;
    this.quantity = quantity;

    const def = ITEMS_BY_ID[itemId];
    const color = def ? RARITY_COLORS[def.rarity] : '#ffffff';

    this.sprite = scene.add.image(x, y, 'loot_bag').setDepth(7);
    this.label = scene.add
      .text(
        x,
        y - 16,
        `${def?.name ?? itemId}${quantity > 1 ? ` x${quantity}` : ''}`,
        {
          fontFamily: '"Silkscreen", monospace',
          fontSize: '8px',
          color,
          stroke: '#101522',
          strokeThickness: 3,
        }
      )
      .setOrigin(0.5)
      .setDepth(18);

    // Gentle retro loot bobbing animation
    scene.tweens.add({
      targets: this.sprite,
      y: y - 4,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  public get x(): number {
    return this.sprite.x;
  }

  public get y(): number {
    return this.sprite.y;
  }

  public destroy(): void {
    this.pickedUp = true;
    this.sprite.destroy();
    this.label.destroy();
  }
}
