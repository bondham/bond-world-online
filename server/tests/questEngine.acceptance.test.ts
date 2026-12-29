import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_STORY_QUESTS,
  EXPLORATION_DISCOVERY_POINTS,
  HIDDEN_QUESTS,
  MAIN_QUEST_CHAINS,
  MAIN_STORY_QUESTS,
  SIDE_QUEST_CHAINS,
  SIDE_QUESTS,
  STORY_BOSSES,
  STORY_NPCS,
  STORY_REGIONS,
} from '@bond-world/shared';
import { createBondWorldQuestEngine } from '../src/index.ts';
import { WorldQuestRoom } from '../src/multiplayer/WorldQuestRoom.ts';

function setupHero(engine: ReturnType<typeof createBondWorldQuestEngine>, id = 'char_1', accountId = 'acc_1') {
  engine.registerCharacter({
    id,
    accountId,
    name: `Hero_${id}`,
    level: 1,
    exp: 0,
    gold: 50,
    regionId: 'greenfield_village',
    discoveredRegions: ['greenfield_village'],
    discoveredLocations: [],
    inventory: {},
    reputation: {},
    online: true,
  });
}

test('CONTENT AUDIT: Story Bible meets all V1.0 content volume requirements', () => {
  assert.equal(STORY_REGIONS.length, 6);
  assert.equal(MAIN_QUEST_CHAINS.length, 6);
  assert.equal(MAIN_STORY_QUESTS.length, 37);
  assert.equal(SIDE_QUEST_CHAINS.length, 3);
  assert.equal(SIDE_QUESTS.length, 15);
  assert.equal(HIDDEN_QUESTS.length, 10);
  assert.equal(STORY_BOSSES.length, 6);
  assert.equal(EXPLORATION_DISCOVERY_POINTS.length, 10);
  assert.equal(STORY_NPCS.length, 10);
  assert.equal(ALL_STORY_QUESTS.length, 62);
});

test('TEST 1: A new player enters Greenfield and discovers the first main quest', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_new');

  const res = engine.dispatchGameEvent({
    kind: 'AREA_ENTERED',
    characterId: 'char_new',
    regionId: 'greenfield_village',
    serverIssued: true,
  });

  assert.equal(res.accepted, true);
  assert.ok(res.discoveredQuests.some((q) => q.code === 'MAIN_01_01'));
  assert.equal(engine.store.hasDiscoveredQuest('char_new', 'MAIN_01_01'), true);
});

test('TEST 2: The player defeats five wolves and objective progress updates correctly', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_wolf');

  // Complete MAIN_01_01 first
  engine.manager.acceptQuest('char_wolf', 'MAIN_01_01', engine.store, engine.worldState);
  engine.dispatchGameEvent({
    kind: 'NPC_TALKED',
    characterId: 'char_wolf',
    npcId: 'npc_elias',
    regionId: 'greenfield_village',
    serverIssued: true,
  });
  assert.equal(engine.manager.claimReward('char_wolf', 'MAIN_01_01', engine.store).ok, true);

  // Accept MAIN_01_02 (Defeat 5 Timber Wolves)
  const acc = engine.manager.acceptQuest('char_wolf', 'MAIN_01_02', engine.store, engine.worldState);
  assert.equal(acc.ok, true);

  for (let i = 1; i <= 5; i++) {
    engine.dispatchGameEvent({
      kind: 'MONSTER_KILLED',
      characterId: 'char_wolf',
      monsterId: 'wolf',
      regionId: 'greenfield_village',
      serverIssued: true,
    });
    const pq = engine.store.getPlayerQuest('char_wolf', 'MAIN_01_02')!;
    assert.equal(pq.objectives.obj_kill_wolves.currentCount, i);
  }

  const finalPq = engine.store.getPlayerQuest('char_wolf', 'MAIN_01_02')!;
  assert.equal(finalPq.status, 'READY_TO_TURN_IN');
});

