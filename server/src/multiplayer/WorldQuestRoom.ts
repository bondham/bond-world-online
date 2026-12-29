import type { StoryRegionId } from '@bond-world/shared';
import type { QuestEngine } from '../quest/QuestEngine.ts';
import type { CharacterProfile } from '../quest/QuestStore.ts';

export interface ConnectedClientSession {
  sessionId: string;
  accountId: string;
  characterId: string;
  send: (type: string, payload: unknown) => void;
}

/**
 * Authoritative Colyseus-compatible Multiplayer World & Quest Room.
 * Handles session join, disconnect/reconnect restoration, party quest sync,
 * and rejects forged client quest completion or reward injection attempts.
 */
export class WorldQuestRoom {
  public readonly roomId: string;
  public readonly engine: QuestEngine;
  private sessions = new Map<string, ConnectedClientSession>();
  private charToSession = new Map<string, string>();

  constructor(roomId: string, engine: QuestEngine) {
    this.roomId = roomId;
    this.engine = engine;
  }

  public onJoin(client: ConnectedClientSession, initialProfile?: Partial<CharacterProfile>): void {
    this.sessions.set(client.sessionId, client);
    this.charToSession.set(client.characterId, client.sessionId);

    const existing = this.engine.store.getCharacter(client.characterId);
    if (!existing) {
      this.engine.registerCharacter({
        id: client.characterId,
        accountId: client.accountId,
        name: initialProfile?.name ?? `Hero_${client.characterId}`,
        level: initialProfile?.level ?? 1,
        exp: initialProfile?.exp ?? 0,
        gold: initialProfile?.gold ?? 50,
        regionId: initialProfile?.regionId ?? 'greenfield_village',
        discoveredRegions: initialProfile?.discoveredRegions ?? ['greenfield_village'],
        discoveredLocations: initialProfile?.discoveredLocations ?? [],
        inventory: initialProfile?.inventory ?? {},
        reputation: initialProfile?.reputation ?? {},
        online: true,
      });
    }

    const restored = this.engine.manager.restorePlayerState(client.characterId, this.engine.store);
    client.send('quest:sync', {
      quests: restored.quests,
      discoveredQuests: restored.discoveredQuests,
      storyFlags: restored.storyFlags,
      worldClock: this.engine.worldState.getClock(),
    });
  }

  public onLeave(sessionId: string): void {
    const client = this.sessions.get(sessionId);
    if (!client) return;
    this.engine.manager.markDisconnected(client.characterId, this.engine.store);
    this.charToSession.delete(client.characterId);
    this.sessions.delete(sessionId);
  }

  /**
   * Handles untrusted client messages. Clients may ONLY request validated actions;
   * they can NEVER directly set quest completion, award EXP/Gold, or inject server events.
   */
  public onClientMessage(
    sessionId: string,
    messageType: string,
    payload: Record<string, unknown> = {}
  ): { ok: boolean; code?: string; data?: unknown; reason?: string } {
    const client = this.sessions.get(sessionId);
    if (!client) {
      return { ok: false, code: 'UNAUTHENTICATED', reason: 'Session not connected.' };
    }

    switch (messageType) {
      case 'quest:accept': {
        const res = this.engine.manager.acceptQuest(
          client.characterId,
          String(payload.questCode ?? ''),
          this.engine.store,
          this.engine.worldState,
          client.accountId
        );
        if (res.ok) client.send('quest:accepted', res.quest);
        return { ok: res.ok, code: res.code, data: res.quest, reason: res.reason };
      }

      case 'quest:choice': {
        const res = this.engine.chains.recordBranchChoice(
          client.characterId,
          String(payload.questCode ?? ''),
          String(payload.choiceCode ?? ''),
          this.engine.store
        );
        if (res.ok) client.send('quest:choice_recorded', res);
        return { ok: res.ok, data: res, reason: res.reason };
      }

      case 'quest:claim': {
        const res = this.engine.manager.claimReward(
          client.characterId,
          String(payload.questCode ?? ''),
          this.engine.store,
          typeof payload.branchChoiceCode === 'string' ? payload.branchChoiceCode : undefined
        );
        if (res.ok) client.send('quest:reward_claimed', res.claim);
        return { ok: res.ok, code: res.code, data: res.claim, reason: res.reason };
      }

      case 'quest:abandon': {
        const res = this.engine.manager.abandonQuest(
          client.characterId,
          String(payload.questCode ?? ''),
          this.engine.store
        );
        return { ok: res.ok, reason: res.reason };
      }

      case 'party:create': {
        const partyId = String(payload.partyId ?? `party_${client.characterId}`);
        const group = this.engine.party.createParty(
          partyId,
          client.characterId,
          Boolean(payload.isWorldBossGroup)
        );
        return { ok: true, data: { partyId: group.partyId, leaderCharId: group.leaderCharId } };
      }

      case 'party:join': {
        const res = this.engine.party.joinParty(
          String(payload.partyId ?? ''),
          client.characterId,
          this.engine.store
        );
        return { ok: res.ok, reason: res.reason };
      }

      case 'party:accept_quest': {
        const def = this.engine.getQuestDefinition(String(payload.questCode ?? ''));
        if (!def) return { ok: false, code: 'QUEST_NOT_FOUND', reason: 'Unknown quest.' };
        const res = this.engine.party.acceptPartyQuest(
          String(payload.partyId ?? ''),
          client.characterId,
          def,
          this.engine.store
        );
        if (res.ok && res.partyQuest) {
          this.broadcastToParty(res.partyQuest.partyId, 'party:quest_sync', res.partyQuest);
        }
        return { ok: res.ok, data: res.partyQuest, reason: res.reason };
      }

      case 'party:claim': {
        const def = this.engine.getQuestDefinition(String(payload.questCode ?? ''));
        if (!def) return { ok: false, code: 'QUEST_NOT_FOUND', reason: 'Unknown quest.' };
        const res = this.engine.party.claimPartyQuestReward(
          String(payload.partyId ?? ''),
          client.characterId,
          def,
          this.engine.rewards,
          this.engine.store
        );
        return { ok: res.ok, code: res.code, data: res.claim, reason: res.reason };
      }

      case 'world:travel': {
        const regionId = String(payload.regionId ?? '') as StoryRegionId;
        const locationId = typeof payload.locationId === 'string' ? payload.locationId : undefined;
        const res = this.engine.travelCharacterToRegion(client.characterId, regionId, locationId);
        return { ok: res.accepted, data: res };
      }

      // Explicitly reject any forged client attempts to complete quests or grant rewards
      case 'quest:force_complete':
      case 'quest:set_progress':
      case 'quest:grant_reward':
      default: {
        this.engine.store.appendAudit({
          characterId: client.characterId,
          eventType: 'REJECTED_FORGERY',
          questCode: String(payload.questCode ?? 'NONE'),
          payload: { messageType, reason: 'Forbidden or unrecognized client quest mutation.' },
        });
        return {
          ok: false,
          code: 'FORBIDDEN_CLIENT_MUTATION',
          reason: `Client message "${messageType}" is rejected by authoritative server.`,
        };
      }
    }
  }

  public broadcastToParty(partyId: string, type: string, payload: unknown): void {
    for (const [charId, sid] of this.charToSession.entries()) {
      const party = this.engine.party.getPartyForCharacter(charId);
      if (party?.partyId === partyId) {
        this.sessions.get(sid)?.send(type, payload);
      }
    }
  }
}
