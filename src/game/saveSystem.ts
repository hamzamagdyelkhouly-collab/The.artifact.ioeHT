import {CrosshairConfig, DEFAULT_CROSSHAIR} from './crosshair';
import {HEROES} from './heroes';

export type ServerRegion = 'me' | 'eu' | 'asia';
export type BindAction =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'crouch'
  | 'fire'
  | 'scope'
  | 'reload'
  | 'skill'
  | 'skill2'
  | 'ult'
  | 'stance'
  | 'view'
  | 'quickChat'
  | 'capture';
export type KeyBinds = Record<BindAction, string>;

export const DEFAULT_BINDS: KeyBinds = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  fire: 'Mouse0',
  scope: 'Mouse2',
  reload: 'KeyR',
  skill: 'KeyQ',
  skill2: 'KeyE',
  ult: 'KeyF',
  stance: 'KeyX',
  view: 'KeyV',
  quickChat: 'KeyT',
  capture: 'KeyG',
};

export interface BountyItem {
  id: string;
  label: string;
  target: number;
  progress: number;
  rewardCredits: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface MatchLogItem {
  id: string;
  mode: string;
  hero: string;
  map: string;
  kills: number;
  score: number;
  creditsEarned: number;
  victory: boolean;
  highlight: string;
  ts: number;
}

export interface PlayerStats {
  totalKills: number;
  totalTimeSec: number;
  totalShots: number;
  totalHits: number;
  wins: number;
  runs: number;
  bestWave: number;
  crystalsCaptured: number;
  killsByMode: {story: number; waves: number; ffa: number; hunt: number; dom4: number; dom5: number};
  timeByHero: Record<string, number>;
  runsByHero: Record<string, number>;
}

export interface SaveDataV2 {
  version: 2;
  autoSave: boolean;
  lastSavedAt: number;
  starterChosen: boolean;
  selectedHeroId: string;
  unlockedHeroes: Record<string, boolean>;
  nextUnlockTargetHeroId: string;
  claimedMilestones: Record<string, boolean>;
  heroMastery: Record<string, number>; // 0..100
  heroMatchesPlayed: Record<string, number>;
  heroAffinity: Record<string, number>; // 0..3
  heroMasteredToggle: Record<string, boolean>;
  heroPrestige: Record<string, number>;
  dualStance: Record<string, boolean>;
  credits: number;
  coins: number;
  gold: number;
  dust: number;
  accountXp: number;
  accountLevel: number;
  dailyKey: string;
  dailyMatchesDone: number;
  dailyChestRerolled: boolean;
  firstModePlayed: Record<string, boolean>;
  supplyCrateLastClaimed: number;
  matchesSinceJackpot: number;
  unlockCoupons25: number;
  squadPartyActive: boolean;
  veteranMentorActive: boolean;
  communityVoteTokens: number;
  communityVotesCast: Record<string, number>;
  ownWeapons: Record<number, number>;
  equippedWeapon: number;
  weaponKills: Record<number, number>;
  weaponAttachments: Record<number, string>;
  weaponCamos: Record<number, string>;
  ownSkins: Record<string, number>;
  equippedSkin: Record<string, number>;
  ownChromas: Record<string, number>;
  equippedChroma: Record<string, number>;
  weaponGlowSync: boolean;
  wishlistSkins: Record<string, boolean>;
  goldenStamps: number;
  storyCheckpoint: number;
  storyNightmareClear: boolean;
  storySpeedMedals: number;
  storyNoHitCrests: number;
  loreShards: Record<string, boolean>;
  relicsOwned: Record<string, boolean>;
  equippedRelic: string;
  loadoutPresets: Array<{name: string; heroId: string; weaponIdx: number; relicId: string}>;
  clanName: string;
  clanTag: string;
  clanHallLv: number;
  clanWarPts: number;
  clanTrophies: number;
  rankedRp: {ffa: number; hunt: number; dom4: number; dom5: number};
  bounties: BountyItem[];
  autoClaimBounties: boolean;
  seasonXp: number;
  seasonTier: number;
  seasonTierSkips: number;
  seasonClaimed: Record<number, boolean>;
  legacyPassTier: number;
  chests: {bronze: number; silver: number; void: number};
  chestKeys: number;
  cosmetics: {
    killEffect: string;
    killBanner: string;
    killSound: string;
    spawnAnim: string;
    announcer: string;
    title: string;
    banner: string;
    emote: string;
    unlocked: Record<string, boolean>;
  };
  settings: {
    xh: CrosshairConfig;
    heroCrosshairs: Record<string, CrosshairConfig>;
    hudTheme: 'dark' | 'cyan' | 'gold' | 'crimson';
    touchPreset: 'standard' | 'claw3' | 'claw4';
    kb: KeyBinds;
    gpSens: 'low' | 'med' | 'high';
    mouseSens: number;
    fov: number;
    colorblind: 'none' | 'protan' | 'deutan' | 'tritan';
    quality: 'potato' | 'low' | 'med' | 'high' | 'legacy';
    audioVol: number;
    region: ServerRegion;
  };
  playerName: string;
  stats: PlayerStats;
  matchLog: MatchLogItem[];
}

export const SAVE_KEY = 'artifact_save_v2';
export const BACKUP_KEY = 'artifact_save_v2_bak';
export const LEGACY_KEY = 'artifact_v1';

export function todayKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

export function createDefaultStats(): PlayerStats {
  return {
    totalKills: 0,
    totalTimeSec: 0,
    totalShots: 0,
    totalHits: 0,
    wins: 0,
    runs: 0,
    bestWave: 0,
    crystalsCaptured: 0,
    killsByMode: {story: 0, waves: 0, ffa: 0, hunt: 0, dom4: 0, dom5: 0},
    timeByHero: {},
    runsByHero: {},
  };
}

export function defaultBounties(): BountyItem[] {
  return [
    {id: 'b_kills', label: 'Score 12 Eliminations', target: 12, progress: 0, rewardCredits: 220, rewardCoins: 90, rewardXp: 120, claimed: false},
    {id: 'b_matches', label: 'Complete 3 Matches', target: 3, progress: 0, rewardCredits: 280, rewardCoins: 110, rewardXp: 150, claimed: false},
    {id: 'b_crystals', label: 'Capture 3 Crystal Artifacts', target: 3, progress: 0, rewardCredits: 320, rewardCoins: 140, rewardXp: 180, claimed: false},
  ];
}

export function createDefaultSave(): SaveDataV2 {
  return {
    version: 2,
    autoSave: true,
    lastSavedAt: Date.now(),
    starterChosen: false,
    selectedHeroId: 'rex',
    unlockedHeroes: {rex: true},
    nextUnlockTargetHeroId: 'void',
    claimedMilestones: {},
    heroMastery: {},
    heroMatchesPlayed: {},
    heroAffinity: {},
    heroMasteredToggle: {},
    heroPrestige: {},
    dualStance: {},
    credits: 450,
    coins: 120,
    gold: 10,
    dust: 25,
    accountXp: 0,
    accountLevel: 1,
    dailyKey: todayKey(),
    dailyMatchesDone: 0,
    dailyChestRerolled: false,
    firstModePlayed: {},
    supplyCrateLastClaimed: 0,
    matchesSinceJackpot: 0,
    unlockCoupons25: 0,
    squadPartyActive: false,
    veteranMentorActive: false,
    communityVoteTokens: 2,
    communityVotesCast: {},
    ownWeapons: {0: 1},
    equippedWeapon: 0,
    weaponKills: {},
    weaponAttachments: {},
    weaponCamos: {},
    ownSkins: {},
    equippedSkin: {},
    ownChromas: {},
    equippedChroma: {},
    weaponGlowSync: true,
    wishlistSkins: {},
    goldenStamps: 0,
    storyCheckpoint: 1,
    storyNightmareClear: false,
    storySpeedMedals: 0,
    storyNoHitCrests: 0,
    loreShards: {},
    relicsOwned: {core: true},
    equippedRelic: 'core',
    loadoutPresets: [
      {name: 'Balanced', heroId: 'rex', weaponIdx: 0, relicId: 'core'},
      {name: 'Sniper / Recon', heroId: 'zephyr', weaponIdx: 4, relicId: 'core'},
      {name: 'Crystal Siege', heroId: 'atlas', weaponIdx: 5, relicId: 'core'},
    ],
    clanName: 'Vanguard Zero',
    clanTag: 'VGZ',
    clanHallLv: 1,
    clanWarPts: 0,
    clanTrophies: 0,
    rankedRp: {ffa: 1000, hunt: 1000, dom4: 1000, dom5: 1000},
    bounties: defaultBounties(),
    autoClaimBounties: true,
    seasonXp: 0,
    seasonTier: 1,
    seasonTierSkips: 1,
    seasonClaimed: {},
    legacyPassTier: 1,
    chests: {bronze: 1, silver: 1, void: 0},
    chestKeys: 2,
    cosmetics: {
      killEffect: 'Plasma Burst',
      killBanner: 'Cyber Neon',
      killSound: 'Synth Chime',
      spawnAnim: 'Warp Drop',
      announcer: 'Nexus AI',
      title: 'Initiate',
      banner: 'Standard Grid',
      emote: 'Salute',
      unlocked: {'Plasma Burst': true, 'Cyber Neon': true, 'Synth Chime': true, 'Warp Drop': true, 'Nexus AI': true, Initiate: true, 'Standard Grid': true, Salute: true},
    },
    settings: {
      xh: {...DEFAULT_CROSSHAIR},
      heroCrosshairs: {},
      hudTheme: 'dark',
      touchPreset: 'standard',
      kb: {...DEFAULT_BINDS},
      gpSens: 'med',
      mouseSens: 1.0,
      fov: 75,
      colorblind: 'none',
      quality: 'med',
      audioVol: 1.0,
      region: 'eu',
    },
    playerName: 'Survivor',
    stats: createDefaultStats(),
    matchLog: [],
  };
}

function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function sanitizeSave(raw: unknown): SaveDataV2 {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : def);
  const str = (v: unknown, def: string) => (typeof v === 'string' && v.trim() ? v : def);
  const bool = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);

  base.autoSave = bool(r.autoSave, true);
  base.lastSavedAt = num(r.lastSavedAt, Date.now());
  base.starterChosen = bool(r.starterChosen, false);
  base.selectedHeroId = str(r.selectedHeroId, 'rex');
  if (!HEROES.some(h => h.id === base.selectedHeroId)) base.selectedHeroId = 'rex';

  if (r.unlockedHeroes && typeof r.unlockedHeroes === 'object') {
    base.unlockedHeroes = Object.assign({}, r.unlockedHeroes as Record<string, boolean>);
  }
  base.nextUnlockTargetHeroId = str(r.nextUnlockTargetHeroId, 'void');
  if (r.claimedMilestones && typeof r.claimedMilestones === 'object') {
    base.claimedMilestones = Object.assign({}, r.claimedMilestones as Record<string, boolean>);
  }
  if (r.heroMastery && typeof r.heroMastery === 'object') base.heroMastery = Object.assign({}, r.heroMastery as Record<string, number>);
  if (r.heroMatchesPlayed && typeof r.heroMatchesPlayed === 'object') base.heroMatchesPlayed = Object.assign({}, r.heroMatchesPlayed as Record<string, number>);
  if (r.heroAffinity && typeof r.heroAffinity === 'object') base.heroAffinity = Object.assign({}, r.heroAffinity as Record<string, number>);
  if (r.heroMasteredToggle && typeof r.heroMasteredToggle === 'object') base.heroMasteredToggle = Object.assign({}, r.heroMasteredToggle as Record<string, boolean>);
  if (r.heroPrestige && typeof r.heroPrestige === 'object') base.heroPrestige = Object.assign({}, r.heroPrestige as Record<string, number>);
  if (r.dualStance && typeof r.dualStance === 'object') base.dualStance = Object.assign({}, r.dualStance as Record<string, boolean>);

  base.credits = Math.floor(num(r.credits, base.credits));
  base.coins = Math.floor(num(r.coins, base.coins));
  base.gold = Math.floor(num(r.gold, base.gold));
  base.dust = Math.floor(num(r.dust, base.dust));
  base.accountXp = Math.floor(num(r.accountXp, 0));
  base.accountLevel = Math.max(1, Math.floor(num(r.accountLevel, 1)));

  const tk = todayKey();
  if (r.dailyKey === tk) {
    base.dailyKey = tk;
    base.dailyMatchesDone = Math.floor(num(r.dailyMatchesDone, 0));
    base.dailyChestRerolled = bool(r.dailyChestRerolled, false);
    if (Array.isArray(r.bounties) && r.bounties.length) {
      base.bounties = r.bounties as BountyItem[];
    }
  }

  if (r.firstModePlayed && typeof r.firstModePlayed === 'object') base.firstModePlayed = Object.assign({}, r.firstModePlayed as Record<string, boolean>);
  base.supplyCrateLastClaimed = num(r.supplyCrateLastClaimed, 0);
  base.matchesSinceJackpot = Math.floor(num(r.matchesSinceJackpot, 0));
  base.unlockCoupons25 = Math.floor(num(r.unlockCoupons25, 0));
  base.squadPartyActive = bool(r.squadPartyActive, false);
  base.veteranMentorActive = bool(r.veteranMentorActive, false);
  base.communityVoteTokens = Math.floor(num(r.communityVoteTokens, 2));
  if (r.communityVotesCast && typeof r.communityVotesCast === 'object') base.communityVotesCast = Object.assign({}, r.communityVotesCast as Record<string, number>);

  if (r.ownWeapons && typeof r.ownWeapons === 'object') base.ownWeapons = Object.assign({0: 1}, r.ownWeapons as Record<number, number>);
  base.equippedWeapon = Math.floor(num(r.equippedWeapon, 0));
  if (r.weaponKills && typeof r.weaponKills === 'object') base.weaponKills = Object.assign({}, r.weaponKills as Record<number, number>);
  if (r.weaponAttachments && typeof r.weaponAttachments === 'object') base.weaponAttachments = Object.assign({}, r.weaponAttachments as Record<number, string>);
  if (r.weaponCamos && typeof r.weaponCamos === 'object') base.weaponCamos = Object.assign({}, r.weaponCamos as Record<number, string>);

  if (r.ownSkins && typeof r.ownSkins === 'object') base.ownSkins = Object.assign({}, r.ownSkins as Record<string, number>);
  if (r.equippedSkin && typeof r.equippedSkin === 'object') base.equippedSkin = Object.assign({}, r.equippedSkin as Record<string, number>);
  if (r.ownChromas && typeof r.ownChromas === 'object') base.ownChromas = Object.assign({}, r.ownChromas as Record<string, number>);
  if (r.equippedChroma && typeof r.equippedChroma === 'object') base.equippedChroma = Object.assign({}, r.equippedChroma as Record<string, number>);
  base.weaponGlowSync = bool(r.weaponGlowSync, true);
  if (r.wishlistSkins && typeof r.wishlistSkins === 'object') base.wishlistSkins = Object.assign({}, r.wishlistSkins as Record<string, boolean>);
  base.goldenStamps = Math.floor(num(r.goldenStamps, 0));

  base.storyCheckpoint = Math.max(1, Math.floor(num(r.storyCheckpoint, 1)));
  base.storyNightmareClear = bool(r.storyNightmareClear, false);
  base.storySpeedMedals = Math.floor(num(r.storySpeedMedals, 0));
  base.storyNoHitCrests = Math.floor(num(r.storyNoHitCrests, 0));
  if (r.loreShards && typeof r.loreShards === 'object') base.loreShards = Object.assign({}, r.loreShards as Record<string, boolean>);
  if (r.relicsOwned && typeof r.relicsOwned === 'object') base.relicsOwned = Object.assign({core: true}, r.relicsOwned as Record<string, boolean>);
  base.equippedRelic = str(r.equippedRelic, 'core');

  base.clanName = str(r.clanName, 'Vanguard Zero').slice(0, 20);
  base.clanTag = str(r.clanTag, 'VGZ').slice(0, 4);
  base.clanHallLv = Math.max(1, Math.floor(num(r.clanHallLv, 1)));
  base.clanWarPts = Math.floor(num(r.clanWarPts, 0));
  base.clanTrophies = Math.floor(num(r.clanTrophies, 0));

  if (r.rankedRp && typeof r.rankedRp === 'object') {
    base.rankedRp = Object.assign({}, base.rankedRp, r.rankedRp as SaveDataV2['rankedRp']);
  }
  base.autoClaimBounties = bool(r.autoClaimBounties, true);
  base.seasonXp = Math.floor(num(r.seasonXp, 0));
  base.seasonTier = Math.max(1, Math.floor(num(r.seasonTier, 1)));
  base.seasonTierSkips = Math.floor(num(r.seasonTierSkips, 1));
  if (r.seasonClaimed && typeof r.seasonClaimed === 'object') base.seasonClaimed = Object.assign({}, r.seasonClaimed as Record<number, boolean>);
  base.legacyPassTier = Math.max(1, Math.floor(num(r.legacyPassTier, 1)));

  if (r.chests && typeof r.chests === 'object') {
    base.chests = Object.assign({}, base.chests, r.chests as SaveDataV2['chests']);
  }
  base.chestKeys = Math.floor(num(r.chestKeys, 2));

  if (r.cosmetics && typeof r.cosmetics === 'object') {
    const cs = r.cosmetics as Partial<SaveDataV2['cosmetics']>;
    base.cosmetics = {
      ...base.cosmetics,
      ...cs,
      unlocked: Object.assign({}, base.cosmetics.unlocked, cs.unlocked || {}),
    };
  }

  if (r.settings && typeof r.settings === 'object') {
    const st = r.settings as Partial<SaveDataV2['settings']>;
    base.settings = {
      ...base.settings,
      ...st,
      xh: Object.assign({}, DEFAULT_CROSSHAIR, st.xh || {}),
      kb: Object.assign({}, DEFAULT_BINDS, st.kb || {}),
    };
  }
  base.playerName = str(r.playerName, 'Survivor').slice(0, 16);

  if (r.stats && typeof r.stats === 'object') {
    const s = r.stats as Partial<PlayerStats>;
    base.stats = {
      ...createDefaultStats(),
      ...s,
      killsByMode: Object.assign(createDefaultStats().killsByMode, s.killsByMode || {}),
      timeByHero: Object.assign({}, s.timeByHero || {}),
      runsByHero: Object.assign({}, s.runsByHero || {}),
    };
  }

  if (Array.isArray(r.matchLog)) {
    base.matchLog = (r.matchLog as MatchLogItem[]).slice(0, 20);
  }

  return base;
}

