import type { Direction } from '@bond-world/shared';

/**
 * Network abstraction layer.
 * Phase 1 & 2 run in LocalSinglePlayer mode.
 * Phase 3 plugs in Colyseus WebSocket WorldRoom synchronization with zero UI rewrite.
 */
export interface NetworkClient {
  readonly mode: 'local' | 'online';
  connect(serverUrl: string, token?: string): Promise<void>;
  sendMove(x: number, y: number, facing: Direction): void;
  sendAttack(x: number, y: number, facing: Direction): void;
  sendChat(channel: 'local' | 'global', text: string): void;
  disconnect(): void;
}

export class LocalNetworkClient implements NetworkClient {
  readonly mode = 'local' as const;

  async connect(): Promise<void> {
    // Local mode — ready immediately
  }

  sendMove(): void {}
  sendAttack(): void {}
  sendChat(): void {}
  disconnect(): void {}
}
