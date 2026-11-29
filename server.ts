import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type {Request, Response} from 'express';
import {WebSocketServer, WebSocket} from 'ws';

interface LeaderboardEntry {
  id: string;
  playerName: string;
  character: string;
  weapon: string;
  map: string;
  wave: number;
  kills: number;
  survivalTimeSec: number;
  score: number;
  victory: boolean;
  createdAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'leaderboards.json');
const MAX_STORED_ENTRIES = 250;

function readEntries(): LeaderboardEntry[] {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeEntries(entries: LeaderboardEntry[]) {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  const tmpFile = DATA_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(entries, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function sortEntries(entries: LeaderboardEntry[], sortBy: string): LeaderboardEntry[] {
  const copy = entries.slice();
  if (sortBy === 'kills') {
    copy.sort(
      (a, b) =>
        b.kills - a.kills ||
        b.survivalTimeSec - a.survivalTimeSec ||
        b.score - a.score
    );
  } else {
    copy.sort(
      (a, b) =>
        b.survivalTimeSec - a.survivalTimeSec ||
        b.kills - a.kills ||
        b.score - a.score
    );
  }
  return copy;
}

function cleanText(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val
    .replace(/[\x00-\x1F\x7F<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

interface RoomPlayer {
  id: string;
  ws: WebSocket;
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

interface RoomCrystal {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  owner: 'neutral' | 'void' | 'nova';
  progress: number;
  gold: boolean;
  x: number;
  z: number;
  active: boolean;
}

interface GameRoom {
  key: string;
  region: string;
  mode: string;
  lobbyCode: string;
  players: Map<string, RoomPlayer>;
  crystals: RoomCrystal[];
  scoreVoid: number;
  scoreNova: number;
  relocateTimer: number;
}

const rooms = new Map<string, GameRoom>();

function publicPlayerList(room: GameRoom) {
  return Array.from(room.players.values()).map(p => ({
    id: p.id,
    name: p.name,
    heroId: p.heroId,
    skinIdx: p.skinIdx,
    chromaIdx: p.chromaIdx,
    team: p.team,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    hp: p.hp,
    maxHp: p.maxHp,
    kills: p.kills,
    deaths: p.deaths,
    spr: p.spr,
    sl: p.sl,
    air: p.air,
    stealth: p.stealth,
    shield: p.shield,
  }));
}

function broadcastRoom(room: GameRoom, data: unknown, exceptId?: string) {
  const payload = JSON.stringify(data);
  for (const p of room.players.values()) {
    if (exceptId && p.id === exceptId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  }
}

function defaultCrystals(mode: string): RoomCrystal[] {
  const pts: Array<{id: 'A' | 'B' | 'C' | 'D' | 'E'; x: number; z: number}> = [
    {id: 'A', x: -24, z: -26},
    {id: 'B', x: 18, z: -22},
    {id: 'C', x: 0, z: 0},
    {id: 'D', x: -18, z: 22},
    {id: 'E', x: 24, z: 26},
  ];
  return pts.map((pt, i) => ({
    id: pt.id,
    owner: 'neutral',
    progress: 0,
    gold: Math.random() < 0.1,
    x: pt.x,
    z: pt.z,
    active: mode === 'dom4' ? i < 3 : true,
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '16kb'}));

  app.get('/api/leaderboards', (req: Request, res: Response) => {
    const sortBy = req.query.sort === 'kills' ? 'kills' : 'time';
    const all = readEntries();
    const sorted = sortEntries(all, sortBy);
    res.json({
      sort: sortBy,
      total: sorted.length,
      entries: sorted.slice(0, 25),
    });
  });

  app.post('/api/leaderboards', (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    const killsRaw = Number(body.kills);
    const timeRaw = Number(body.survivalTimeSec);
    const scoreRaw = Number(body.score);
    const waveRaw = Number(body.wave);

    if (!Number.isFinite(killsRaw) || !Number.isFinite(timeRaw) || !Number.isFinite(scoreRaw)) {
      res.status(400).json({error: 'Invalid leaderboard metrics'});
      return;
    }

    const entry: LeaderboardEntry = {
      id: crypto.randomUUID(),
      playerName: cleanText(body.playerName, 'Survivor', 16),
      character: cleanText(body.character, 'Rex', 20),
      weapon: cleanText(body.weapon, 'Pulse Rifle', 24),
      map: cleanText(body.map, 'Arena', 24),
      wave: Math.max(1, Math.min(5, Math.round(Number.isFinite(waveRaw) ? waveRaw : 1))),
      kills: Math.max(0, Math.min(10000, Math.round(killsRaw))),
      survivalTimeSec: Math.max(0, Math.min(86400, Math.round(timeRaw * 10) / 10)),
      score: Math.max(0, Math.min(10000000, Math.round(scoreRaw))),
      victory: Boolean(body.victory),
      createdAt: new Date().toISOString(),
    };

    const existing = readEntries();
    existing.push(entry);
    const byTime = sortEntries(existing, 'time').slice(0, MAX_STORED_ENTRIES);
    const byKills = sortEntries(existing, 'kills').slice(0, MAX_STORED_ENTRIES);
    const mergedMap = new Map<string, LeaderboardEntry>();
    for (const item of [...byTime, ...byKills]) {
      mergedMap.set(item.id, item);
    }
    const merged = Array.from(mergedMap.values()).slice(0, MAX_STORED_ENTRIES);
    writeEntries(merged);

    res.status(201).json({entry, total: merged.length});
  });

  app.get('/api/servers', (_req: Request, res: Response) => {
    const counts: Record<string, number> = {me: 0, eu: 0, asia: 0};
    const activeRooms: Array<{key: string; region: string; mode: string; lobbyCode: string; players: number}> = [];
    for (const r of rooms.values()) {
      counts[r.region] = (counts[r.region] || 0) + r.players.size;
      if (r.players.size > 0) {
        activeRooms.push({
          key: r.key,
          region: r.region,
          mode: r.mode,
          lobbyCode: r.lobbyCode,
          players: r.players.size,
        });
      }
    }
    res.json({counts, rooms: activeRooms});
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({server, path: '/ws'});

  wss.on('connection', ws => {
    const playerId = crypto.randomUUID().slice(0, 8);
    let currentRoom: GameRoom | null = null;
    let mePlayer: RoomPlayer | null = null;

    ws.on('message', raw => {
      try {
        const msg = JSON.parse(String(raw)) as Record<string, unknown>;
        if (msg.type === 'join') {
          if (currentRoom && mePlayer) {
            currentRoom.players.delete(playerId);
          }
          const region = cleanText(msg.region, 'eu', 8).toLowerCase();
          const mode = cleanText(msg.mode, 'ffa', 12).toLowerCase();
          const lobbyCode = cleanText(msg.lobbyCode, 'PUBLIC', 16).toUpperCase();
          const roomKey = `${region}:${mode}:${lobbyCode}`;
          let room = rooms.get(roomKey);
          if (!room) {
            const incomingCrystals = Array.isArray(msg.crystals)
              ? (msg.crystals as Array<{id: 'A' | 'B' | 'C' | 'D' | 'E'; x: number; z: number}>).map((c, idx) => ({
                  id: c.id,
                  owner: 'neutral' as const,
                  progress: 0,
                  gold: Math.random() < 0.1,
                  x: Number(c.x) || 0,
                  z: Number(c.z) || 0,
                  active: mode === 'dom4' ? idx < 3 : true,
                }))
              : defaultCrystals(mode);
            room = {
              key: roomKey,
              region,
              mode,
              lobbyCode,
              players: new Map(),
              crystals: incomingCrystals,
              scoreVoid: 0,
              scoreNova: 0,
              relocateTimer: 60,
            };
            rooms.set(roomKey, room);
          }

          let team: 'void' | 'nova' | 'ffa' = 'ffa';
          if (mode === 'hunt' || mode === 'dom4' || mode === 'dom5') {
            const voidCount = Array.from(room.players.values()).filter(p => p.team === 'void').length;
            const novaCount = Array.from(room.players.values()).filter(p => p.team === 'nova').length;
            team = novaCount <= voidCount ? 'nova' : 'void';
          }

          const maxHp = Math.max(80, Math.min(250, Number(msg.maxHp) || 100));
          mePlayer = {
            id: playerId,
            ws,
            name: cleanText(msg.name, 'Survivor', 16),
            heroId: cleanText(msg.heroId, 'rex', 16),
            skinIdx: Math.max(0, Number(msg.skinIdx) || 0),
            chromaIdx: Math.max(0, Number(msg.chromaIdx) || 0),
            team,
            x: 0,
            y: 1.7,
            z: team === 'void' ? -28 : team === 'nova' ? 28 : 20,
            yaw: 0,
            pitch: 0,
            hp: maxHp,
            maxHp,
            kills: 0,
            deaths: 0,
          };
          room.players.set(playerId, mePlayer);
          currentRoom = room;

          ws.send(
            JSON.stringify({
              type: 'welcome',
              id: playerId,
              team,
              players: publicPlayerList(room),
              crystals: room.crystals,
              scoreVoid: room.scoreVoid,
              scoreNova: room.scoreNova,
            })
          );
          broadcastRoom(room, {type: 'state', players: publicPlayerList(room)}, playerId);
        } else if (msg.type === 'update' && currentRoom && mePlayer) {
          mePlayer.x = Number(msg.x) || 0;
          mePlayer.y = Number(msg.y) || 1.7;
          mePlayer.z = Number(msg.z) || 0;
          mePlayer.yaw = Number(msg.yaw) || 0;
          mePlayer.pitch = Number(msg.pitch) || 0;
          mePlayer.hp = Number(msg.hp) || 0;
          mePlayer.maxHp = Number(msg.maxHp) || mePlayer.maxHp;
          mePlayer.heroId = cleanText(msg.heroId, mePlayer.heroId, 16);
          mePlayer.skinIdx = Math.max(0, Number(msg.skinIdx) || 0);
          mePlayer.chromaIdx = Math.max(0, Number(msg.chromaIdx) || 0);
          mePlayer.kills = Math.max(0, Number(msg.kills) || 0);
          mePlayer.deaths = Math.max(0, Number(msg.deaths) || 0);
          mePlayer.spr = Boolean(msg.spr);
          mePlayer.sl = Boolean(msg.sl);
          mePlayer.air = Boolean(msg.air);
          mePlayer.stealth = Boolean(msg.stealth);
          mePlayer.shield = Boolean(msg.shield);
        } else if (msg.type === 'shoot' && currentRoom && mePlayer) {
          broadcastRoom(
            currentRoom,
            {
              type: 'shoot',
              fromId: playerId,
              ax: Number(msg.ax) || 0,
              ay: Number(msg.ay) || 1.2,
              az: Number(msg.az) || 0,
              bx: Number(msg.bx) || 0,
              by: Number(msg.by) || 1.2,
              bz: Number(msg.bz) || 0,
              col: Number(msg.col) || 0xffdd88,
              isBolt: Boolean(msg.isBolt),
            },
            playerId
          );
        } else if (msg.type === 'hit' && currentRoom && mePlayer) {
          const target = currentRoom.players.get(String(msg.targetId || ''));
          const amt = Math.max(1, Math.min(180, Number(msg.amount) || 20));
          if (target && target.ws.readyState === WebSocket.OPEN) {
            target.ws.send(
              JSON.stringify({
                type: 'hit',
                fromId: playerId,
                fromName: mePlayer.name,
                amount: amt,
              })
            );
            if (target.hp - amt <= 0) {
              mePlayer.kills++;
              target.deaths++;
              broadcastRoom(currentRoom, {
                type: 'kill',
                killer: mePlayer.name,
                victim: target.name,
              });
            }
          }
        } else if (msg.type === 'crystal_touch' && currentRoom && mePlayer) {
          const cid = String(msg.crystalId || '');
          const cr = currentRoom.crystals.find(c => c.id === cid && c.active);
          if (cr && currentRoom.mode === 'hunt') {
            cr.progress = Math.max(0, Math.min(100, cr.progress + 20));
            if (cr.progress >= 100) {
              currentRoom.scoreVoid++;
              cr.owner = 'neutral';
              cr.progress = 0;
              cr.active = false;
              const roomRef = currentRoom;
              setTimeout(() => {
                cr.owner = 'neutral';
                cr.progress = 0;
                cr.active = true;
                if (roomRef.players.size > 0) {
                  broadcastRoom(roomRef, {
                    type: 'crystals',
                    crystals: roomRef.crystals,
                    scoreVoid: roomRef.scoreVoid,
                    scoreNova: roomRef.scoreNova,
                  });
                }
              }, 4000);
            }
            broadcastRoom(currentRoom, {
              type: 'crystals',
              crystals: currentRoom.crystals,
              scoreVoid: currentRoom.scoreVoid,
              scoreNova: currentRoom.scoreNova,
            });
          } else if (cr && (mePlayer.team === 'void' || mePlayer.team === 'nova')) {
            const delta = mePlayer.team === 'nova' ? 20 : -20;
            cr.progress = Math.max(-100, Math.min(100, cr.progress + delta));
            if (cr.progress >= 100) cr.owner = 'nova';
            else if (cr.progress <= -100) cr.owner = 'void';
            else if (Math.abs(cr.progress) < 25) cr.owner = 'neutral';
            broadcastRoom(currentRoom, {
              type: 'crystals',
              crystals: currentRoom.crystals,
              scoreVoid: currentRoom.scoreVoid,
              scoreNova: currentRoom.scoreNova,
              relocateIn: currentRoom.mode === 'dom4' ? Math.ceil(currentRoom.relocateTimer) : undefined,
            });
          }
        } else if (msg.type === 'chat' && currentRoom) {
          broadcastRoom(
            currentRoom,
            {
              type: 'chat',
              sender: cleanText(msg.sender, 'Player', 20),
              text: cleanText(msg.text, '', 80),
              color: Number(msg.color) || 0x6af0ff,
            },
            playerId
          );
        }
      } catch {
        // ignore bad ws packet
      }
    });

    ws.on('close', () => {
      if (currentRoom) {
        currentRoom.players.delete(playerId);
        if (currentRoom.players.size === 0) {
          rooms.delete(currentRoom.key);
        } else {
          broadcastRoom(currentRoom, {type: 'state', players: publicPlayerList(currentRoom)});
        }
      }
    });
  });

  // Periodic state & crystal objective tick (15Hz state, 1Hz crystal scoring)
  setInterval(() => {
    for (const room of rooms.values()) {
      if (room.players.size > 0) {
        broadcastRoom(room, {type: 'state', players: publicPlayerList(room)});
      }
    }
  }, 66);

  setInterval(() => {
    for (const room of rooms.values()) {
      if (room.players.size === 0) continue;
      if (room.mode === 'dom4' || room.mode === 'dom5') {
        const voidHeld = room.crystals.filter(c => c.active && c.owner === 'void').length;
        const novaHeld = room.crystals.filter(c => c.active && c.owner === 'nova').length;
        room.scoreVoid += voidHeld * (voidHeld === 5 ? 3 : 1);
        room.scoreNova += novaHeld * (novaHeld === 5 ? 3 : 1);
        if (room.mode === 'dom4') {
          room.relocateTimer -= 1;
          if (room.relocateTimer <= 0) {
            room.relocateTimer = 60;
            const offset = Math.floor(Math.random() * 5);
            room.crystals.forEach((c, idx) => {
              c.active = (idx + offset) % 5 < 3;
              if (c.active) {
                c.owner = 'neutral';
                c.progress = 0;
              }
            });
          }
        }
        broadcastRoom(room, {
          type: 'crystals',
          crystals: room.crystals,
          scoreVoid: room.scoreVoid,
          scoreNova: room.scoreNova,
          relocateIn: room.mode === 'dom4' ? room.relocateTimer : undefined,
        });
      }
    }
  }, 1000);

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`THE ARTIFACT server (HTTP + WS) running on http://0.0.0.0:${port}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
