import type { AttributeKey, CharacterAttributes, JobClassId } from '../types/game.ts';

export interface JobClassDefinition {
  id: JobClassId;
  nameEn: string;
  nameTh: string;
  roleTh: string;
  descriptionTh: string;
  accentColor: string;
  spriteKey: string;
  portraitUrl: string;
  recommendedStats: AttributeKey[];
  buildGuideTh: string;
  startingAttributes: CharacterAttributes;
  hpMultiplier: number;
  mpMultiplier: number;
  attackScaling: 'str' | 'dex' | 'int';
  attackRangePx: number;
  baseAspd: number;
  jobBonusWeights: Partial<Record<AttributeKey, number>>;
  signatureSkills: Array<{ name: string; descTh: string }>;
}

export const JOB_CLASSES: Record<JobClassId, JobClassDefinition> = {
  novice: {
    id: 'novice',
    nameEn: 'Novice',
    nameTh: 'นักผจญภัยฝึกหัด',
    roleTh: 'สมดุล · เริ่มต้น',
    descriptionTh: 'ผู้เริ่มต้นแห่งโลกบอนด์ ยืดหยุ่นทุกสายและพร้อมเปลี่ยนอาชีพได้ทุกเวลา',
    accentColor: '#d5ad5b',
    spriteKey: 'hero_novice',
    portraitUrl: '/assets/ui/icons/portrait_novice.png?v=7',
    recommendedStats: ['strength', 'agility', 'vitality'],
    buildGuideTh: 'อัพ STR / AGI / DEX สมดุล แล้วเปลี่ยนสายอาชีพที่ชอบ',
    startingAttributes: { strength: 5, agility: 5, vitality: 5, intelligence: 5, dexterity: 5, luck: 5 },
    hpMultiplier: 1.0,
    mpMultiplier: 1.0,
    attackScaling: 'str',
    attackRangePx: 54,
    baseAspd: 156,
    jobBonusWeights: { strength: 0.15, agility: 0.15, vitality: 0.15, dexterity: 0.15 },
    signatureSkills: [
      { name: 'First Aid', descTh: 'ปฐมพยาบาลฟื้นฟู HP เล็กน้อย' },
      { name: 'Play Dead', descTh: 'แกล้งตายหลบมอนสเตอร์ชั่วคราว' },
    ],
  },
  swordsman: {
    id: 'swordsman',
    nameEn: 'Swordsman',
    nameTh: 'นักดาบ',
    roleTh: 'แทงค์ · กายภาพประชิด',
    descriptionTh: 'แนวหน้าเกราะเหล็กพลังชีวิตสูง ฟันดาบหนักหน่วงและยืนชนบอสได้ดีที่สุด',
    accentColor: '#e05252',
    spriteKey: 'hero_swordsman',
    portraitUrl: '/assets/ui/icons/portrait_swordsman.png?v=7',
    recommendedStats: ['strength', 'vitality', 'dexterity'],
    buildGuideTh: 'สายชนบอส: STR + VIT นำ, เสริม DEX ให้ฟันไม่พลาด',
    startingAttributes: { strength: 9, agility: 4, vitality: 8, intelligence: 2, dexterity: 5, luck: 2 },
    hpMultiplier: 1.35,
    mpMultiplier: 0.85,
    attackScaling: 'str',
    attackRangePx: 58,
    baseAspd: 158,
    jobBonusWeights: { strength: 0.35, vitality: 0.3, dexterity: 0.15 },
    signatureSkills: [
      { name: 'Bash', descTh: 'ฟันดาบพลังทำลายสูง มีโอกาสสตันศัตรู' },
      { name: 'Endure', descTh: 'เพิ่ม DEF และป้องกันการชะงักเมื่อถูกโจมตี' },
    ],
  },
  mage: {
    id: 'mage',
    nameEn: 'Mage',
    nameTh: 'นักเวทย์',
    roleTh: 'เวทย์ธาตุ · ดาเมจระยะไกล',
    descriptionTh: 'ผู้ใช้พลังเวทย์โบราณและวงเวทย์ธาตุ ร่ายคาถาโจมตีรุนแรงจากระยะปลอดภัย',
    accentColor: '#579fe0',
    spriteKey: 'hero_mage',
    portraitUrl: '/assets/ui/icons/portrait_mage.png?v=7',
    recommendedStats: ['intelligence', 'dexterity', 'vitality'],
    buildGuideTh: 'สายเวทย์แรง: INT นำเต็มที่ + DEX ลดเวลาร่าย + VIT กันตาย',
    startingAttributes: { strength: 2, agility: 4, vitality: 4, intelligence: 10, dexterity: 8, luck: 2 },
    hpMultiplier: 0.82,
    mpMultiplier: 1.48,
    attackScaling: 'int',
    attackRangePx: 118,
    baseAspd: 154,
    jobBonusWeights: { intelligence: 0.4, dexterity: 0.25, luck: 0.1 },
    signatureSkills: [
      { name: 'Fire Bolt', descTh: 'ยิงลูกไฟเวทย์ต่อเนื่องใส่เป้าหมาย' },
      { name: 'Frost Nova', descTh: 'ระเบิดคลื่นน้ำแข็งแช่แข็งศัตรูรอบตัว' },
    ],
  },
  archer: {
    id: 'archer',
    nameEn: 'Archer',
    nameTh: 'นักธนู',
    roleTh: 'ยิงไกล · แม่นยำ & คริติคอล',
    descriptionTh: 'พรานแห่งพงไพรผู้ยิงธนูแม่นยำระยะไกล โจมตีต่อเนื่องว่องไวและติดคริบ่อย',
    accentColor: '#70b879',
    spriteKey: 'hero_archer',
    portraitUrl: '/assets/ui/icons/portrait_archer.png?v=7',
    recommendedStats: ['dexterity', 'agility', 'luck'],
    buildGuideTh: 'สายยิงรัว: DEX + AGI นำ, เสริม LUK เพิ่มคริติคอล',
    startingAttributes: { strength: 3, agility: 8, vitality: 3, intelligence: 3, dexterity: 9, luck: 4 },
    hpMultiplier: 0.95,
    mpMultiplier: 1.05,
    attackScaling: 'dex',
    attackRangePx: 132,
    baseAspd: 162,
    jobBonusWeights: { dexterity: 0.35, agility: 0.25, luck: 0.15 },
    signatureSkills: [
      { name: 'Double Strafe', descTh: 'ยิงธนูสองดอกซ้อนด้วยความเร็วสูง' },
      { name: "Owl's Eye", descTh: 'เพิ่มความแม่นยำ HIT และอัตราคริติคอล' },
    ],
  },
  acolyte: {
    id: 'acolyte',
    nameEn: 'Acolyte',
    nameTh: 'นักบวช',
    roleTh: 'ฮีล · ซัพพอร์ตปาร์ตี้',
    descriptionTh: 'ผู้รับใช้แห่งแสงศักดิ์สิทธิ์ ฟื้นฟูพลังชีวิตและมอบพรเสริมพลังให้ทั้งปาร์ตี้',
    accentColor: '#f1d28a',
    spriteKey: 'hero_acolyte',
    portraitUrl: '/assets/ui/icons/portrait_acolyte.png?v=7',
    recommendedStats: ['intelligence', 'vitality', 'dexterity'],
    buildGuideTh: 'สายซัพพอร์ต: INT เพิ่มฮีลและ SP + VIT ยืนทนในปาร์ตี้',
    startingAttributes: { strength: 3, agility: 3, vitality: 7, intelligence: 9, dexterity: 5, luck: 3 },
    hpMultiplier: 1.08,
    mpMultiplier: 1.42,
    attackScaling: 'int',
    attackRangePx: 88,
    baseAspd: 155,
    jobBonusWeights: { intelligence: 0.35, vitality: 0.25, dexterity: 0.15 },
    signatureSkills: [
      { name: 'Heal', descTh: 'ฟื้นฟู HP ตนเองและเพื่อนร่วมปาร์ตี้' },
      { name: 'Blessing', descTh: 'มอบพรเพิ่ม STR, INT และ DEX ชั่วคราว' },
    ],
  },
  thief: {
    id: 'thief',
    nameEn: 'Thief',
    nameTh: 'โจร',
    roleTh: 'ตีไว · หลบพริ้ว & คริติคอล',
    descriptionTh: 'นักลอบสังหารความเร็วสูง หลบหลีกการโจมตีพริ้วไหวและฟันมีดคู่ติดคริรุนแรง',
    accentColor: '#8f83df',
    spriteKey: 'hero_thief',
    portraitUrl: '/assets/ui/icons/portrait_thief.png?v=7',
    recommendedStats: ['agility', 'strength', 'luck'],
    buildGuideTh: 'สายพริ้วคริแรง: AGI นำเพื่อ FLEE/ASPD + STR/LUK',
    startingAttributes: { strength: 6, agility: 10, vitality: 3, intelligence: 2, dexterity: 4, luck: 5 },
    hpMultiplier: 1.02,
    mpMultiplier: 0.9,
    attackScaling: 'str',
    attackRangePx: 52,
    baseAspd: 165,
    jobBonusWeights: { agility: 0.38, strength: 0.2, luck: 0.22 },
    signatureSkills: [
      { name: 'Double Attack', descTh: 'โอกาสฟันมีดคู่ซ้ำสองครั้งอัตโนมัติ' },
      { name: 'Envenom', descTh: 'เคลือบพิษโจมตีศัตรูอย่างรวดเร็ว' },
    ],
  },
};