test('TEST 3: The player disconnects and reconnects; quest progress remains intact', () => {
  const engine = createBondWorldQuestEngine();
  const room = new WorldQuestRoom('room_1', engine);
  const messages: Array<{ type: string; payload: unknown }> = [];

  room.onJoin({
    sessionId: 'sess_a',
    accountId: 'acc_a',
    characterId: 'char_recon',
    send: (type, payload) => messages.push({ type, payload }),
  });

  // Accept & complete MAIN_01_01, accept MAIN_01_02 and kill 3/5 wolves
  room.onClientMessage('sess_a', 'quest:accept', { questCode: 'MAIN_01_01' });
  engine.dispatchGameEvent({
    kind: 'NPC_TALKED',
    characterId: 'char_recon',
    npcId: 'npc_elias',
    regionId: 'greenfield_village',
    serverIssued: true,
  });
  room.onClientMessage('sess_a', 'quest:claim', { questCode: 'MAIN_01_01' });
  room.onClientMessage('sess_a', 'quest:accept', { questCode: 'MAIN_01_02' });

  for (let i = 0; i < 3; i++) {
    engine.dispatchGameEvent({
      kind: 'MONSTER_KILLED',
      characterId: 'char_recon',
      monsterId: 'wolf',
      regionId: 'greenfield_village',
      serverIssued: true,
    });
  }

  // Disconnect
  room.onLeave('sess_a');
  assert.equal(engine.store.getCharacter('char_recon')?.online, false);

  // Reconnect on new session
  messages.length = 0;
  room.onJoin({
    sessionId: 'sess_b',
    accountId: 'acc_a',
    characterId: 'char_recon',
    send: (type, payload) => messages.push({ type, payload }),
  });

  const syncMsg = messages.find((m) => m.type === 'quest:sync');
  assert.ok(syncMsg);
  const pq = engine.store.getPlayerQuest('char_recon', 'MAIN_01_02')!;
  assert.equal(pq.objectives.obj_kill_wolves.currentCount, 3);
  assert.equal(pq.status, 'ACTIVE');
});

test('TEST 4: The player discovers hidden Moon Shrine quest only when meeting all environmental conditions', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_moon');

  // Hidden quest must NOT be visible before discovery
  assert.equal(
    engine.discovery.getVisibleQuestCodes('char_moon', 'whispering_forest', engine.store).includes('HIDDEN_02_MOON_SHRINE'),
    false
  );

  // Attempt during DAY without Moon Fragment -> must NOT discover
  engine.worldState.setTimeOfDay(12); // DAY
  engine.travelCharacterToRegion('char_moon', 'whispering_forest', 'loc_moon_shrine');
  const dayTry = engine.dispatchGameEvent({
    kind: 'OBJECT_INTERACTED',
    characterId: 'char_moon',
    objectId: 'disc_moon_shrine_altar',
    regionId: 'whispering_forest',
    serverIssued: true,
  });
  assert.equal(dayTry.discoveredQuests.length, 0);

  // Switch to NIGHT + grant Moon Fragment -> MUST discover HIDDEN_02_MOON_SHRINE
  engine.worldState.setTimeOfDay(22); // NIGHT
  engine.dispatchGameEvent({
    kind: 'ITEM_COLLECTED',
    characterId: 'char_moon',
    itemId: 'moon_fragment',
    quantity: 1,
    serverIssued: true,
  });
  const nightTry = engine.dispatchGameEvent({
    kind: 'OBJECT_INTERACTED',
    characterId: 'char_moon',
    objectId: 'disc_moon_shrine_altar',
    regionId: 'whispering_forest',
    serverIssued: true,
  });
  assert.ok(nightTry.discoveredQuests.some((q) => q.code === 'HIDDEN_02_MOON_SHRINE'));
  assert.equal(engine.manager.acceptQuest('char_moon', 'HIDDEN_02_MOON_SHRINE', engine.store, engine.worldState).ok, true);
});

test('TEST 5: The player cannot claim the same reward twice', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_dup');

  engine.manager.acceptQuest('char_dup', 'MAIN_01_01', engine.store, engine.worldState);
  engine.dispatchGameEvent({
    kind: 'NPC_TALKED',
    characterId: 'char_dup',
    npcId: 'npc_elias',
    regionId: 'greenfield_village',
    serverIssued: true,
  });

  const first = engine.manager.claimReward('char_dup', 'MAIN_01_01', engine.store);
  assert.equal(first.ok, true);
  const goldAfterFirst = engine.store.getCharacter('char_dup')!.gold;

  const second = engine.manager.claimReward('char_dup', 'MAIN_01_01', engine.store);
  assert.equal(second.ok, false);
  assert.equal(second.code, 'DUPLICATE_CLAIM');
  assert.equal(engine.store.getCharacter('char_dup')!.gold, goldAfterFirst);
});

