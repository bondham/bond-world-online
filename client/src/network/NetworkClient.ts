import type {
  Direction,
  OnlineGuildSnapshot,
  OnlinePartySnapshot,
  OnlinePlayerSnapshot,
  OnlineSocialState,
  PvpLeaderboardEntry,
} from '@bond-world/shared';

export interface NetworkCallbacks {
  onConnectionChange?: (connected: boolean, selfId: string | null) => void;
  onPlayerJoin?: (player: OnlinePlayerSnapshot) => void;
  onPlayerMoved?: (player: OnlinePlayerSnapshot) => void;
  onPlayerLeave?: (playerId: string) => void;
  onPlayerAttack?: (data: { playerId: string; x: number; y: number; facing: Direction }) => void;
  onPlayerEmote?: (data: { playerId: string; emote: string }) => void;
  onChat?: (data: { channel: 'global' | 'local' | 'quest' | 'loot' | 'system'; sender: string; text: string }) => void;
  onSocialUpdate?: (state: OnlineSocialState) => void;
  onPartyExpBonus?: (data: { fromName: string; exp: number; monsterName: string }) => void;
  onPvpHit?: (data: {
    attackerId: string;
    attackerName: string;
    targetId: string;
    targetName: string;
    damage: number;
    targetHp: number;
  }) => void;
  onPvpKill?: (data: {
    winnerId: string;
    winnerName: string;
    loserId: string;
    loserName: string;
  }) => void;
  onSystemNotice?: (text: string) => void;
}

export interface NetworkClient {
  readonly mode: 'local' | 'online';
  connect(serverUrl?: string): Promise<void>;
  sendMove(x: number, y: number, facing: Direction): void;
  sendAttack(x: number, y: number, facing: Direction): void;
  sendChat(channel: 'local' | 'global' | 'party' | 'guild', text: string): void;
  disconnect(): void;
}

export class OnlineNetworkClient implements NetworkClient {
  readonly mode = 'online' as const;
  public selfId: string | null = null;
  public connected = false;
  public latestSocial: OnlineSocialState = {
    selfId: null,
    connected: false,
    onlineCount: 1,
    players: [],
    parties: [],
    guilds: [],
    pvpLeaderboard: [],
  };

  private ws: WebSocket | null = null;
  private callbacks: NetworkCallbacks = {};
  private reconnectTimer: number | null = null;
  private wsUrl = '';
  private shouldReconnect = true;

  public setCallbacks(cb: NetworkCallbacks): void {
    this.callbacks = cb;
  }

  public async connect(serverUrl?: string): Promise<void> {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.wsUrl = serverUrl || `${proto}//${window.location.host}/ws`;
    this.shouldReconnect = true;
    this.openSocket();
  }

