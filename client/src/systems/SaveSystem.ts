import type { PlayerState } from '@bond-world/shared';
import { auth, sqlClient } from '../firebase';

const LOCAL_SAVE_KEY = 'bond_world_online_save_v1';

export interface SaveSlotSummary {
  slotName: string;
  heroName: string;
  level: number;
  zoneId: string;
  gold: number;
  updatedAt: string;
  source: 'postgresql' | 'local';
}

export interface SaveOperationResult {
  ok: boolean;
  source: 'postgresql' | 'local';
  message: string;
  savedAt?: string;
}

export interface LoadOperationResult {
  ok: boolean;
  source?: 'postgresql' | 'local';
  state?: PlayerState;
  savedAt?: string;
  message: string;
}

/**
 * Dual-Layer Save System for BOND WORLD ONLINE:
 * 1. Primary Cloud Persistence: Managed PostgreSQL via Firebase SQL Connect (when signed in with Google)
 * 2. Instant Local Fallback: Browser localStorage auto-save so guests & offline players never lose progress
 */
export class SaveSystem {
  public static saveLocal(state: PlayerState): SaveOperationResult {
    try {
      const savedAt = new Date().toISOString();
      const payload = { savedAt, state };
      window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(payload));
      return {
        ok: true,
        source: 'local',
        savedAt,
        message: 'บันทึกเกมลงเครื่อง (Local) เรียบร้อยแล้ว',
      };
    } catch (err) {
      return {
        ok: false,
        source: 'local',
        message: `ไม่สามารถบันทึก Local ได้: ${String(err)}`,
      };
    }
  }

  public static loadLocal(): LoadOperationResult {
    try {
      const raw = window.localStorage.getItem(LOCAL_SAVE_KEY);
      if (!raw) {
        return { ok: false, message: 'ยังไม่พบไฟล์เซฟในเครื่อง' };
      }
      const parsed = JSON.parse(raw) as { savedAt?: string; state?: PlayerState };
      if (!parsed?.state || typeof parsed.state.level !== 'number') {
        return { ok: false, message: 'ไฟล์เซฟในเครื่องไม่สมบูรณ์' };
      }
      return {
        ok: true,
        source: 'local',
        state: parsed.state,
        savedAt: parsed.savedAt,
        message: `โหลดเซฟจากเครื่องสำเร็จ (Lv.${parsed.state.level} ${parsed.state.name})`,
      };
    } catch (err) {
      return { ok: false, message: `โหลดเซฟจากเครื่องล้มเหลว: ${String(err)}` };
    }
  }

  public static async saveCloud(
    state: PlayerState,
    slotName = 'slot_1'
  ): Promise<SaveOperationResult> {
    // Always keep local backup in sync
    this.saveLocal(state);

    const user = auth.currentUser;
    if (!user) {
      return {
        ok: true,
        source: 'local',
        savedAt: new Date().toISOString(),
        message: 'บันทึก Local แล้ว (เข้าสู่ระบบ Google เพื่อซิงค์ลง PostgreSQL Cloud)',
      };
    }

    try {
      const nowIso = new Date().toISOString();
      const { error } = await sqlClient.from('game_saves').upsert(
        {
          user_id: user.uid,
          slot_name: slotName,
          hero_name: state.name,
          level: Math.max(1, Math.min(100, Math.floor(state.level))),
          zone_id: state.zoneId,
          gold: Math.max(0, Math.floor(state.gold)),
          save_data: state,
          updated_at: nowIso,
        },
        { onConflict: 'user_id,slot_name' }
      );

      if (error) {
        return {
          ok: false,
          source: 'postgresql',
          message: `บันทึก PostgreSQL ล้มเหลว: ${error.message ?? JSON.stringify(error)}`,
        };
      }

      return {
        ok: true,
        source: 'postgresql',
        savedAt: nowIso,
        message: `✓ บันทึกเกมลง PostgreSQL Cloud แล้ว (Lv.${state.level} ${state.name})`,
      };
    } catch (err) {
      return {
        ok: false,
        source: 'postgresql',
        message: `เชื่อมต่อ PostgreSQL ไม่สำเร็จ: ${String(err)}`,
      };
    }
  }

  public static async loadCloud(slotName = 'slot_1'): Promise<LoadOperationResult> {
    const user = auth.currentUser;
    if (!user) {
      return this.loadLocal();
    }

    try {
      const { data, error } = await sqlClient
        .from('game_saves')
        .select('slot_name, hero_name, level, zone_id, gold, save_data, updated_at')
        .eq('user_id', user.uid)
        .eq('slot_name', slotName);

      if (error) {
        return {
          ok: false,
          source: 'postgresql',
          message: `โหลดจาก PostgreSQL ล้มเหลว: ${error.message ?? JSON.stringify(error)}`,
        };
      }

      const row = Array.isArray(data) ? data[0] : null;
      if (!row || !row.save_data) {
        return {
          ok: false,
          source: 'postgresql',
          message: 'ยังไม่พบข้อมูลเซฟบน PostgreSQL Cloud สำหรับบัญชีนี้',
        };
      }

      const loadedState = row.save_data as PlayerState;
      this.saveLocal(loadedState);
      return {
        ok: true,
        source: 'postgresql',
        state: loadedState,
        savedAt: String(row.updated_at ?? ''),
        message: `✓ โหลดเซฟจาก PostgreSQL Cloud สำเร็จ (Lv.${loadedState.level} ${loadedState.name})`,
      };
    } catch (err) {
      return {
        ok: false,
        source: 'postgresql',
        message: `เชื่อมต่อ PostgreSQL ไม่สำเร็จ: ${String(err)}`,
      };
    }
  }
}
