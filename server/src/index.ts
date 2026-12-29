import http from 'node:http';
import {
  ALL_STORY_CHAINS,
  ALL_STORY_QUESTS,
  EXPLORATION_DISCOVERY_POINTS,
  STORY_BOSSES,
  STORY_LORE_ENTRIES,
  STORY_NPCS,
  STORY_REGIONS,
} from '@bond-world/shared';
import { QuestEngine } from './quest/QuestEngine.ts';
import { WorldQuestRoom } from './multiplayer/WorldQuestRoom.ts';

export function createBondWorldQuestEngine(): QuestEngine {
  return new QuestEngine({
    quests: ALL_STORY_QUESTS,
    chains: ALL_STORY_CHAINS,
    npcs: STORY_NPCS,
    bosses: STORY_BOSSES,
  });
}

export function startQuestServer(port = Number(process.env.PORT || 2567)): http.Server {
  const engine = createBondWorldQuestEngine();
  const mainRoom = new WorldQuestRoom('world_main', engine);

  const server = http.createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (url === '/health') {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          status: 'ok',
          roomId: mainRoom.roomId,
          questsLoaded: engine.getAllQuestDefinitions().length,
          worldClock: engine.worldState.getClock(),
        })
      );
      return;
    }

    if (url === '/api/story-bible') {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          regions: STORY_REGIONS,
          chains: ALL_STORY_CHAINS,
          quests: ALL_STORY_QUESTS,
          npcs: STORY_NPCS,
          bosses: STORY_BOSSES,
          discoveryPoints: EXPLORATION_DISCOVERY_POINTS,
          lore: STORY_LORE_ENTRIES,
        })
      );
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not Found' }));
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(
      `[BOND WORLD ONLINE] Quest Engine Server listening on http://0.0.0.0:${port} (${engine.getAllQuestDefinitions().length} quests loaded)`
    );
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startQuestServer();
}
