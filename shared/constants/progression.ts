import type {
  AttributeKey,
  CharacterAttributes,
  DerivedStats,
  EquipmentState,
  JobClassId,
} from '../types/game.ts';
import { ITEMS_BY_ID } from './items.ts';
import { JOB_CLASSES } from './jobs.ts';

export const MAX_LEVEL = 100;
export const MAX_JOB_LEVEL = 50;
export const ATTRIBUTE_POINTS_PER_LEVEL = 5;

/**
 * Configurable RPG Base EXP curve: smooth early levels, steep endgame progression.
 */
export function getExpRequiredForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return Math.floor(100 * Math.pow(clamped, 1.55) + 25 * (clamped - 1));
}

/**
 * RO-style Job EXP curve (slightly faster early Job Levels so players feel job bonuses early).
 */
export function getJobExpRequiredForLevel(jobLevel: number): number {
  const clamped = Math.max(1, Math.min(MAX_JOB_LEVEL, Math.floor(jobLevel)));
  return Math.floor(65 * Math.pow(clamped, 1.48) + 15 * (clamped - 1));
}

/**
 * Classic Ragnarok Online stat point cost:
 * 1..10 -> 2 pts, 11..20 -> 3 pts, 21..30 -> 4 pts, etc.
 */
export function getAttributeUpgradeCost(currentValue: number): number {
  const safe = Math.max(1, Math.floor(currentValue));
  return Math.floor((safe - 1) / 10) + 2;
}

/**
 * Job Level stat bonuses (displayed as STR 15 + 4 in RO Status UI).
 */
export function getJobBonusAttributes(
  jobClass: JobClassId,
  jobLevel: number
): CharacterAttributes {
  const def = JOB_CLASSES[jobClass] ?? JOB_CLASSES.novice;
  const lv = Math.max(0, Math.floor(jobLevel) - 1);
  const w = def.jobBonusWeights;
  return {
    strength: Math.floor(lv * (w.strength ?? 0)),
    agility: Math.floor(lv * (w.agility ?? 0)),
    vitality: Math.floor(lv * (w.vitality ?? 0)),
    intelligence: Math.floor(lv * (w.intelligence ?? 0)),
    dexterity: Math.floor(lv * (w.dexterity ?? 0)),
    luck: Math.floor(lv * (w.luck ?? 0)),
  };
}

export function normalizeAttributes(
  raw?: Partial<CharacterAttributes> | null
): CharacterAttributes {
  return {
    strength: Math.max(1, Math.floor(raw?.strength ?? 5)),
    agility: Math.max(1, Math.floor(raw?.agility ?? 5)),
    vitality: Math.max(1, Math.floor(raw?.vitality ?? 5)),
    intelligence: Math.max(1, Math.floor(raw?.intelligence ?? 5)),
    dexterity: Math.max(1, Math.floor(raw?.dexterity ?? 5)),
    luck: Math.max(1, Math.floor(raw?.luck ?? 5)),
  };
}

export function computeDerivedStats(
  level: number,
  baseAttributes: Partial<CharacterAttributes>,
  equipment: EquipmentState,
  jobClass: JobClassId = 'novice',
  jobLevel = 1
): DerivedStats {
  const attrs = normalizeAttributes(baseAttributes);
  const jobDef = JOB_CLASSES[jobClass] ?? JOB_CLASSES.novice;
  const jobBonus = getJobBonusAttributes(jobClass, jobLevel);

  let str = attrs.strength + jobBonus.strength;
  let agi = attrs.agility + jobBonus.agility;
  let vit = attrs.vitality + jobBonus.vitality;
  let intl = attrs.intelligence + jobBonus.intelligence;
  let dex = attrs.dexterity + jobBonus.dexterity;
  let luk = attrs.luck + jobBonus.luck;

  let bonusAtk = 0;
  let bonusMatk = 0;
  let bonusDef = 0;
  let bonusMdef = 0;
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
    vit += def.bonuses.vitality ?? 0;
    intl += def.bonuses.intelligence ?? 0;
    dex += def.bonuses.dexterity ?? 0;
    luk += def.bonuses.luck ?? 0;
    bonusAtk += def.bonuses.attack ?? 0;
    bonusMatk += def.bonuses.magicAttack ?? 0;
    bonusDef += def.bonuses.defense ?? 0;
    bonusMdef += def.bonuses.magicDefense ?? 0;
    bonusHp += def.bonuses.maxHp ?? 0;
    bonusMp += def.bonuses.maxMp ?? 0;
    bonusSpd += def.bonuses.speed ?? 0;
    bonusCrit += def.bonuses.critRate ?? 0;
  }

  // Primary attack stat depends on RO job class (STR melee, DEX archer, INT mage/acolyte)
  const primaryOffense =
    jobDef.attackScaling === 'dex'
      ? Math.floor(dex * 1.85 + str * 0.4 + luk * 0.3)
      : jobDef.attackScaling === 'int'
      ? Math.floor(intl * 1.8 + dex * 0.45)
      : Math.floor(str * 1.85 + dex * 0.35 + luk * 0.25);

  const maxHp = Math.round((85 + level * 14 + vit * 9 + str * 2) * jobDef.hpMultiplier) + bonusHp;
  const maxMp = Math.round((36 + level * 6 + intl * 7 + dex * 1) * jobDef.mpMultiplier) + bonusMp;
  const attack = 8 + level * 2 + primaryOffense + bonusAtk;
  const magicAttack = 6 + level * 2 + Math.floor(intl * 2.1 + dex * 0.4) + bonusMatk;
  const defense = 4 + Math.floor(level * 1.1) + Math.floor(vit * 1.1 + agi * 0.3) + bonusDef;
  const magicDefense = 3 + Math.floor(level * 0.9) + Math.floor(intl * 1.0 + vit * 0.4) + bonusMdef;
  const hit = 100 + level + dex * 2 + Math.floor(luk * 0.4);
  const flee = 80 + level + agi * 2 + Math.floor(luk * 0.4);
  const aspd = Math.min(193, Math.round(jobDef.baseAspd + agi * 0.42 + dex * 0.14));
  const speed = Math.min(270, 128 + Math.floor(agi * 1.45) + bonusSpd);
  const critRate = Math.min(0.75, 0.05 + luk * 0.008 + agi * 0.002 + bonusCrit);

  return {
    maxHp,
    maxMp,
    attack,
    magicAttack,
    defense,
    magicDefense,
    hit,
    flee,
    aspd,
    speed,
    critRate,
  };
}

export function getRecommendedAttributeKeys(jobClass: JobClassId): AttributeKey[] {
  return (JOB_CLASSES[jobClass] ?? JOB_CLASSES.novice).recommendedStats;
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
