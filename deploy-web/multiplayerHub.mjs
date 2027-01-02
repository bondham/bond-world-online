import { WebSocketServer } from 'ws';

/**
 * BOND WORLD ONLINE — Real-Time Multiplayer Hub (Phase 3 + Phase 5)
 * Handles live player sync, Global/Party/Guild chat, Party (2-5 + shared EXP),
 * Guilds with [TAG], and server-validated PVP Duels + Leaderboard.
 */
export function attachMultiplayerHub(httpServer) {
  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map(); // playerId -> { ws, player }
  const parties = new Map(); // partyId -> { id, code, leaderId, memberIds: Set, createdAt }
  const guilds = new Map();  // guildId -> { id, name, tag, leaderId, memberIds: Set, createdAt }
  let seq = 1;

  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  function sendJson(ws, type, payload) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({ type, payload }));
    }
  }

  function broadcast(type, payload, excludeId = null) {
    const raw = JSON.stringify({ type, payload });
    for (const [id, entry] of clients.entries()) {
      if (id !== excludeId && entry.ws.readyState === 1) {
        entry.ws.send(raw);
      }
    }
  }

  function serializeSocial() {
    const players = Array.from(clients.values()).map((c) => c.player);
    const partyList = Array.from(parties.values()).map((p) => ({
      id: p.id,
      code: p.code,
      leaderId: p.leaderId,
      memberIds: Array.from(p.memberIds),
      createdAt: p.createdAt,
    }));
    const guildList = Array.from(guilds.values()).map((g) => ({
      id: g.id,
      name: g.name,
      tag: g.tag,
      leaderId: g.leaderId,
      memberIds: Array.from(g.memberIds),
      createdAt: g.createdAt,
    }));
    const pvpLeaderboard = players
      .filter((p) => p.pvpKills > 0 || p.pvpDeaths > 0)
      .sort((a, b) => b.pvpKills - a.pvpKills || a.pvpDeaths - b.pvpDeaths)
      .slice(0, 10)
      .map((p) => ({
        playerId: p.id,
        name: p.name,
        guildTag: p.guildTag,
        kills: p.pvpKills,
        deaths: p.pvpDeaths,
      }));

    return {
      onlineCount: players.length,
      players,
      parties: partyList,
      guilds: guildList,
      pvpLeaderboard,
    };
  }

  function broadcastSocial() {
    broadcast('social:update', serializeSocial());
  }

  function removeFromParty(playerId) {
    const entry = clients.get(playerId);
    const pid = entry?.player.partyId;
    if (!pid) return;
    const party = parties.get(pid);
    if (entry) entry.player.partyId = null;
    if (!party) return;
    party.memberIds.delete(playerId);
    if (party.memberIds.size === 0) {
      parties.delete(pid);
    } else if (party.leaderId === playerId) {
      party.leaderId = Array.from(party.memberIds)[0];
    }
  }

  function removeFromGuild(playerId) {
    const entry = clients.get(playerId);
    const gid = entry?.player.guildId;
    if (!gid) return;
    const guild = guilds.get(gid);
    if (entry) {
      entry.player.guildId = null;
      entry.player.guildTag = null;
    }
    if (!guild) return;
    guild.memberIds.delete(playerId);
    if (guild.memberIds.size === 0) {
      guilds.delete(gid);
    } else if (guild.leaderId === playerId) {
      guild.leaderId = Array.from(guild.memberIds)[0];
    }
  }

  wss.on('connection', (ws) => {
    const playerId = `p_${Date.now().toString(36)}_${seq++}`;
    const player = {
      id: playerId,
      name: `Adventurer_${seq}`,
      jobClass: 'swordsman',
      level: 1,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      zoneId: 'starting_town',
      x: 512,
      y: 480,
      facing: 'down',
      sitting: false,
      pvpEnabled: false,
      partyId: null,
      guildId: null,
      guildTag: null,
      pvpKills: 0,
      pvpDeaths: 0,
    };

    clients.set(playerId, { ws, player });

    // Send initial welcome + full world snapshot
    sendJson(ws, 'welcome', {
      selfId: playerId,
      ...serializeSocial(),
    });
    broadcast('player:join', player, playerId);
    broadcastSocial();

    ws.on('message', (rawBuf) => {
      let msg;
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }
      const { type, payload = {} } = msg;
      const entry = clients.get(playerId);
      if (!entry) return;

      switch (type) {
        case 'hello':
        case 'sync': {
          const prevName = player.name;
          if (typeof payload.name === 'string' && payload.name.trim()) {
            player.name = payload.name.trim().slice(0, 18);
          }
          if (
            typeof payload.jobClass === 'string' &&
            ['novice', 'swordsman', 'mage', 'archer', 'acolyte', 'thief'].includes(payload.jobClass)
          ) {
            player.jobClass = payload.jobClass;
          }
          if (typeof payload.level === 'number') player.level = Math.max(1, Math.min(100, Math.floor(payload.level)));
          if (typeof payload.hp === 'number') player.hp = Math.max(0, Math.floor(payload.hp));
          if (typeof payload.maxHp === 'number') player.maxHp = Math.max(1, Math.floor(payload.maxHp));
          if (typeof payload.mp === 'number') player.mp = Math.max(0, Math.floor(payload.mp));
          if (typeof payload.maxMp === 'number') player.maxMp = Math.max(1, Math.floor(payload.maxMp));
          if (typeof payload.zoneId === 'string') player.zoneId = payload.zoneId;
          if (typeof payload.x === 'number') player.x = Math.round(payload.x);
          if (typeof payload.y === 'number') player.y = Math.round(payload.y);
          if (typeof payload.facing === 'string') player.facing = payload.facing;
          if (typeof payload.sitting === 'boolean') player.sitting = payload.sitting;

          broadcast('player:moved', player, playerId);
          if (type === 'hello' || prevName !== player.name) {
            broadcastSocial();
          }
          break;
        }

        case 'attack': {
          broadcast(
            'player:attack',
            {
              playerId,
              x: typeof payload.x === 'number' ? payload.x : player.x,
              y: typeof payload.y === 'number' ? payload.y : player.y,
              facing: typeof payload.facing === 'string' ? payload.facing : player.facing,
            },
            playerId
          );
          break;
        }

        case 'emote': {
          if (typeof payload.emote === 'string') {
            broadcast('player:emote', { playerId, emote: payload.emote }, playerId);
          }
          break;
        }

        case 'chat': {
          const text = String(payload.text || '').trim().slice(0, 160);
          if (!text) break;
          const channel = payload.channel || 'global';
          const senderLabel = player.guildTag ? `[${player.guildTag}] ${player.name}` : player.name;

          if (channel === 'party') {
            if (!player.partyId) {
              sendJson(ws, 'system:notice', { text: 'คุณยังไม่ได้อยู่ในปาร์ตี้' });
              break;
            }
            const party = parties.get(player.partyId);
            if (party) {
              for (const mid of party.memberIds) {
                const m = clients.get(mid);
                if (m) sendJson(m.ws, 'chat', { channel: 'quest', sender: `[ปาร์ตี้] ${senderLabel}`, text });
              }
            }
          } else if (channel === 'guild') {
            if (!player.guildId) {
              sendJson(ws, 'system:notice', { text: 'คุณยังไม่ได้อยู่ในกิลด์' });
              break;
            }
            const guild = guilds.get(player.guildId);
            if (guild) {
              for (const mid of guild.memberIds) {
                const m = clients.get(mid);
                if (m) sendJson(m.ws, 'chat', { channel: 'loot', sender: `[กิลด์] ${senderLabel}`, text });
              }
            }
          } else {
            broadcast('chat', { channel: 'global', sender: senderLabel, text }, playerId);
          }
          break;
        }

        // ===== PHASE 5: PARTY SYSTEM =====
        case 'party:create': {
          removeFromParty(playerId);
          const pid = `party_${seq++}`;
          const code = `P-${String(1000 + (seq * 73) % 9000)}`;
          parties.set(pid, {
            id: pid,
            code,
            leaderId: playerId,
            memberIds: new Set([playerId]),
            createdAt: Date.now(),
          });
          player.partyId = pid;
          sendJson(ws, 'system:notice', { text: `สร้างปาร์ตี้สำเร็จ! รหัสปาร์ตี้: ${code}` });
          broadcastSocial();
          break;
        }

        case 'party:join': {
          const targetKey = String(payload.partyId || payload.code || '').trim();
          let found = parties.get(targetKey);
          if (!found) {
            for (const p of parties.values()) {
              if (p.code.toUpperCase() === targetKey.toUpperCase()) {
                found = p;
                break;
              }
            }
          }
          if (!found) {
            sendJson(ws, 'system:notice', { text: 'ไม่พบปาร์ตี้ที่ต้องการเข้าร่วม' });
            break;
          }
          if (found.memberIds.size >= 5) {
            sendJson(ws, 'system:notice', { text: 'ปาร์ตี้นี้เต็มแล้ว (สูงสุด 5 คน)' });
            break;
          }
          removeFromParty(playerId);
          found.memberIds.add(playerId);
          player.partyId = found.id;
          for (const mid of found.memberIds) {
            const m = clients.get(mid);
            if (m) sendJson(m.ws, 'system:notice', { text: `${player.name} เข้าร่วมปาร์ตี้ (${found.code}) แล้ว!` });
          }
          broadcastSocial();
          break;
        }

        case 'party:leave': {
          removeFromParty(playerId);
          sendJson(ws, 'system:notice', { text: 'ออกจากปาร์ตี้แล้ว' });
          broadcastSocial();
          break;
        }

        case 'party:share_exp': {
          if (!player.partyId) break;
          const party = parties.get(player.partyId);
          if (!party || party.memberIds.size < 2) break;
          const baseExp = Math.max(1, Math.min(5000, Math.floor(Number(payload.exp || 0))));
          const bonusExp = Math.max(5, Math.round(baseExp * 0.25));
          for (const mid of party.memberIds) {
            if (mid === playerId) continue;
            const m = clients.get(mid);
            if (m) {
              sendJson(m.ws, 'party:exp_bonus', {
                fromName: player.name,
                exp: bonusExp,
                monsterName: String(payload.monsterName || 'มอนสเตอร์'),
              });
            }
          }
          break;
        }

        // ===== PHASE 5: GUILD SYSTEM =====
        case 'guild:create': {
          const gName = String(payload.name || '').trim().slice(0, 24);
          const gTag = String(payload.tag || '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 5);
          if (gName.length < 2 || gTag.length < 2) {
            sendJson(ws, 'system:notice', { text: 'ชื่อกิลด์และตัวย่อ [TAG] ต้องมีอย่างน้อย 2 ตัวอักษร' });
            break;
          }
          removeFromGuild(playerId);
          const gid = `guild_${seq++}`;
          guilds.set(gid, {
            id: gid,
            name: gName,
            tag: gTag,
            leaderId: playerId,
            memberIds: new Set([playerId]),
            createdAt: Date.now(),
          });
          player.guildId = gid;
          player.guildTag = gTag;
          broadcast('chat', {
            channel: 'system',
            sender: 'กิลด์',
            text: `ผู้กล้า ${player.name} ก่อตั้งกิลด์ [${gTag}] ${gName} แล้ว!`,
          });
          broadcastSocial();
          break;
        }

        case 'guild:join': {
          const gid = String(payload.guildId || '');
          const guild = guilds.get(gid);
          if (!guild) {
            sendJson(ws, 'system:notice', { text: 'ไม่พบกิลด์ที่เลือก' });
            break;
          }
          removeFromGuild(playerId);
          guild.memberIds.add(playerId);
          player.guildId = guild.id;
          player.guildTag = guild.tag;
          sendJson(ws, 'system:notice', { text: `เข้าร่วมกิลด์ [${guild.tag}] ${guild.name} สำเร็จ!` });
          broadcastSocial();
          break;
        }

        case 'guild:leave': {
          removeFromGuild(playerId);
          sendJson(ws, 'system:notice', { text: 'ออกจากกิลด์แล้ว' });
          broadcastSocial();
          break;
        }

        // ===== PHASE 5: PVP ARENA / DUEL SYSTEM =====
        case 'pvp:toggle': {
          player.pvpEnabled = Boolean(payload.enabled);
          sendJson(ws, 'system:notice', {
            text: player.pvpEnabled
              ? '⚔ เปิดโหมด PVP แล้ว! คุณสามารถประลองกับผู้เล่นอื่นที่เปิด PVP นอกเขตปลอดภัยได้'
              : '🛡 ปิดโหมด PVP แล้ว',
          });
          broadcast('player:moved', player, playerId);
          broadcastSocial();
          break;
        }

        case 'pvp:attack': {
          const targetId = String(payload.targetId || '');
          const targetEntry = clients.get(targetId);
          if (!targetEntry || targetId === playerId) break;
          const target = targetEntry.player;

          if (!player.pvpEnabled || !target.pvpEnabled) {
            sendJson(ws, 'system:notice', { text: 'ทั้งสองฝ่ายต้องเปิดโหมด PVP ก่อนจึงจะประลองได้' });
            break;
          }
          if (player.zoneId === 'starting_town' || target.zoneId === 'starting_town') {
            sendJson(ws, 'system:notice', { text: 'ไม่สามารถประลอง PVP ในเขตปลอดภัย (เมืองบอนด์เฮเวน) ได้' });
            break;
          }
          if (player.partyId && player.partyId === target.partyId) {
            sendJson(ws, 'system:notice', { text: 'ไม่สามารถโจมตีเพื่อนร่วมปาร์ตี้ได้' });
            break;
          }
          const dist = Math.hypot(player.x - target.x, player.y - target.y);
          if (dist > 110) break;

          // Authoritative server-calculated PVP damage
          const rawDmg = Math.max(8, Math.floor(14 + player.level * 4 + (Math.random() * 8 - 4)));
          target.hp = Math.max(0, target.hp - rawDmg);

          broadcast('pvp:hit', {
            attackerId: playerId,
            attackerName: player.name,
            targetId,
            targetName: target.name,
            damage: rawDmg,
            targetHp: target.hp,
          });

          if (target.hp <= 0) {
            player.pvpKills += 1;
            target.pvpDeaths += 1;
            target.hp = target.maxHp;
            target.zoneId = 'starting_town';
            target.x = 512;
            target.y = 480;
            broadcast('pvp:kill', {
              winnerId: playerId,
              winnerName: player.name,
              loserId: targetId,
              loserName: target.name,
            });
            broadcastSocial();
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      removeFromParty(playerId);
      removeFromGuild(playerId);
      clients.delete(playerId);
      broadcast('player:leave', { playerId });
      broadcastSocial();
    });
  });

  return { wss, clients, parties, guilds };
}