export const JOB_CLASS_LIST: JobClassDefinition[] = [
  JOB_CLASSES.swordsman,
  JOB_CLASSES.mage,
  JOB_CLASSES.archer,
  JOB_CLASSES.acolyte,
  JOB_CLASSES.thief,
  JOB_CLASSES.novice,
];

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { code: string; nameTh: string; effectTh: string }
> = {
  strength: { code: 'STR', nameTh: 'พละกำลัง', effectTh: 'เพิ่ม ATK กายภาพประชิด' },
  agility: { code: 'AGI', nameTh: 'ความคล่องตัว', effectTh: 'เพิ่ม ASPD, FLEE และความเร็วเดิน' },
  vitality: { code: 'VIT', nameTh: 'ความอึด', effectTh: 'เพิ่ม Max HP, DEF และฟื้น HP ตอนนั่ง' },
  intelligence: { code: 'INT', nameTh: 'สติปัญญา', effectTh: 'เพิ่ม MATK, Max MP และฟื้น MP' },
  dexterity: { code: 'DEX', nameTh: 'ความแม่นยำ', effectTh: 'เพิ่ม HIT, ATK ธนู และความไวร่าย' },
  luck: { code: 'LUK', nameTh: 'โชค', effectTh: 'เพิ่ม CRIT และโอกาสหลบสมบูรณ์แบบ' },
};
