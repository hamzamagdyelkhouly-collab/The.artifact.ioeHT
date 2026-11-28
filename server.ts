import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type {Request, Response} from 'express';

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
    // Keep top entries across both time and kills so storage stays bounded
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

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`THE ARTIFACT server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
