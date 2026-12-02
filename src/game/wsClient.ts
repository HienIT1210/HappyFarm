export interface RemoteFarmPlayer {
  clientId: string;
  playerId: string;
  displayName: string;
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  isMoving: boolean;
  chatText?: string;
  chatExpiresAt?: number;
}

export interface RoomEventCallbacks {
  onRoster: (selfClientId: string, players: RemoteFarmPlayer[]) => void;
  onPlayerJoined: (player: RemoteFarmPlayer) => void;
  onPlayerMoved: (
    clientId: string,
    x: number,
    y: number,
    dir: 'up' | 'down' | 'left' | 'right',
    isMoving: boolean
  ) => void;
  onPlayerLeft: (clientId: string) => void;
  onChatBubble: (clientId: string, displayName: string, text: string) => void;
  onWaterHelp: (helperName: string, plotIndex: number) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export class FarmRoomSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private disposed = false;
  private roomId = '';
  private playerId = '';
  private displayName = '';
  private x = 16 * 48;
  private y = 6 * 48;
  private callbacks: RoomEventCallbacks;
  private lastMoveSentAt = 0;

  constructor(callbacks: RoomEventCallbacks) {
    this.callbacks = callbacks;
  }

  connect(
    roomId: string,
    playerId: string,
    displayName: string,
    x: number,
    y: number
  ): void {
    this.disposed = false;
    this.roomId = roomId;
    this.playerId = playerId;
    this.displayName = displayName;
    this.x = x;
    this.y = y;
    this.openSocket();
  }

  private openSocket(): void {
    if (this.disposed || typeof window === 'undefined') return;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/farm`;
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      this.callbacks.onConnectionChange?.(true);
      socket.send(
        JSON.stringify({
          type: 'room:join',
          roomId: this.roomId,
          playerId: this.playerId,
          displayName: this.displayName,
          x: this.x,
          y: this.y,
        })
      );
    };

    socket.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'room:state' && Array.isArray(msg.players)) {
          this.callbacks.onRoster(String(msg.selfClientId || ''), msg.players);
        } else if (msg.type === 'player:joined' && msg.player) {
          this.callbacks.onPlayerJoined(msg.player);
        } else if (msg.type === 'player:moved') {
          this.callbacks.onPlayerMoved(
            String(msg.clientId),
            Number(msg.x),
            Number(msg.y),
            msg.dir || 'down',
            Boolean(msg.isMoving)
          );
        } else if (msg.type === 'player:left') {
          this.callbacks.onPlayerLeft(String(msg.clientId));
        } else if (msg.type === 'chat:bubble') {
          this.callbacks.onChatBubble(
            String(msg.clientId),
            String(msg.displayName || 'Bạn'),
            String(msg.text || '')
          );
        } else if (msg.type === 'action:water_help') {
          this.callbacks.onWaterHelp(
            String(msg.helperName || 'Bạn bè'),
            Number(msg.plotIndex)
          );
        }
      } catch {
        // Ignore malformed packets
      }
    };

    socket.onclose = () => {
      this.callbacks.onConnectionChange?.(false);
      if (!this.disposed) {
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
      }
    };
  }

  sendMove(
    x: number,
    y: number,
    dir: 'up' | 'down' | 'left' | 'right',
    isMoving: boolean
  ): void {
    this.x = x;
    this.y = y;
    const now = performance.now();
    // Throttle continuous movement emits (~14Hz), always send stop frame
    if (isMoving && now - this.lastMoveSentAt < 70) return;
    this.lastMoveSentAt = now;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:move', x, y, dir, isMoving }));
    }
  }

  sendChat(text: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && text.trim()) {
      this.ws.send(JSON.stringify({ type: 'chat:bubble', text: text.trim().slice(0, 80) }));
    }
  }

  sendWaterHelp(plotIndex: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'action:water_help', plotIndex }));
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
