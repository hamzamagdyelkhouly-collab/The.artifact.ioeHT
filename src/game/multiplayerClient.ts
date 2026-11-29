export type MpMode = 'ffa' | 'hunt' | 'dom4' | 'dom5';
export type MpRegion = 'me' | 'eu' | 'asia';

export interface RemotePlayerState {
  id: string;
  name: string;
  heroId: string;
  skinIdx: number;
  chromaIdx: number;
  team: 'void' | 'nova' | 'ffa';
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  kills: number;
  deaths: number;
  spr?: boolean;
  sl?: boolean;
  air?: boolean;
  stealth?: boolean;
  shield?: boolean;
}

export interface CrystalServerState {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  owner: 'neutral' | 'void' | 'nova';
  progress: number; // -100 (void) .. +100 (nova)
  gold: boolean;
  x: number;
  z: number;
  active: boolean;
}

export interface MpCallbacks {
  onWelcome: (id: string, team: 'void' | 'nova' | 'ffa', players: RemotePlayerState[], crystals: CrystalServerState[], scoreVoid: number, scoreNova: number) => void;
  onPlayersUpdate: (players: RemotePlayerState[]) => void;
  onShootFx: (fromId: string, ax: number, ay: number, az: number, bx: number, by: number, bz: number, col: number, isBolt: boolean) => void;
  onDamage: (fromId: string, fromName: string, amount: number) => void;
  onKillEvent: (killerName: string, victimName: string) => void;
  onCrystalSync: (crystals: CrystalServerState[], scoreVoid: number, scoreNova: number, relocateIn?: number) => void;
  onQuickChat: (sender: string, text: string, color: number) => void;
  onStatus: (connected: boolean, text: string) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private cb: MpCallbacks;
  public myId = '';
  public myTeam: 'void' | 'nova' | 'ffa' = 'ffa';
  public connected = false;
  private lastSend = 0;

  constructor(cb: MpCallbacks) {
    this.cb = cb;
  }

  connect(opts: {
    region: MpRegion;
    mode: MpMode;
    lobbyCode: string;
    name: string;
    heroId: string;
    skinIdx: number;
    chromaIdx: number;
    maxHp: number;
    crystals: Array<{id: 'A' | 'B' | 'C' | 'D' | 'E'; x: number; z: number; zone: 'void' | 'center' | 'nova'}>;
  }) {
    this.disconnect();
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;
      this.cb.onStatus(false, `Connecting ${opts.region.toUpperCase()}...`);

      ws.onopen = () => {
        this.connected = true;
        ws.send(
          JSON.stringify({
            type: 'join',
            region: opts.region,
            mode: opts.mode,
            lobbyCode: opts.lobbyCode || 'PUBLIC',
            name: opts.name,
            heroId: opts.heroId,
            skinIdx: opts.skinIdx,
            chromaIdx: opts.chromaIdx,
            maxHp: opts.maxHp,
            crystals: opts.crystals,
          })
        );
      };

      ws.onmessage = ev => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          const t = msg.type;
          if (t === 'welcome') {
            this.myId = String(msg.id || '');
            this.myTeam = (msg.team as 'void' | 'nova' | 'ffa') || 'ffa';
            this.cb.onWelcome(
              this.myId,
              this.myTeam,
              (msg.players as RemotePlayerState[]) || [],
              (msg.crystals as CrystalServerState[]) || [],
              Number(msg.scoreVoid || 0),
              Number(msg.scoreNova || 0)
            );
            this.cb.onStatus(true, `${opts.region.toUpperCase()} · ${((msg.players as RemotePlayerState[]) || []).length + 1} LIVE`);
          } else if (t === 'state') {
            const list = (msg.players as RemotePlayerState[]) || [];
            this.cb.onPlayersUpdate(list);
            this.cb.onStatus(true, `${opts.region.toUpperCase()} · ${list.length} LIVE`);
          } else if (t === 'shoot') {
            this.cb.onShootFx(
              String(msg.fromId || ''),
              Number(msg.ax || 0),
              Number(msg.ay || 1.2),
              Number(msg.az || 0),
              Number(msg.bx || 0),
              Number(msg.by || 1.2),
              Number(msg.bz || 0),
              Number(msg.col || 0xffdd88),
              Boolean(msg.isBolt)
            );
          } else if (t === 'hit') {
            this.cb.onDamage(String(msg.fromId || ''), String(msg.fromName || 'Player'), Number(msg.amount || 0));
          } else if (t === 'kill') {
            this.cb.onKillEvent(String(msg.killer || ''), String(msg.victim || ''));
          } else if (t === 'crystals') {
            this.cb.onCrystalSync(
              (msg.crystals as CrystalServerState[]) || [],
              Number(msg.scoreVoid || 0),
              Number(msg.scoreNova || 0),
              typeof msg.relocateIn === 'number' ? msg.relocateIn : undefined
            );
          } else if (t === 'chat') {
            this.cb.onQuickChat(String(msg.sender || 'Player'), String(msg.text || ''), Number(msg.color || 0x6af0ff));
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.cb.onStatus(false, 'Solo / Bot Backfill');
      };

      ws.onerror = () => {
        this.connected = false;
        this.cb.onStatus(false, 'Offline / Bots Active');
      };
    } catch {
      this.connected = false;
      this.cb.onStatus(false, 'Offline / Bots Active');
    }
  }

  sendState(s: Omit<RemotePlayerState, 'id'>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSend < 45) return;
    this.lastSend = now;
    this.ws.send(JSON.stringify({type: 'update', ...s}));
  }

  sendShoot(ax: number, ay: number, az: number, bx: number, by: number, bz: number, col: number, isBolt: boolean) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({type: 'shoot', ax, ay, az, bx, by, bz, col, isBolt}));
  }

  sendHit(targetId: string, amount: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({type: 'hit', targetId, amount}));
  }

  sendCrystalTouch(crystalId: 'A' | 'B' | 'C' | 'D' | 'E') {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({type: 'crystal_touch', crystalId}));
  }

  sendQuickChat(sender: string, text: string, color: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({type: 'chat', sender, text, color}));
  }

  disconnect() {
    this.connected = false;
    this.myId = '';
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
