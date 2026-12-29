import {
  ATTRIBUTE_POINTS_PER_LEVEL,
  getExpRequiredForLevel,
  MAX_LEVEL,
  type PlayerState,
} from '@bond-world/shared';

export interface ExpGainResult {
  leveledUp: boolean;
  levelsGained: number;
  newLevel: number;
}

export class ProgressionSystem {
  public static grantExp(state: PlayerState, amount: number): ExpGainResult {
    if (state.level >= MAX_LEVEL) {
      return { leveledUp: false, levelsGained: 0, newLevel: state.level };
    }

    state.exp += Math.max(0, Math.floor(amount));
    let levelsGained = 0;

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

    return {
      leveledUp: levelsGained > 0,
      levelsGained,
      newLevel: state.level,
    };
  }

  public static spendAttributePoint(
    state: PlayerState,
    attr: 'strength' | 'agility' | 'intelligence'
  ): boolean {
    if (state.attributePoints <= 0) return false;
    state.attributePoints -= 1;
    state.attributes[attr] += 1;
    return true;
  }
}