export function loadSaveFromStorage(): {save: SaveDataV2; recoveredFromBackup: boolean} {
  try {
    const rawPrimary = localStorage.getItem(SAVE_KEY);
    if (rawPrimary) {
      const env = JSON.parse(rawPrimary) as {data?: unknown; checksum?: string};
      if (env && env.data) {
        const json = JSON.stringify(env.data);
        if (!env.checksum || env.checksum === fnv1a(json)) {
          return {save: sanitizeSave(env.data), recoveredFromBackup: false};
        }
      }
    }
  } catch {
    // Primary corrupted, try backup below
  }

  try {
    const rawBak = localStorage.getItem(BACKUP_KEY);
    if (rawBak) {
      const env = JSON.parse(rawBak) as {data?: unknown; checksum?: string};
      if (env && env.data) {
        const json = JSON.stringify(env.data);
        if (!env.checksum || env.checksum === fnv1a(json)) {
          return {save: sanitizeSave(env.data), recoveredFromBackup: true};
        }
      }
    }
  } catch {
    // Backup corrupted too
  }

  // Migrate legacy artifact_v1 if present
  try {
    const rawLegacy = localStorage.getItem(LEGACY_KEY);
    if (rawLegacy) {
      const sv = JSON.parse(rawLegacy) as Record<string, unknown>;
      const migrated = createDefaultSave();
      if (typeof sv.d === 'number' && Number.isFinite(sv.d)) {
        migrated.coins = Math.max(migrated.coins, Math.floor(sv.d));
        migrated.credits += Math.floor(sv.d) * 5;
      }
      if (sv.w && typeof sv.w === 'object') migrated.ownWeapons = Object.assign({0: 1}, sv.w as Record<number, number>);
      if (typeof sv.e === 'number') migrated.equippedWeapon = sv.e;
      if (sv.s && typeof sv.s === 'object') migrated.ownSkins = Object.assign({}, sv.s as Record<string, number>);
      if (sv.q && typeof sv.q === 'object') migrated.equippedSkin = Object.assign({}, sv.q as Record<string, number>);
      if (sv.xh && typeof sv.xh === 'object') migrated.settings.xh = Object.assign({}, DEFAULT_CROSSHAIR, sv.xh);
      if (sv.kb && typeof sv.kb === 'object') migrated.settings.kb = Object.assign({}, DEFAULT_BINDS, sv.kb);
      if (typeof sv.name === 'string' && sv.name.trim()) migrated.playerName = sv.name.trim().slice(0, 16);
      if (sv.stats && typeof sv.stats === 'object') {
        const st = sv.stats as Partial<PlayerStats>;
        migrated.stats = Object.assign(createDefaultStats(), st, {
          killsByMode: Object.assign(createDefaultStats().killsByMode, st.killsByMode || {}),
        });
      }
      // Keep starter picker active if no explicit starterChosen yet
      return {save: migrated, recoveredFromBackup: false};
    }
  } catch {
    // ignore
  }

  return {save: createDefaultSave(), recoveredFromBackup: false};
}

