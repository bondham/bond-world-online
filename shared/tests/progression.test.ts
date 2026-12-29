import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLACKSMITH_RECIPES,
  calculateDamage,
  computeDerivedStats,
  getExpRequiredForLevel,
  getZoneAtTile,
  ITEMS_BY_ID,
  MAX_LEVEL,
  MERCHANT_SHOP_ITEMS,
  MONSTER_TEMPLATES,
  QUEST_CATALOG,
} from '../index.ts';

test('EXP curve is strictly increasing from level 1 to MAX_LEVEL', () => {
  let prev = 0;
  for (let lv = 1; lv <= MAX_LEVEL; lv++) {
    const req = getExpRequiredForLevel(lv);
    assert.ok(req > prev, `Expected level ${lv} EXP (${req}) > previous (${prev})`);
    prev = req;
  }
});

test('computeDerivedStats applies equipment bonuses accurately', () => {
  const base = computeDerivedStats(1, { strength: 10, agility: 10, intelligence: 10 }, {});
  const armed = computeDerivedStats(
    1,
    { strength: 10, agility: 10, intelligence: 10 },
    {
      weapon: { uid: 'w1', itemId: 'iron_shortsword', quantity: 1 },
      armor: { uid: 'a1', itemId: 'leather_jerkin', quantity: 1 },
    }
  );
  assert.equal(armed.attack, base.attack + 12);
  assert.equal(armed.defense, base.defense + 8);
  assert.equal(armed.maxHp, base.maxHp + 40);
});

test('calculateDamage respects defense and critical multiplier', () => {
  const normal = calculateDamage(20, 4, 0, () => 0.5);
  const crit = calculateDamage(20, 4, 1, () => 0.5);
  assert.equal(normal.isCritical, false);
  assert.equal(crit.isCritical, true);
  assert.ok(crit.damage > normal.damage);
});

test('getZoneAtTile maps all 6 open-world regions accurately', () => {
  assert.equal(getZoneAtTile(16, 15).id, 'starting_town');
  assert.equal(getZoneAtTile(16, 15).safeZone, true);
  assert.equal(getZoneAtTile(40, 14).id, 'green_forest');
  assert.equal(getZoneAtTile(16, 34).id, 'south_meadow');
  assert.equal(getZoneAtTile(80, 15).id, 'abandoned_city');
  assert.equal(getZoneAtTile(18, 70).id, 'dark_cave');
  assert.equal(getZoneAtTile(60, 60).id, 'desert_wasteland');
  assert.equal(getZoneAtTile(103, 61).id, 'mysterious_island');
});

test('all 8 monster types including bosses have valid item drops', () => {
  const expected = ['slime', 'wild_boar', 'wolf', 'goblin', 'skeleton', 'orc', 'dark_knight', 'dragon'];
  for (const id of expected) {
    const mob = MONSTER_TEMPLATES[id];
    assert.ok(mob, `Missing monster template: ${id}`);
    for (const drop of mob.drops) {
      assert.ok(ITEMS_BY_ID[drop.itemId], `Invalid drop itemId ${drop.itemId} on ${id}`);
    }
  }
  assert.equal(MONSTER_TEMPLATES.dark_knight.isMiniBoss, true);
  assert.equal(MONSTER_TEMPLATES.dragon.isBoss, true);
});

test('quests, merchant shop, and blacksmith recipes reference valid items', () => {
  assert.ok(QUEST_CATALOG.length >= 6);
  for (const q of QUEST_CATALOG) {
    if (q.rewardItemId) {
      assert.ok(ITEMS_BY_ID[q.rewardItemId], `Invalid quest reward item ${q.rewardItemId}`);
    }
  }
  for (const itemId of MERCHANT_SHOP_ITEMS) {
    assert.ok(ITEMS_BY_ID[itemId], `Invalid shop item ${itemId}`);
  }
  for (const recipe of BLACKSMITH_RECIPES) {
    assert.ok(ITEMS_BY_ID[recipe.resultItemId], `Invalid recipe output ${recipe.resultItemId}`);
    for (const mat of recipe.materials) {
      assert.ok(ITEMS_BY_ID[mat.itemId], `Invalid recipe material ${mat.itemId}`);
    }
  }
});
