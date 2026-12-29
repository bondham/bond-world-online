import {
  ITEMS_BY_ID,
  type EquipmentSlot,
  type ItemRarity,
  type PlayerState,
} from '@bond-world/shared';

const MAX_INVENTORY_SLOTS = 24;

const RARITY_ORDER: Record<ItemRarity, number> = {
  legendary: 5,
  epic: 4,
  rare: 3,
  uncommon: 2,
  common: 1,
};

export interface InventoryActionResult {
  ok: boolean;
  message: string;
}

export class InventorySystem {
  public static addItem(
    state: PlayerState,
    itemId: string,
    quantity = 1
  ): InventoryActionResult {
    const def = ITEMS_BY_ID[itemId];
    if (!def) {
      return { ok: false, message: `ไม่พบไอเทม: ${itemId}` };
    }

    let remaining = quantity;
    if (def.stackable) {
      for (const slot of state.inventory) {
        if (slot.itemId === itemId && slot.quantity < def.maxStack) {
          const space = def.maxStack - slot.quantity;
          const add = Math.min(space, remaining);
          slot.quantity += add;
          remaining -= add;
          if (remaining <= 0) {
            return { ok: true, message: `เก็บ ${def.name} x${quantity} เข้ากระเป๋าแล้ว` };
          }
        }
      }
    }

    while (remaining > 0) {
      if (state.inventory.length >= MAX_INVENTORY_SLOTS) {
        return { ok: false, message: 'กระเป๋าเต็มแล้ว!' };
      }
      const add = def.stackable ? Math.min(def.maxStack, remaining) : 1;
      state.inventory.push({
        uid: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        itemId,
        quantity: add,
      });
      remaining -= add;
    }

    return { ok: true, message: `เก็บ ${def.name} x${quantity} เข้ากระเป๋าแล้ว` };
  }

  public static useItem(
    state: PlayerState,
    uid: string
  ): InventoryActionResult {
    const idx = state.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมนี้ในกระเป๋า' };

    const inst = state.inventory[idx];
    const def = ITEMS_BY_ID[inst.itemId];
    if (!def || def.category !== 'potion') {
      return { ok: false, message: 'ไอเทมนี้ไม่สามารถกดใช้งานได้' };
    }

    if (def.healHp && state.hp >= state.stats.maxHp && !def.healMp) {
      return { ok: false, message: 'พลังชีวิต (HP) เต็มอยู่แล้ว' };
    }
    if (def.healMp && state.mp >= state.stats.maxMp && !def.healHp) {
      return { ok: false, message: 'มานา (MP) เต็มอยู่แล้ว' };
    }

    const parts: string[] = [];
    if (def.healHp) {
      const before = state.hp;
      state.hp = Math.min(state.stats.maxHp, state.hp + def.healHp);
      parts.push(`+${state.hp - before} HP`);
    }
    if (def.healMp) {
      const before = state.mp;
      state.mp = Math.min(state.stats.maxMp, state.mp + def.healMp);
      parts.push(`+${state.mp - before} MP`);
    }

    inst.quantity -= 1;
    if (inst.quantity <= 0) {
      state.inventory.splice(idx, 1);
    }

    return { ok: true, message: `ดื่ม ${def.name} (${parts.join(', ')})` };
  }

  public static usePotionByItemId(
    state: PlayerState,
    itemId: string
  ): InventoryActionResult {
    const found = state.inventory.find((i) => i.itemId === itemId);
    if (!found) {
      const def = ITEMS_BY_ID[itemId];
      return { ok: false, message: `ไม่มี ${def?.name ?? 'ยา'} เหลืออยู่ในกระเป๋า!` };
    }
    return this.useItem(state, found.uid);
  }

  public static equipItem(
    state: PlayerState,
    uid: string
  ): InventoryActionResult {
    const idx = state.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมนี้ในกระเป๋า' };

    const inst = state.inventory[idx];
    const def = ITEMS_BY_ID[inst.itemId];
    if (!def?.equipSlot) {
      return { ok: false, message: 'ไอเทมนี้ไม่สามารถสวมใส่ได้' };
    }

    if (def.requiredLevel && state.level < def.requiredLevel) {
      return {
        ok: false,
        message: `ต้องมีเลเวล ${def.requiredLevel} ขึ้นไปเพื่อสวมใส่ ${def.name}`,
      };
    }

    const slot = def.equipSlot;
    const prev = state.equipment[slot];
    state.inventory.splice(idx, 1);
    state.equipment[slot] = inst;
    if (prev) {
      state.inventory.push(prev);
    }

    return { ok: true, message: `สวมใส่ ${def.name} แล้ว` };
  }

  public static unequipSlot(
    state: PlayerState,
    slot: EquipmentSlot
  ): InventoryActionResult {
    const equipped = state.equipment[slot];
    if (!equipped) return { ok: false, message: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้' };
    if (state.inventory.length >= MAX_INVENTORY_SLOTS) {
      return { ok: false, message: 'กระเป๋าเต็มแล้ว!' };
    }

    const def = ITEMS_BY_ID[equipped.itemId];
    delete state.equipment[slot];
    state.inventory.push(equipped);
    return { ok: true, message: `ถอด ${def?.name ?? slot} ออกแล้ว` };
  }

  public static dropItem(
    state: PlayerState,
    uid: string
  ): InventoryActionResult & { droppedItemId?: string; droppedQty?: number } {
    const idx = state.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมนี้ในกระเป๋า' };
    const [removed] = state.inventory.splice(idx, 1);
    const def = ITEMS_BY_ID[removed.itemId];
    return {
      ok: true,
      message: `ทิ้ง ${def?.name ?? removed.itemId} x${removed.quantity} ลงพื้นแล้ว`,
      droppedItemId: removed.itemId,
      droppedQty: removed.quantity,
    };
  }

  public static sortInventory(state: PlayerState): void {
    state.inventory.sort((a, b) => {
      const da = ITEMS_BY_ID[a.itemId];
      const db = ITEMS_BY_ID[b.itemId];
      if (!da || !db) return 0;
      if (da.category !== db.category) {
        return da.category.localeCompare(db.category);
      }
      const rDiff = RARITY_ORDER[db.rarity] - RARITY_ORDER[da.rarity];
      if (rDiff !== 0) return rDiff;
      return da.name.localeCompare(db.name);
    });
  }
}
