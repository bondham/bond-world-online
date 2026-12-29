import {
  ITEMS_BY_ID,
  QUEST_CATALOG,
  QUESTS_BY_ID,
  type PlayerState,
  type QuestDefinition,
  type QuestState,
} from '@bond-world/shared';
import { InventorySystem } from './InventorySystem';
import { ProgressionSystem } from './ProgressionSystem';

export interface QuestActionResult {
  ok: boolean;
  message: string;
  leveledUp?: boolean;
  newLevel?: number;
}

export class QuestSystem {
  public static getQuestState(state: PlayerState, questId: string): QuestState {
    return state.quests[questId]?.state ?? 'not_started';
  }

  public static getQuestProgress(state: PlayerState, questId: string): number {
    const def = QUESTS_BY_ID[questId];
    const rec = state.quests[questId];
    if (!def || !rec) return 0;
    if (def.objective.type === 'collect') {
      const count = state.inventory
        .filter((i) => i.itemId === def.objective.targetId)
        .reduce((sum, i) => sum + i.quantity, 0);
      return Math.min(def.objective.required, count);
    }
    return rec.progress;
  }

  public static acceptQuest(
    state: PlayerState,
    questId: string
  ): QuestActionResult {
    const def = QUESTS_BY_ID[questId];
    if (!def) return { ok: false, message: 'ไม่พบเควสต์นี้' };
    if (state.quests[questId]) {
      return { ok: false, message: `คุณรับเควสต์ "${def.title}" ไปแล้ว` };
    }

    let initialProgress = 0;
    let initialState: QuestState = 'in_progress';

    if (def.objective.type === 'explore') {
      if (state.discoveredZones.includes(def.objective.targetId)) {
        initialProgress = 1;
        initialState = 'completed';
      }
    } else if (def.objective.type === 'collect') {
      const count = state.inventory
        .filter((i) => i.itemId === def.objective.targetId)
        .reduce((sum, i) => sum + i.quantity, 0);
      initialProgress = Math.min(def.objective.required, count);
      if (initialProgress >= def.objective.required) {
        initialState = 'completed';
      }
    }

    state.quests[questId] = {
      questId,
      state: initialState,
      progress: initialProgress,
    };

    return {
      ok: true,
      message: `รับเควสต์: "${def.title}" แล้ว!`,
    };
  }

  public static onMonsterKilled(
    state: PlayerState,
    monsterTemplateId: string
  ): string[] {
    const notifications: string[] = [];
    for (const rec of Object.values(state.quests)) {
      if (rec.state !== 'in_progress') continue;
      const def = QUESTS_BY_ID[rec.questId];
      if (!def || def.objective.type !== 'kill') continue;
      if (def.objective.targetId !== monsterTemplateId) continue;

      rec.progress = Math.min(def.objective.required, rec.progress + 1);
      if (rec.progress >= def.objective.required) {
        rec.state = 'completed';
        notifications.push(
          `เควสต์สำเร็จ: "${def.title}"! เปิดหน้าต่างเควสต์ [Q] หรือคุยผู้เฒ่าโรแวนเพื่อรับรางวัล`
        );
      } else {
        notifications.push(
          `เควสต์ "${def.title}": ${rec.progress}/${def.objective.required} ${def.objective.targetName}`
        );
      }
    }
    return notifications;
  }

  public static onZoneEntered(state: PlayerState, zoneId: string): string[] {
    const notifications: string[] = [];
    if (!state.discoveredZones.includes(zoneId)) {
      state.discoveredZones.push(zoneId);
    }

    for (const rec of Object.values(state.quests)) {
      if (rec.state !== 'in_progress') continue;
      const def = QUESTS_BY_ID[rec.questId];
      if (!def || def.objective.type !== 'explore') continue;
      if (def.objective.targetId !== zoneId) continue;

      rec.progress = 1;
      rec.state = 'completed';
      notifications.push(
        `เควสต์สำเร็จ: "${def.title}"! เปิดหน้าต่างเควสต์ [Q] เพื่อรับรางวัล`
      );
    }
    return notifications;
  }