test('TEST 6 & TEST 7: Party shared objective completion & ineligible player cannot claim reward', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'p1');
  setupHero(engine, 'p2');
  setupHero(engine, 'p3_outsider');

  engine.party.createParty('party_alpha', 'p1');
  engine.party.joinParty('party_alpha', 'p2', engine.store);

  const def = engine.getQuestDefinition('SIDE_11_PARTY_BOAR_HUNT')!;
  const accepted = engine.party.acceptPartyQuest('party_alpha', 'p1', def, engine.store);
  assert.equal(accepted.ok, true);

  // p1 kills 2 boars, p2 kills 2 boars -> shared 4/4 complete!
  for (let i = 0; i < 2; i++) {
    engine.dispatchGameEvent({ kind: 'MONSTER_KILLED', characterId: 'p1', monsterId: 'wild_boar', regionId: 'whispering_forest', serverIssued: true });
    engine.dispatchGameEvent({ kind: 'MONSTER_KILLED', characterId: 'p2', monsterId: 'wild_boar', regionId: 'whispering_forest', serverIssued: true });
  }

  const pq = engine.store.getPartyQuest('party_alpha', 'SIDE_11_PARTY_BOAR_HUNT')!;
  assert.equal(pq.status, 'READY_TO_TURN_IN');

  // Both contributors can claim reward
  assert.equal(engine.party.claimPartyQuestReward('party_alpha', 'p1', def, engine.rewards, engine.store).ok, true);
  assert.equal(engine.party.claimPartyQuestReward('party_alpha', 'p2', def, engine.rewards, engine.store).ok, true);

  // TEST 7: Non-member / ineligible player CANNOT claim party quest reward
  const outsiderClaim = engine.party.claimPartyQuestReward('party_alpha', 'p3_outsider', def, engine.rewards, engine.store);
  assert.equal(outsiderClaim.ok, false);
  assert.equal(outsiderClaim.code, 'NOT_A_PARTY_MEMBER');

  // Also test late joiner with 0 contribution
  setupHero(engine, 'p4_leecher');
  engine.party.createParty('party_beta', 'p1');
  engine.party.acceptPartyQuest('party_beta', 'p1', def, engine.store);
  engine.party.joinParty('party_beta', 'p4_leecher', engine.store);
  for (let i = 0; i < 4; i++) {
    engine.dispatchGameEvent({ kind: 'MONSTER_KILLED', characterId: 'p1', monsterId: 'wild_boar', regionId: 'whispering_forest', serverIssued: true });
  }
  const leechClaim = engine.party.claimPartyQuestReward('party_beta', 'p4_leecher', def, engine.rewards, engine.store);
  assert.equal(leechClaim.ok, false);
  assert.equal(leechClaim.code, 'INELIGIBLE_FOR_REWARD');
});

test('TEST 8: Boss defeat updates the correct quest state and tracks phases', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_boss');

  // Mark MAIN_01_05 completed so MAIN_01_06 can be accepted
  engine.store.savePlayerQuest({
    characterId: 'char_boss',
    questCode: 'MAIN_01_05',
    status: 'COMPLETED',
    acceptedAt: Date.now(),
    completedAt: Date.now(),
    objectives: {},
  });
  assert.equal(engine.manager.acceptQuest('char_boss', 'MAIN_01_06', engine.store, engine.worldState).ok, true);

  // Simulate multi-phase server boss combat
  engine.worldState.startBossEncounter('boss_corrupted_stone_guardian');
  const p1Hit = engine.worldState.applyServerBossDamage('boss_corrupted_stone_guardian', 'char_boss', 1000);
  assert.equal(p1Hit.phaseChanged, true);
  assert.equal(p1Hit.encounter.currentPhase, 2);

  const killHit = engine.worldState.applyServerBossDamage('boss_corrupted_stone_guardian', 'char_boss', 900);
  assert.equal(killHit.defeated, true);

  engine.dispatchGameEvent({
    kind: 'BOSS_DEFEATED',
    bossId: 'boss_corrupted_stone_guardian',
    regionId: 'greenfield_village',
    contributors: [{ characterId: 'char_boss', damageDealt: 1900 }],
    serverIssued: true,
  });

  const pq = engine.store.getPlayerQuest('char_boss', 'MAIN_01_06')!;
  assert.equal(pq.objectives.obj_defeat_stone_guardian.isCompleted, true);
});

