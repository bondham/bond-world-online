import assert from 'node:assert/strict';
import test from 'node:test';
import WebSocket from 'ws';
import { createBondWorldWebServer } from './server.mjs';

function connectClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const inbox = [];
    const waiters = [];

    ws.on('message', (buf) => {
      const msg = JSON.parse(String(buf));
      inbox.push(msg);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].pred(msg)) {
          waiters[i].resolve(msg);
          waiters.splice(i, 1);
        }
      }
    });

    ws.once('open', () => {
      resolve({
        ws,
        send: (type, payload = {}) => ws.send(JSON.stringify({ type, payload })),
        waitFor: (pred, timeoutMs = 3000) => {
          const existing = inbox.find(pred);
          if (existing) return Promise.resolve(existing);
          return new Promise((res, rej) => {
            const t = setTimeout(() => rej(new Error('Timeout waiting for WS message')), timeoutMs);
            waiters.push({
              pred,
              resolve: (m) => {
                clearTimeout(t);
                res(m);
              },
            });
          });
        },
        close: () => ws.close(),
      });
    });

    ws.once('error', reject);
  });
}

test('Phase 3 & 5 E2E: Real-time WS movement, Party + Shared EXP, Guild, and PVP Duel', async () => {
  const { server } = createBondWorldWebServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/ws`;

  const c1 = await connectClient(wsUrl);
  const w1 = await c1.waitFor((m) => m.type === 'welcome');
  const c2 = await connectClient(wsUrl);
  const w2 = await c2.waitFor((m) => m.type === 'welcome');

  assert.ok(w1.payload.selfId);
  assert.ok(w2.payload.selfId);
  assert.notEqual(w1.payload.selfId, w2.payload.selfId);

  // 1. Movement sync
  c1.send('hello', { name: 'HeroA', level: 10, x: 700, y: 400, zoneId: 'green_forest', facing: 'right' });
  const moved = await c2.waitFor((m) => m.type === 'player:moved' && m.payload.name === 'HeroA');
  assert.equal(moved.payload.x, 700);

  // 2. Party Create + Join + Shared EXP Bonus
  c1.send('party:create');
  const partyCreated = await c1.waitFor(
    (m) => m.type === 'social:update' && m.payload.parties.length === 1
  );
  const partyCode = partyCreated.payload.parties[0].code;
  c2.send('party:join', { code: partyCode });
  await c1.waitFor(
    (m) => m.type === 'social:update' && m.payload.parties[0]?.memberIds.length === 2
  );

  c1.send('party:share_exp', { exp: 100, monsterName: 'Timber Wolf' });
  const bonus = await c2.waitFor((m) => m.type === 'party:exp_bonus');
  assert.equal(bonus.payload.exp, 25);

  // 3. Guild Create + Join + Guild Chat
  c1.send('guild:create', { name: 'Bond Knights', tag: 'BOND' });
  const guildUpdate = await c2.waitFor(
    (m) => m.type === 'social:update' && m.payload.guilds.some((g) => g.tag === 'BOND')
  );
  const guildId = guildUpdate.payload.guilds[0].id;
  c2.send('guild:join', { guildId });
  await c1.waitFor(
    (m) => m.type === 'social:update' && m.payload.guilds[0]?.memberIds.length === 2
  );
  c1.send('chat', { channel: 'guild', text: 'For Bond World!' });
  const gChat = await c2.waitFor((m) => m.type === 'chat' && m.payload.text === 'For Bond World!');
  assert.ok(gChat.payload.sender.includes('[BOND]'));

  // 4. PVP Duel outside Safe Zone (after leaving party)
  c2.send('party:leave');
  c2.send('hello', { name: 'HeroB', level: 10, hp: 100, maxHp: 100, x: 720, y: 400, zoneId: 'green_forest' });
  c1.send('pvp:toggle', { enabled: true });
  c2.send('pvp:toggle', { enabled: true });
  await c1.waitFor(
    (m) =>
      m.type === 'social:update' &&
      m.payload.players.filter((p) => p.pvpEnabled).length === 2
  );

  c1.send('pvp:attack', { targetId: w2.payload.selfId });
  const pvpHit = await c2.waitFor((m) => m.type === 'pvp:hit');
  assert.ok(pvpHit.payload.damage > 0);
  assert.equal(pvpHit.payload.targetId, w2.payload.selfId);

  c1.close();
  c2.close();
  await new Promise((r) => server.close(r));
});
