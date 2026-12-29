import {
  BLACKSMITH_RECIPES,
  ITEMS_BY_ID,
  type PlayerState,
} from '@bond-world/shared';
import { InventorySystem } from './InventorySystem';

export interface ServiceResult {
  ok: boolean;
  message: string;
}

const MAX_BANK_SLOTS = 36;

export class NpcServiceSystem {
  public static buyItem(state: PlayerState, itemId: string): ServiceResult {
    const def = ITEMS_BY_ID[itemId];
    if (!def) return { ok: false, message: 'ไม่มีสินค้านี้จำหน่าย' };
    if (state.gold < def.value) {
      return {
        ok: false,
        message: `ทองไม่พอ! ต้องใช้ ${def.value} G (คุณมี ${state.gold} G)`,
      };
    }
    const addRes = InventorySystem.addItem(state, itemId, 1);
    if (!addRes.ok) return addRes;

    state.gold -= def.value;
    return { ok: true, message: `ซื้อ ${def.name} ในราคา ${def.value} G แล้ว` };
  }

  public static sellItem(state: PlayerState, uid: string): ServiceResult {
    const idx = state.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมในกระเป๋า' };

    const slot = state.inventory[idx];
    const def = ITEMS_BY_ID[slot.itemId];
    if (!def) return { ok: false, message: 'ไม่สามารถขายไอเทมนี้ได้' };

    const sellPrice = Math.max(1, Math.floor(def.value * 0.6));
    state.gold += sellPrice;
    slot.quantity -= 1;
    if (slot.quantity <= 0) {
      state.inventory.splice(idx, 1);
    }

    return { ok: true, message: `ขาย ${def.name} ได้รับ +${sellPrice} G` };
  }

  public static craftRecipe(state: PlayerState, recipeId: string): ServiceResult {
    const recipe = BLACKSMITH_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: 'ไม่พบสูตรตีอาวุธนี้' };

    if (state.gold < recipe.goldCost) {
      return {
        ok: false,
        message: `ต้องใช้ทอง ${recipe.goldCost} G เพื่อตีสร้างไอเทมนี้`,
      };
    }

    for (const mat of recipe.materials) {
      const owned = state.inventory
        .filter((i) => i.itemId === mat.itemId)
        .reduce((sum, i) => sum + i.quantity, 0);
      if (owned < mat.quantity) {
        const matDef = ITEMS_BY_ID[mat.itemId];
        return {
          ok: false,
          message: `วัตถุดิบไม่พอ: ต้องใช้ ${matDef?.name ?? mat.itemId} ${mat.quantity} ชิ้น (มี ${owned})`,
        };
      }
    }

    state.gold -= recipe.goldCost;
    for (const mat of recipe.materials) {
      let remaining = mat.quantity;
      for (let i = state.inventory.length - 1; i >= 0 && remaining > 0; i--) {
        const slot = state.inventory[i];
        if (slot.itemId !== mat.itemId) continue;
        const take = Math.min(slot.quantity, remaining);
        slot.quantity -= take;
        remaining -= take;
        if (slot.quantity <= 0) state.inventory.splice(i, 1);
      }
    }

    const addRes = InventorySystem.addItem(state, recipe.resultItemId, 1);
    const outDef = ITEMS_BY_ID[recipe.resultItemId];
    return addRes.ok
      ? { ok: true, message: `ตีสร้าง ${outDef?.name ?? recipe.resultItemId} สำเร็จ!` }
      : addRes;
  }

  public static depositToBank(state: PlayerState, uid: string): ServiceResult {
    const idx = state.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมในกระเป๋า' };

    const slot = state.inventory[idx];
    const def = ITEMS_BY_ID[slot.itemId];
    if (!def) return { ok: false, message: 'ไอเทมไม่ถูกต้อง' };

    if (def.stackable) {
      const existing = state.bank.find(
        (b) => b.itemId === slot.itemId && b.quantity < def.maxStack
      );
      if (existing) {
        const move = Math.min(def.maxStack - existing.quantity, slot.quantity);
        existing.quantity += move;
        slot.quantity -= move;
        if (slot.quantity <= 0) state.inventory.splice(idx, 1);
        return { ok: true, message: `ฝาก ${def.name} x${move} เข้าคลังธนาคารแล้ว` };
      }
    }

    if (state.bank.length >= MAX_BANK_SLOTS) {
      return { ok: false, message: 'คลังธนาคารเต็มแล้ว!' };
    }
    state.inventory.splice(idx, 1);
    state.bank.push(slot);
    return {
      ok: true,
      message: `ฝาก ${def.name} x${slot.quantity} เข้าคลังธนาคารแล้ว`,
    };
  }

  public static withdrawFromBank(state: PlayerState, uid: string): ServiceResult {
    const idx = state.bank.findIndex((b) => b.uid === uid);
    if (idx === -1) return { ok: false, message: 'ไม่พบไอเทมในคลังธนาคาร' };

    const slot = state.bank[idx];
    const def = ITEMS_BY_ID[slot.itemId];
    const res = InventorySystem.addItem(state, slot.itemId, slot.quantity);
    if (!res.ok) return res;

    state.bank.splice(idx, 1);
    return {
      ok: true,
      message: `ถอน ${def?.name ?? slot.itemId} x${slot.quantity} จากคลังธนาคารแล้ว`,
    };
  }
}