test('TEST 9: Branching decision is saved, locks out exclusive branch, and changes NPC dialogue', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_branch');
  engine.store.savePlayerQuest({
    characterId: 'char_branch',
    questCode: 'MAIN_01_05',
    status: 'COMPLETED',
    acceptedAt: Date.now(),
    completedAt: Date.now(),
    objectives: {},
  });
  engine.manager.acceptQuest('char_branch', 'MAIN_01_06', engine.store, engine.worldState);
  engine.dispatchGameEvent({
    kind: 'BOSS_DEFEATED',
    bossId: 'boss_corrupted_stone_guardian',
    regionId: 'greenfield_village',
    contributors: [{ characterId: 'char_branch', damageDealt: 1800 }],
    serverIssued: true,
  });

  // Choose PURIFY_CORE
  const choice = engine.chains.recordBranchChoice('char_branch', 'MAIN_01_06', 'PURIFY_CORE', engine.store);
  assert.equal(choice.ok, true);
  assert.equal(engine.store.getStoryFlags('char_branch').ch1_guardian_purified, true);

  // Attempting to switch to SHATTER_CORE must fail
  const switchAttempt = engine.chains.recordBranchChoice('char_branch', 'MAIN_01_06', 'SHATTER_CORE', engine.store);
  assert.equal(switchAttempt.ok, false);

  // Attempting to claim SHATTER_CORE reward must fail
  const wrongReward = engine.manager.claimReward('char_branch', 'MAIN_01_06', engine.store, 'SHATTER_CORE');
  assert.equal(wrongReward.ok, false);
  assert.equal(wrongReward.code, 'BRANCH_MISMATCH');

  // Elias dialogue dynamically reflects the saved branching choice
  const dlg = engine.chains.resolveNpcDialogue('char_branch', 'npc_elias', engine.store)!;
  assert.equal(dlg.node?.id, 'elias_after_spared_guardian');
});

test('TEST 10: Player cannot complete a quest by sending forged client events', () => {
  const engine = createBondWorldQuestEngine();
  const room = new WorldQuestRoom('room_sec', engine);
  room.onJoin({ sessionId: 's_sec', accountId: 'a_sec', characterId: 'char_hacker', send: () => {} });
  room.onClientMessage('s_sec', 'quest:accept', { questCode: 'MAIN_01_01' });

  // Forged direct event lacking serverIssued: true
  const forgedEvent = engine.dispatchGameEvent({
    kind: 'NPC_TALKED',
    characterId: 'char_hacker',
    npcId: 'npc_elias',
    regionId: 'greenfield_village',
    serverIssued: false,
  });
  assert.equal(forgedEvent.accepted, false);

  // Forged room message trying to force completion
  const forgedMsg = room.onClientMessage('s_sec', 'quest:force_complete', { questCode: 'MAIN_01_01' });
  assert.equal(forgedMsg.ok, false);
  assert.equal(forgedMsg.code, 'FORBIDDEN_CLIENT_MUTATION');

  // Audit log recorded forgery attempts
  const logs = engine.store.getAuditLogs('char_hacker').filter((l) => l.eventType === 'REJECTED_FORGERY');
  assert.ok(logs.length >= 2);
});

test('TEST 11: Player cannot bypass prerequisites to accept or claim an exclusive reward', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_skip');

  // Attempt to accept MAIN_01_06 directly without completing MAIN_01_05
  const skipAccept = engine.manager.acceptQuest('char_skip', 'MAIN_01_06', engine.store, engine.worldState);
  assert.equal(skipAccept.ok, false);
  assert.equal(skipAccept.code, 'PREREQ_NOT_MET');

  // Attempt to claim reward for MAIN_06_07 without prerequisites
  const skipClaim = engine.manager.claimReward('char_skip', 'MAIN_06_07', engine.store);
  assert.equal(skipClaim.ok, false);
});

test('TEST 12: Player can travel between connected regions without losing quest state', () => {
  const engine = createBondWorldQuestEngine();
  setupHero(engine, 'char_travel');

  engine.manager.acceptQuest('char_travel', 'MAIN_01_01', engine.store, engine.worldState);
  engine.travelCharacterToRegion('char_travel', 'whispering_forest');
  engine.travelCharacterToRegion('char_travel', 'frostpeak_mountain');
  engine.travelCharacterToRegion('char_travel', 'sunken_desert');

  const char = engine.store.getCharacter('char_travel')!;
  assert.equal(char.regionId, 'sunken_desert');
  assert.ok(char.discoveredRegions.includes('whispering_forest'));
  assert.ok(char.discoveredRegions.includes('frostpeak_mountain'));
  assert.equal(engine.store.getPlayerQuest('char_travel', 'MAIN_01_01')?.status, 'ACTIVE');
});