export function persistSaveToStorage(data: SaveDataV2): boolean {
  try {
    data.lastSavedAt = Date.now();
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) {
      localStorage.setItem(BACKUP_KEY, prev);
    }
    const serialized = JSON.stringify(data);
    const envelope = JSON.stringify({data, checksum: fnv1a(serialized)});
    localStorage.setItem(SAVE_KEY, envelope);
    // Keep legacy key synced for backward compatibility
    localStorage.setItem(
      LEGACY_KEY,
      JSON.stringify({
        d: data.coins,
        w: data.ownWeapons,
        s: data.ownSkins,
        q: data.equippedSkin,
        e: data.equippedWeapon,
        xh: data.settings.xh,
        kb: data.settings.kb,
        gs: data.settings.gpSens,
        name: data.playerName,
        stats: data.stats,
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function encodeSaveBackupCode(data: SaveDataV2): string {
  const payload = JSON.stringify(data);
  const checksum = fnv1a(payload);
  const wrapped = JSON.stringify({c: checksum, d: data});
  const bytes = new TextEncoder().encode(wrapped);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return 'ART2-' + btoa(bin);
}

export function decodeSaveBackupCode(code: string): {ok: true; data: SaveDataV2} | {ok: false; error: string} {
  try {
    const clean = code.trim();
    const b64 = clean.startsWith('ART2-') ? clean.slice(5) : clean;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const jsonStr = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonStr) as {c?: string; d?: unknown};
    if (!parsed || !parsed.d) return {ok: false, error: 'Missing save payload'};
    if (parsed.c && parsed.c !== fnv1a(JSON.stringify(parsed.d))) {
      return {ok: false, error: 'Backup code checksum mismatch'};
    }
    return {ok: true, data: sanitizeSave(parsed.d)};
  } catch {
    return {ok: false, error: 'Invalid backup code format'};
  }
}

export function isHappyHourActive(region: ServerRegion, now = new Date()): {active: boolean; label: string} {
  const utcHour = now.getUTCHours();
  // Peak 2-hour evening windows per region: ME (16-18 UTC), EU (18-20 UTC), ASIA (12-14 UTC)
  const windows: Record<ServerRegion, [number, number]> = {
    me: [16, 18],
    eu: [18, 20],
    asia: [12, 14],
  };
  const [start, end] = windows[region];
  const active = utcHour >= start && utcHour < end;
  return {
    active,
    label: active
      ? `HAPPY HOUR LIVE (${region.toUpperCase()}): +50% CREDITS`
      : `Happy Hour (${region.toUpperCase()}): ${start}:00–${end}:00 UTC`,
  };
}

export function isMonthlyFrenzyActive(now = new Date()): boolean {
  // First 2 days of every month (48-hour All-Star Brawl 2x Credit Frenzy)
  return now.getUTCDate() <= 2;
}