  private openSocket(): void {
    try {
      this.ws = new WebSocket(this.wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.connected = true;
      this.latestSocial.connected = true;
      this.callbacks.onConnectionChange?.(true, this.selfId);
    };

    this.ws.onmessage = (ev) => {
      let msg: { type: string; payload: Record<string, unknown> };
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      const { type, payload } = msg;

      if (type === 'welcome') {
        this.selfId = String(payload.selfId || '');
        this.latestSocial = {
          selfId: this.selfId,
          connected: true,
          onlineCount: Number(payload.onlineCount || 1),
          players: (payload.players as OnlinePlayerSnapshot[]) || [],
          parties: (payload.parties as OnlinePartySnapshot[]) || [],
          guilds: (payload.guilds as OnlineGuildSnapshot[]) || [],
          pvpLeaderboard: (payload.pvpLeaderboard as PvpLeaderboardEntry[]) || [],
        };
        this.callbacks.onConnectionChange?.(true, this.selfId);
        this.callbacks.onSocialUpdate?.(this.latestSocial);
      } else if (type === 'social:update') {
        this.latestSocial = {
          selfId: this.selfId,
          connected: this.connected,
          onlineCount: Number(payload.onlineCount || 1),
          players: (payload.players as OnlinePlayerSnapshot[]) || [],
          parties: (payload.parties as OnlinePartySnapshot[]) || [],
          guilds: (payload.guilds as OnlineGuildSnapshot[]) || [],
          pvpLeaderboard: (payload.pvpLeaderboard as PvpLeaderboardEntry[]) || [],
        };
        this.callbacks.onSocialUpdate?.(this.latestSocial);
      } else if (type === 'player:join') {
        this.callbacks.onPlayerJoin?.(payload as unknown as OnlinePlayerSnapshot);
      } else if (type === 'player:moved') {
        this.callbacks.onPlayerMoved?.(payload as unknown as OnlinePlayerSnapshot);
      } else if (type === 'player:leave') {
        this.callbacks.onPlayerLeave?.(String(payload.playerId || ''));
      } else if (type === 'player:attack') {
        this.callbacks.onPlayerAttack?.(
          payload as unknown as { playerId: string; x: number; y: number; facing: Direction }
        );
      } else if (type === 'player:emote') {
        this.callbacks.onPlayerEmote?.(payload as unknown as { playerId: string; emote: string });
      } else if (type === 'chat') {
        this.callbacks.onChat?.(
          payload as unknown as {
            channel: 'global' | 'local' | 'quest' | 'loot' | 'system';
            sender: string;
            text: string;
          }
        );
      } else if (type === 'party:exp_bonus') {
        this.callbacks.onPartyExpBonus?.(
          payload as unknown as { fromName: string; exp: number; monsterName: string }
        );
      } else if (type === 'pvp:hit') {
        this.callbacks.onPvpHit?.(
          payload as unknown as {
            attackerId: string;
            attackerName: string;
            targetId: string;
            targetName: string;
            damage: number;
            targetHp: number;
          }
        );
      } else if (type === 'pvp:kill') {
        this.callbacks.onPvpKill?.(
          payload as unknown as {
            winnerId: string;
            winnerName: string;
            loserId: string;
            loserName: string;
          }
        );
      } else if (type === 'system:notice') {
        this.callbacks.onSystemNotice?.(String(payload.text || ''));
      }
    };

    this.ws.onclose = () => {
      this.connected = false;
      this.latestSocial.connected = false;
      this.callbacks.onConnectionChange?.(false, this.selfId);
      this.callbacks.onSocialUpdate?.(this.latestSocial);
      if (this.shouldReconnect) this.scheduleReconnect();
    };

    this.ws.onerror = () => {
      // handled by onclose
    };
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (this.shouldReconnect) this.openSocket();
    }, 3500);
  }

  private send(type: string, payload: Record<string, unknown> = {}): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  public sendHello(state: {
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    zoneId: string;
    x: number;
    y: number;
    facing: Direction;
    sitting: boolean;
  }): void {
    this.send('hello', state);
  }

  public sendSync(state: {
    name: string;
    jobClass?: string;
    level: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    zoneId: string;
    x: number;
    y: number;
    facing: Direction;
    sitting: boolean;
  }): void {
    this.send('sync', state);
  }

  public sendMove(x: number, y: number, facing: Direction): void {
    this.send('sync', { x, y, facing });
  }

  public sendAttack(x: number, y: number, facing: Direction): void {
    this.send('attack', { x, y, facing });
  }

  public sendEmote(emote: string): void {
    this.send('emote', { emote });
  }

  public sendChat(channel: 'local' | 'global' | 'party' | 'guild', text: string): void {
    this.send('chat', { channel, text });
  }

  public createParty(): void {
    this.send('party:create');
  }

  public joinParty(partyIdOrCode: string): void {
    this.send('party:join', { partyId: partyIdOrCode, code: partyIdOrCode });
  }

  public leaveParty(): void {
    this.send('party:leave');
  }

  public sharePartyExp(exp: number, monsterName: string): void {
    this.send('party:share_exp', { exp, monsterName });
  }

  public createGuild(name: string, tag: string): void {
    this.send('guild:create', { name, tag });
  }

  public joinGuild(guildId: string): void {
    this.send('guild:join', { guildId });
  }

  public leaveGuild(): void {
    this.send('guild:leave');
  }

  public togglePvp(enabled: boolean): void {
    this.send('pvp:toggle', { enabled });
  }

  public attackPvpPlayer(targetId: string): void {
    this.send('pvp:attack', { targetId });
  }

  public disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}

export class LocalNetworkClient implements NetworkClient {
  readonly mode = 'local' as const;
  async connect(): Promise<void> {}
  sendMove(): void {}
  sendAttack(): void {}
  sendChat(): void {}
  disconnect(): void {}
}
