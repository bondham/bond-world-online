import type { Direction, JobClassId } from './game.ts';

export interface OnlinePlayerSnapshot {
  id: string;
  name: string;
  jobClass?: JobClassId;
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
  pvpEnabled: boolean;
  partyId: string | null;
  guildId: string | null;
  guildTag: string | null;
  pvpKills: number;
  pvpDeaths: number;
}

export interface OnlinePartySnapshot {
  id: string;
  code: string;
  leaderId: string;
  memberIds: string[];
  createdAt: number;
}

export interface OnlineGuildSnapshot {
  id: string;
  name: string;
  tag: string;
  leaderId: string;
  memberIds: string[];
  createdAt: number;
}

export interface PvpLeaderboardEntry {
  playerId: string;
  name: string;
  guildTag: string | null;
  kills: number;
  deaths: number;
}

export interface OnlineSocialState {
  selfId: string | null;
  connected: boolean;
  onlineCount: number;
  players: OnlinePlayerSnapshot[];
  parties: OnlinePartySnapshot[];
  guilds: OnlineGuildSnapshot[];
  pvpLeaderboard: PvpLeaderboardEntry[];
}