  public static onInventoryChanged(state: PlayerState): string[] {
    const notifications: string[] = [];
    for (const rec of Object.values(state.quests)) {
      if (rec.state !== 'in_progress') continue;
      const def = QUESTS_BY_ID[rec.questId];
      if (!def || def.objective.type !== 'collect') continue;

      const count = state.inventory
        .filter((i) => i.itemId === def.objective.targetId)
        .reduce((sum, i) => sum + i.quantity, 0);
      rec.progress = Math.min(def.objective.required, count);
      if (rec.progress >= def.objective.required) {
        rec.state = 'completed';
        notifications.push(
          `เควสต์พร้อมส่ง: "${def.title}" (${rec.progress}/${def.objective.required} ${def.objective.targetName})! กดรับรางวัลใน [Q]`
        );
      }
    }
    return notifications;
  }

  public static onTalkToNpc(state: PlayerState, npcId: string): string[] {
    const notifications: string[] = [];
    for (const rec of Object.values(state.quests)) {
      if (rec.state !== 'in_progress') continue;
      const def = QUESTS_BY_ID[rec.questId];
      if (!def || def.objective.type !== 'deliver') continue;
      if (def.objective.targetId !== npcId || !def.objective.deliverItemId) continue;

      const hasQty = state.inventory
        .filter((i) => i.itemId === def.objective.deliverItemId)
        .reduce((sum, i) => sum + i.quantity, 0);
      if (hasQty >= def.objective.required) {
        this.consumeItems(state, def.objective.deliverItemId, def.objective.required);
        rec.progress = def.objective.required;
        rec.state = 'completed';
        notifications.push(
          `ส่งของให้เควสต์ "${def.title}" สำเร็จ! กดรับรางวัลในหน้าต่างเควสต์ [Q]`
        );
      }
    }
    return notifications;
  }

  public static claimReward(
    state: PlayerState,
    questId: string
  ): QuestActionResult {
    const def = QUESTS_BY_ID[questId];
    const rec = state.quests[questId];
    if (!def || !rec) return { ok: false, message: 'ไม่พบเควสต์นี้' };
    if (rec.state !== 'completed') {
      return { ok: false, message: 'เควสต์นี้ยังไม่สำเร็จ' };
    }

    if (def.objective.type === 'collect') {
      const count = state.inventory
        .filter((i) => i.itemId === def.objective.targetId)
        .reduce((sum, i) => sum + i.quantity, 0);
      if (count < def.objective.required) {
        rec.state = 'in_progress';
        return {
          ok: false,
          message: `คุณต้องมี ${def.objective.targetName} ${def.objective.required} ชิ้นในกระเป๋า`,
        };
      }
      this.consumeItems(state, def.objective.targetId, def.objective.required);
    }

    rec.state = 'claimed';
    state.gold += def.rewardGold;
    const expRes = ProgressionSystem.grantExp(state, def.rewardExp);

    let rewardLabel = `+${def.rewardExp} EXP, +${def.rewardGold} G`;
    if (def.rewardItemId) {
      const itemDef = ITEMS_BY_ID[def.rewardItemId];
      InventorySystem.addItem(state, def.rewardItemId, 1);
      rewardLabel += `, ${itemDef?.name ?? def.rewardItemId}`;
    }

    return {
      ok: true,
      message: `รับรางวัลเควสต์ "${def.title}": ${rewardLabel}!`,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel,
    };
  }

  public static getAllQuests(): QuestDefinition[] {
    return QUEST_CATALOG;
  }

  private static consumeItems(
    state: PlayerState,
    itemId: string,
    qty: number
  ): void {
    let remaining = qty;
    for (let i = state.inventory.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = state.inventory[i];
      if (slot.itemId !== itemId) continue;
      const take = Math.min(slot.quantity, remaining);
      slot.quantity -= take;
      remaining -= take;
      if (slot.quantity <= 0) {
        state.inventory.splice(i, 1);
      }
    }
  }
}
