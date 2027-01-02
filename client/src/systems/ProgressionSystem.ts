import {
  ATTRIBUTE_POINTS_PER_LEVEL,
  computeDerivedStats,
  getAttributeUpgradeCost,
  getExpRequiredForLevel,
  getJobExpRequiredForLevel,
  JOB_CLASSES,
  MAX_JOB_LEVEL,
  MAX_LEVEL,
  normalizeAttributes,
  type AttributeKey,
  type JobClassId,
  type PlayerState,
} from '@bond-world/shared';

export interface ExpGainResult {
  leveledUp: boolean;
  levelsGained: number;
  newLevel: number;
  jobLeveledUp: boolean;
  jobLevelsGained: number;
  newJobLevel: number;
}

export class ProgressionSystem {
  public static grantExp(
    state: PlayerState,
    amount: number,
    jobAmount?: number
  ): ExpGainResult {
    const baseGain = Math.max(0, Math.floor(amount));
    const jobGain = Math.max(0, Math.floor(jobAmount ?? Math.round(baseGain * 0.72)));

    let levelsGained = 0;
    if (state.level < MAX_LEVEL) {
      state.exp += baseGain;
      while (state.level < MAX_LEVEL && state.exp >= state.expToNext) {
        state.exp -= state.expToNext;
        state.level += 1;
        state.attributePoints += ATTRIBUTE_POINTS_PER_LEVEL;
        state.expToNext = getExpRequiredForLevel(state.level);
        levelsGained += 1;
      }
      if (state.level >= MAX_LEVEL) {
        state.exp = 0;
      }
    }

    let jobLevelsGained = 0;
    if (!state.jobLevel) state.jobLevel = 1;
    if (!state.jobExpToNext) state.jobExpToNext = getJobExpRequiredForLevel(state.jobLevel);
    if (state.jobLevel < MAX_JOB_LEVEL) {
      state.jobExp = (state.jobExp ?? 0) + jobGain;
      while (state.jobLevel < MAX_JOB_LEVEL && state.jobExp >= state.jobExpToNext) {
        state.jobExp -= state.jobExpToNext;
        state.jobLevel += 1;
        state.skillPoints = (state.skillPoints ?? 0) + 1;
        state.jobExpToNext = getJobExpRequiredForLevel(state.jobLevel);
        jobLevelsGained += 1;
      }
      if (state.jobLevel >= MAX_JOB_LEVEL) {
        state.jobExp = 0;
      }
    }

    if (levelsGained > 0 || jobLevelsGained > 0) {
      this.recomputeStats(state, levelsGained > 0);
    }

    return {
      leveledUp: levelsGained > 0,
      levelsGained,
      newLevel: state.level,
      jobLeveledUp: jobLevelsGained > 0,
      jobLevelsGained,
      newJobLevel: state.jobLevel,
    };
  }

  public static spendAttributePoint(state: PlayerState, attr: AttributeKey): boolean {
    const current = state.attributes[attr] ?? 1;
    const cost = getAttributeUpgradeCost(current);
    if (state.attributePoints < cost) return false;
    state.attributePoints -= cost;
    state.attributes[attr] = current + 1;
    this.recomputeStats(state, false);
    return true;
  }

  public static changeJobClass(
    state: PlayerState,
    newJob: JobClassId,
    resetStatsToJobStarter = false
  ): void {
    const def = JOB_CLASSES[newJob] ?? JOB_CLASSES.novice;
    const changed = state.jobClass !== def.id;
    state.jobClass = def.id;
    if (changed) {
      state.jobLevel = 1;
      state.jobExp = 0;
      state.jobExpToNext = getJobExpRequiredForLevel(1);
    }
    if (resetStatsToJobStarter) {
      state.attributes = { ...def.startingAttributes };
      state.attributePoints = Math.max(0, (state.level - 1) * ATTRIBUTE_POINTS_PER_LEVEL + 6);
    }
    this.recomputeStats(state, true);
  }

  public static resetAttributes(state: PlayerState): void {
    const def = JOB_CLASSES[state.jobClass] ?? JOB_CLASSES.novice;
    state.attributes = { ...def.startingAttributes };
    state.attributePoints = Math.max(6, (state.level - 1) * ATTRIBUTE_POINTS_PER_LEVEL + 6);
    this.recomputeStats(state, false);
  }

  public static recomputeStats(state: PlayerState, fullHeal: boolean): void {
    state.attributes = normalizeAttributes(state.attributes);
    state.stats = computeDerivedStats(
      state.level,
      state.attributes,
      state.equipment,
      state.jobClass ?? 'novice',
      state.jobLevel ?? 1
    );
    if (fullHeal) {
      state.hp = state.stats.maxHp;
      state.mp = state.stats.maxMp;
    } else {
      state.hp = Math.min(state.hp, state.stats.maxHp);
      state.mp = Math.min(state.mp, state.stats.maxMp);
    }
  }

  /**
   * Backward-compatible migration for older 3-stat saves (localStorage or PostgreSQL).
   */
  public static normalizeLoadedState(raw: PlayerState): PlayerState {
    const validJobs: JobClassId[] = ['novice', 'swordsman', 'mage', 'archer', 'acolyte', 'thief'];
    const jobClass: JobClassId = validJobs.includes(raw.jobClass) ? raw.jobClass : 'swordsman';
    const isLegacy3Stat =
      typeof (raw.attributes as unknown as Record<string, unknown>)?.vitality !== 'number';

    raw.jobClass = jobClass;
    raw.jobLevel = Math.max(1, Math.floor(raw.jobLevel ?? 1));
    raw.jobExp = Math.max(0, Math.floor(raw.jobExp ?? 0));
    raw.jobExpToNext = getJobExpRequiredForLevel(raw.jobLevel);
    raw.skillPoints = Math.max(0, Math.floor(raw.skillPoints ?? Math.max(0, raw.jobLevel - 1)));
    raw.attributes = normalizeAttributes(raw.attributes);
    if (isLegacy3Stat) {
      // Give legacy players 6 bonus status points to enjoy the new 6-stat RO build system
      raw.attributePoints = Math.max(0, Math.floor(raw.attributePoints ?? 0)) + 6;
    }
    this.recomputeStats(raw, false);
    return raw;
  }
}
