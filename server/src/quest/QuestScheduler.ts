import type { StoryQuestDefinition } from '@bond-world/shared';

export class QuestScheduler {
  public getResetWindowKey(def: StoryQuestDefinition, now = new Date()): string {
    if (def.type === 'DAILY') {
      const y = now.getUTCFullYear();
      const m = String(now.getUTCMonth() + 1).padStart(2, '0');
      const d = String(now.getUTCDate()).padStart(2, '0');
      return `daily:${y}-${m}-${d}`;
    }
    if (def.type === 'WEEKLY') {
      const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000) + 1;
      const week = String(Math.ceil(dayOfYear / 7)).padStart(2, '0');
      return `weekly:${now.getUTCFullYear()}-W${week}`;
    }
    if (def.type === 'WORLD_EVENT') {
      const y = now.getUTCFullYear();
      const m = String(now.getUTCMonth() + 1).padStart(2, '0');
      return `event:${y}-${m}`;
    }
    return 'once';
  }
}
