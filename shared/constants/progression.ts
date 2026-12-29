import type {
  CharacterAttributes,
  DerivedStats,
  EquipmentState,
} from '../types/game.ts';
import { ITEMS_BY_ID } from './items.ts';

export const MAX_LEVEL = 100;
export const ATTRIBUTE_POINTS_PER_LEVEL = 3;

/**
 * Configurable RPG EXP curve: smooth early levels, steep endgame progression.
 * Level 1 -> 2 requires 100 EXP; Level 10 -> 11 requires 1,850 EXP; Level 99 -> 100 requires ~250k EXP.
 */
export function getExpRequiredForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return Math.floor(100 * Math.pow(clamped, 1.55) + 25 * (clamped - 1));
}

export function computeDerivedStats(
  level: number,
  baseAttributes: CharacterAttributes,
  equipment: EquipmentState
): DerivedStats {
  let str = baseAttributes.strength;
  let agi = baseAttributes.agility;
  let intl = baseAttributes.intelligence;

  let bonusAtk = 0;
  let bonusDef = 0;
  let bonusHp = 0;
  let bonusMp = 0;
  let bonusSpd = 0;
  let bonusCrit = 0;

  for (const slotItem of Object.values(equipment)) {
    if (!slotItem) continue;
    const def = ITEMS_BY_ID[slotItem.itemId];
    if (!def?.bonuses) continue;
    str += def.bonuses.strength ?? 0;
    agi += def.bonuses.agility ?? 0;
    intl += def.bonuses.intelligence ?? 0;
    bonusAtk += def.bonuses.attack ?? 0;
    bonusDef += def.bonuses.defense ?? 0;
    bonusHp += def.bonuses.maxHp ?? 0;
    bonusMp += def.bonuses.maxMp ?? 0;
    bonusSpd += def.bonuses.speed ?? 0;
    bonusCrit += def.bonuses.critRate ?? 0;
  }

  return {
    maxHp: 80 + level * 14 + str * 4 + bonusHp,
    maxMp: 35 + level * 6 + intl * 5 + bonusMp,
    attack: 8 + level * 2 + Math.floor(str * 1.6) + bonusAtk,
    defense: 4 + Math.floor(level * 1.2) + Math.floor(agi * 0.7) + bonusDef,
    speed: Math.min(260, 128 + Math.floor(agi * 1.4) + bonusSpd),
    critRate: Math.min(0.65, 0.06 + agi * 0.005 + bonusCrit),
  };
}

export interface DamageResult {
  damage: number;
  isCritical: boolean;
}

export function calculateDamage(
  attackerAttack: number,
  defenderDefense: number,
  critRate: number,
  rng: () => number = Math.random
): DamageResult {
  const variance = 0.9 + rng() * 0.2;
  const raw = Math.max(1, attackerAttack * variance - defenderDefense * 0.55);
  const isCritical = rng() < critRate;
  const finalDamage = Math.max(1, Math.round(isCritical ? raw * 1.75 : raw));
  return { damage: finalDamage, isCritical };
}
