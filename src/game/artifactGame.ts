import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CROSSHAIR_COLORS,
  CROSSHAIR_STYLES,
  CrosshairConfig,
  CrosshairSize,
  DEFAULT_CROSSHAIR,
  renderCrosshairSVG,
  renderHitmarkerSVG,
} from './crosshair';
import {
  HEROES,
  WIP_HEROES,
  WIP_PORTRAITS,
  CHROMA_PALETTES,
  ROSTER_MILESTONES,
  getHeroPortrait,
  getWeekendFreeRotation,
  HeroFullDef,
  HeroRole,
} from './heroes';
import {MAPS, BuildingDef, MapDef} from './mazeanMaps';
import {
  SaveDataV2,
  BindAction,
  DEFAULT_BINDS,
  loadSaveFromStorage,
  persistSaveToStorage,
  createDefaultSave,
  isHappyHourActive,
  isMonthlyFrenzyActive,
  todayKey,
  defaultBounties,
  ServerRegion,
} from './saveSystem';
import {
  MultiplayerClient,
  RemotePlayerState,
  CrystalServerState,
  MpMode,
} from './multiplayerClient';
import {
  buildHeroAvatar,
  createNameplateSprite,
  updateNameplateSprite,
  AccState,
  AvatarCharSpec,
} from './avatarBuilder';
import {
  showWipToast,
  renderStarterModal,
  renderShopContent,
  renderHubModal,
  renderSaveModal,
  openJackpotOrbModal,
  pauseShopSkinPreview,
  disposeShopSkinPreview,
  ShopWeaponDef,
  UiSyncCtx,
} from './hubUi';
import {
  BoltObj,
  ArcTurretObj,
  GravityMineObj,
  CrystalMeshNode,
  BridgeMeshNode,
  createBoltMesh,
  createArcTurretMesh,
  createGravityMineMesh,
  createCrystalNode,
  updateCrystalVisual,
  createBridgeNode,
} from './combatSim';

type DeviceMode = 'p' | 'm' | 'g' | null;
type GameState = 'menu' | 'play' | 'pause' | 'card' | 'over';
type GpSensKey = 'low' | 'med' | 'high';
type GameMode = 'story' | 'train' | 'waves' | 'ffa' | 'hunt' | 'dom4' | 'dom5';

const BIND_ACTIONS: {id: BindAction; label: string}[] = [
  {id: 'forward', label: 'Move Forward'},
  {id: 'back', label: 'Move Backward'},
  {id: 'left', label: 'Move Left'},
  {id: 'right', label: 'Move Right'},
  {id: 'fire', label: 'Fire'},
  {id: 'scope', label: 'Scope / ADS'},
  {id: 'reload', label: 'Reload'},
  {id: 'sprint', label: 'Sprint'},
  {id: 'jump', label: 'Jump'},
  {id: 'crouch', label: 'Crouch / Slide'},
  {id: 'skill', label: 'Skill 1'},
  {id: 'skill2', label: 'Skill 2'},
  {id: 'ult', label: 'Ultimate'},
  {id: 'stance', label: 'Toggle Stance'},
  {id: 'view', label: 'Toggle 1st / 3rd'},
  {id: 'capture', label: 'Capture Artifact'},
  {id: 'quickChat', label: 'Quick Chat'},
];

const QUICK_CHAT_PRESETS: string[] = [
  'Nice shot!',
  'Need healing!',
  'Enemy spotted!',
  'Watch your flank!',
  'Push forward!',
  'Fall back!',
  'Reloading!',
  'On my way!',
];

function keyLabel(code: string): string {
  if (!code) return '?';
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Mouse2') return 'RMB';
  if (code.startsWith('Mouse')) return 'MB' + (Number(code.slice(5)) + 1);
  if (code === 'Space') return 'SPACE';
  if (code === 'ShiftLeft') return 'L-SHIFT';
  if (code === 'ShiftRight') return 'R-SHIFT';
  if (code === 'ControlLeft') return 'L-CTRL';
  if (code === 'ControlRight') return 'R-CTRL';
  if (code === 'AltLeft') return 'L-ALT';
  if (code === 'AltRight') return 'R-ALT';
  if (code === 'ArrowUp') return 'UP';
  if (code === 'ArrowDown') return 'DOWN';
  if (code === 'ArrowLeft') return 'LEFT';
  if (code === 'ArrowRight') return 'RIGHT';
  if (code === 'Tab') return 'TAB';
  if (code === 'CapsLock') return 'CAPS';
  if (code === 'Enter' || code === 'NumpadEnter') return 'ENTER';
  if (code === 'Backspace') return 'BKSP';
  if (code === 'Backquote') return '`';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Backslash') return '\\';
  if (code === 'Semicolon') return ';';
  if (code === 'Quote') return "'";
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
  return code.toUpperCase();
}

interface CharDef {
  n: string;
  g: 'M' | 'F';
  x?: string;
  v?: number;
  mon?: number;
  armed?: boolean;
  tint?: number;
  ac?: number;
  sk?: number;
  sl?: number;
  pn?: number;
  c: number;
  hair: number;
  gl?: number;
  hp?: number;
  spd?: number;
  jmp?: number;
  mastered?: boolean;
}

interface EnemyObj {
  m: THREE.Group;
  hp: number;
  mh?: number;
  nm?: string;
  sp: number;
  boss?: number;
  kind?: 'gun' | 'melee';
  v?: number;
  r?: number;
  dm?: number;
  f?: number;
  tf?: number;
  cd?: number;
  ph?: number;
  st?: string;
  wt?: number;
  ht?: number;
  slam?: number;
  aimLn?: THREE.Line | null;
  tg?: number;
  bot?: number;
  chillT?: number;
}

interface BotObj {
  m: THREE.Group;
  hp: number;
  k: number;
  cd: number;
  bot: number;
  team: 'void' | 'nova' | 'ffa';
  chillT?: number;
}

interface RemoteAvatarObj {
  id: string;
  m: THREE.Group;
  plate: THREE.Sprite;
  heroId: string;
  skinIdx: number;
  chromaIdx: number;
  team: 'void' | 'nova' | 'ffa';
  targetPos: THREE.Vector3;
  targetYaw: number;
  hp: number;
  maxHp: number;
  name: string;
}

interface TargetObj {
  m: THREE.Mesh;
  tg: number;
}

interface FxObj {
  m: THREE.Mesh;
  t: number;
  dur: number;
  max: number;
}

interface TracerObj {
  ln: THREE.Line;
  t: number;
}

interface ObsBox {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

interface ChapterDef {
  t: string;
  n: number;
  sp: number;
  hp: number;
  tut?: number;
  sc: number;
  b?: {
    h: number;
    s: number;
    c?: number;
    sk?: number;
    t?: number;
    dm?: number;
    sp?: number;
    v?: number;
    nm: string;
  };
  dl: [string, string][];
  a: string;
}

export function initArtifactGame(mountEl: HTMLElement): () => void {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(id) as T;

  let disposed = false;
  let rafId = 0;

  // Scene & Renderer
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10141c);
  scene.fog = new THREE.Fog(0x10141c, 12, 70);

  const cam = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 110);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  const ren = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  ren.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  ren.setSize(innerWidth, innerHeight);
  ren.outputColorSpace = THREE.SRGBColorSpace;
  ren.toneMapping = THREE.ACESFilmicToneMapping;
  ren.toneMappingExposure = 1.05;
  ren.domElement.style.position = 'fixed';
  ren.domElement.style.inset = '0';
  ren.domElement.style.zIndex = '1';
  mountEl.prepend(ren.domElement);

  const pmremGen = new THREE.PMREMGenerator(ren);
  const envRoom = new RoomEnvironment();
  const envTex = pmremGen.fromScene(envRoom, 0.04).texture;
  scene.environment = envTex;
  envRoom.dispose();

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  ren.domElement.addEventListener('webglcontextlost', onContextLost);

  const onResize = () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    ren.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', onResize);

  scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x223344, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(10, 20, 5);
  scene.add(sun);

  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({color: 0x1d232e})
  );
  fl.rotation.x = -Math.PI / 2;
  scene.add(fl);
  scene.add(new THREE.GridHelper(80, 40, 0x2c3647, 0x232b38));

  const solids: THREE.Object3D[] = [];
  const obs: ObsBox[] = [];
  const crystalNodes: CrystalMeshNode[] = [];
  const bridgeNodes: BridgeMeshNode[] = [];
  const bolts: BoltObj[] = [];
  const turrets: ArcTurretObj[] = [];
  const mines: GravityMineObj[] = [];
  const remoteAvatars = new Map<string, RemoteAvatarObj>();
  let latestRemotePlayers: RemotePlayerState[] = [];

  function disposeObj(obj: THREE.Object3D | null | undefined) {
    if (!obj) return;
    obj.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach(m => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
      const sp = o as THREE.Sprite;
      if (sp.isSprite && sp.userData.tex) {
        (sp.userData.tex as THREE.Texture).dispose();
      }
    });
  }

  function box(x: number, z: number, w: number, h: number, d: number, c: number) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({color: c, roughness: 0.8})
    );
    m.position.set(x, h / 2, z);
    scene.add(m);
    solids.push(m);
    obs.push({x, z, hw: w / 2, hd: d / 2});
  }

  function resolve(p: THREE.Vector3, r: number) {
    for (const o of obs) {
      const cx = Math.max(o.x - o.hw, Math.min(p.x, o.x + o.hw));
      const cz = Math.max(o.z - o.hd, Math.min(p.z, o.z + o.hd));
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const k = (r - d) / d;
          p.x += dx * k;
          p.z += dz * k;
        } else {
          const ox = o.hw + r - Math.abs(p.x - o.x);
          const oz = o.hd + r - Math.abs(p.z - o.z);
          if (ox < oz) {
            p.x += p.x >= o.x ? ox : -ox;
          } else {
            p.z += p.z >= o.z ? oz : -oz;
          }
        }
      }
    }
  }

  function insideObs(x: number, z: number, pad = 1.0): boolean {
    for (const o of obs) {
      if (Math.abs(x - o.x) < o.hw + pad && Math.abs(z - o.z) < o.hd + pad) return true;
    }
    return false;
  }

  const gun = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.14, 0.6),
    new THREE.MeshStandardMaterial({color: 0x55606f})
  );
  gun.position.set(0.25, -0.22, -0.5);
  cam.add(gun);

  const mf = new THREE.PointLight(0xffaa44, 0, 12);
  mf.position.set(0.25, -0.2, -1);
  cam.add(mf);

  // Persistent SaveDataV2
  const loadedSave = loadSaveFromStorage();
  const saveData: SaveDataV2 = loadedSave.save;
  if (saveData.dailyKey !== todayKey()) {
    saveData.dailyKey = todayKey();
    saveData.dailyMatchesDone = 0;
    saveData.dailyChestRerolled = false;
    saveData.bounties = defaultBounties();
  }

  const getXh = () => saveData.settings.xh;
  const getKb = () => saveData.settings.kb;
  const getStats = () => saveData.stats;

  // Safe Web Audio
  let ac: AudioContext | null = null;
  function ensureAudio() {
    try {
      const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!Ctx) return null;
      if (!ac) ac = new Ctx();
      if (ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
      return ac;
    } catch {
      return null;
    }
  }

  function sfx(f: number, d: number, t: OscillatorType, v: number) {
    try {
      const vol = saveData.settings.audioVol;
      if (vol <= 0.01) return;
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const n = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = t;
      o.frequency.setValueAtTime(f, n);
      o.frequency.exponentialRampToValueAtTime(40, n + d);
      g.gain.setValueAtTime(Math.max(0.002, v * vol), n);
      g.gain.exponentialRampToValueAtTime(0.001, n + d);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(n + d);
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  let MAG = 30;
  const rc = new THREE.Raycaster();
  const losRc = new THREE.Raycaster();
  const camRc = new THREE.Raycaster();

  let mode: GameMode = 'waves';
  let view: 1 | 3 = 3;
  let shots = 0;
  let hits = 0;
  let lastK: BotObj | null = null;
  let me: THREE.Group | null = null;
  const bots: BotObj[] = [];
  const targets: TargetObj[] = [];
  let enemies: EnemyObj[] = [];
  const tracers: TracerObj[] = [];
  const fxs: FxObj[] = [];

  let state: GameState = 'menu';
  let hp = 100;
  let ammo = 30;
  let score = 0;
  let kills = 0;
  let runTimeSec = 0;
  let wave = 1;
  let yaw = 0;
  let pitch = 0;
  let vy = 0;
  const keys: Record<string, number> = {};
  let fireT = 0;
  let reloadT = 0;
  let recoil = 0;
  let waveT = 0;
  let hitT = 0;
  let hurtT = 0;
  let down = false;
  let touch = false;
  let dev: DeviceMode = null;

  // Scope / ADS & Hero Skill Timers
  let scoped = false;
  let scopeZoom: 2.5 | 5 = 2.5;
  let abCd = 0;
  let skill2Cd = 0;
  let ultCd = 0;
  let shield = 0;
  let rapid = 0;
  let slow = 0;
  let stealthT = 0;
  let phantomSpdT = 0;
  let airJumpsLeft = 1;
  let kick = 0;
  let shotAt = 0;
  let fy = 0;
  let sprK = 0;
  let vx = 0;
  let vz = 0;
  let sld = 0;
  let slx = 0;
  let slz = 0;
  let eh = 1.7;
  let coyoteT = 0;
  let jumpBuf = 0;
  let prevJumpIn = false;
  let walkBob = 0;
  let camRoll = 0;
  let landDip = 0;
  let wasAir = false;
  let sht = 0;
  let qk: keyof typeof QS = saveData.settings.quality || 'med';
  let chap = 1;
  let inStory = false;
  let tutUsedSkill = false;
  let storyFinished = false;
  let cmpA = 0;
  let cmpB = 1;

  // Multiplayer & Match State
  let mpScoreVoid = 0;
  let mpScoreNova = 0;
  let mpRelocateIn: number | undefined;
  let myTeam: 'void' | 'nova' | 'ffa' = 'ffa';
  let crystalTouchAcc = 0;
  let soloCrystalAcc = 0;
  let lastInputAt = performance.now();
  let antiAfkBotActive = false;
  let antiAfkBotCd = 0;
  let roleFilter: 'all' | HeroRole | 'wip' = 'all';
  let lobbyCode = 'PUBLIC';

  // Gamepad state
  const GP_SENS: Record<GpSensKey, number> = {low: 1.8, med: 2.8, high: 4.1};
  let gpSprintToggle = false;
  let gpZoom = false;
  let prevGpBtns: boolean[] = [];
  let gpLastText = '';
  let gpNavGuard = 0;

  const acc: AccState = {h: 0, b: 0, l: 0, s: 0};
  const heads = ['None', 'Cap', 'Wizard hat', 'Crown', 'Halo', 'Spike crown', 'Ribbon'];
  const backs = ['None', 'Backpack', 'Cape', 'Wings', 'Jetpack', 'Shield', 'Katana'];
  const legsA = ['None', 'Boots', 'Armor', 'Neon', 'Trail'];
  const shs = ['None', 'Spikes', 'Pauldrons', 'Scarf'];

  let statsSaveAcc = 0;
  let listeningBind: BindAction | null = null;
  let touchJump = false;
  let touchSprint = false;
  let touchCrouch = false;
  let touchCapture = false;
  let captureBtnHeld = false;
  let lastCaptureAudioPct = -1;
  const huntCooldowns = new Map<string, number>();
  let lbSort: 'time' | 'kills' = 'time';
  let shopT: 'w' | 's' | 'c' = 'w';
  let hubTab: 'pass' | 'clans' | 'trials' | 'vote' = 'pass';
  let dl: [string, string][] = [];
  let di = 0;
  let dfull = '';
  let dpos = 0;
  let dtm: ReturnType<typeof setInterval> | null = null;
  let dstT = 0;
  let mapI = 0;
  let autoSaveBadgeTimer: number | null = null;
  let lastAudibleVol = saveData.settings.audioVol > 0.01 ? saveData.settings.audioVol : 0.7;

  function curHero(): HeroFullDef {
    return HEROES.find(h => h.id === saveData.selectedHeroId) || HEROES[0];
  }

  function isDualStance(): boolean {
    const h = curHero();
    return !!saveData.dualStance[h.id];
  }

  function isHeroPlayable(h: HeroFullDef): boolean {
    if (saveData.unlockedHeroes[h.id]) return true;
    const rot = getWeekendFreeRotation();
    return rot.active && rot.heroIds.includes(h.id) && (mode === 'ffa' || mode === 'hunt');
  }

  function heroCreditsPrice(h: HeroFullDef): number {
    return saveData.unlockCoupons25 > 0 ? Math.round(h.creditCost * 0.75) : h.creditCost;
  }

  function curC(heroOverride?: HeroFullDef, skinIdxOverride?: number, chromaOverride?: number): AvatarCharSpec & HeroFullDef {
    const h = heroOverride || curHero();
    const si = skinIdxOverride ?? (saveData.equippedSkin[h.n] || 0);
    const sk = h.skins[si] || h.skins[0];
    const ci = chromaOverride ?? (saveData.equippedChroma[h.n] ?? -1);
    const chp = ci >= 0 ? CHROMA_PALETTES[ci] : null;
    const acCol = chp ? chp.ac : sk.ac ?? h.ac;
    const glCol = chp ? chp.gl : sk.gl ?? acCol;
    return {
      ...h,
      c: sk.c ?? h.c,
      ac: acCol,
      gl: glCol,
      hair: sk.hair ?? h.hair,
      pn: sk.pn ?? h.pn,
      sk: sk.sk ?? h.sk,
      sl: sk.sl ?? h.sl,
      skinTier: sk.tier,
      skinId: sk.id,
      chromaId: chp?.id,
      mastered: !heroOverride ? !!saveData.heroMasteredToggle[h.id] : false,
    };
  }

  function syncTopSaveBar() {
    const curEl = document.getElementById('currencyBar');
    if (curEl) {
      curEl.innerHTML =
        `<span>LV ${saveData.accountLevel}</span>` +
        `<span style="color:#6af0ff">◈ ${saveData.credits} CR</span>` +
        `<span style="color:#ffd24a">🪙 ${saveData.coins} COINS</span>` +
        `<span style="color:#ffe47a">★ ${saveData.gold} GOLD</span>` +
        `<span style="color:#d8aaff">✦ ${saveData.dust} DUST</span>`;
    }
    const autoBtn = document.getElementById('autoSaveBtn');
    if (autoBtn) {
      autoBtn.textContent = `💾 AUTO-SAVE: ${saveData.autoSave ? 'ON' : 'OFF'}`;
      autoBtn.classList.toggle('on', saveData.autoSave);
      const sec = Math.max(0, Math.floor((Date.now() - saveData.lastSavedAt) / 1000));
      autoBtn.title = `Last Saved ${sec} Seconds Ago`;
    }
    const diaEl = document.getElementById('dia');
    if (diaEl) {
      diaEl.textContent = `◈ ${saveData.credits} · 🪙 ${saveData.coins}`;
    }
  }

  function save(manual = false) {
    if (!manual && !saveData.autoSave) return;
    persistSaveToStorage(saveData);
    syncTopSaveBar();
    const badge = document.getElementById('autoSaveBadge');
    if (badge) {
      badge.style.opacity = '1';
      if (autoSaveBadgeTimer !== null) window.clearTimeout(autoSaveBadgeTimer);
      autoSaveBadgeTimer = window.setTimeout(() => {
        if (!disposed) badge.style.opacity = '0';
        autoSaveBadgeTimer = null;
      }, 1500);
    }
  }

  const saveTooltipTimer = window.setInterval(() => {
    const autoBtn = document.getElementById('autoSaveBtn');
    if (autoBtn) {
      const sec = Math.max(0, Math.floor((Date.now() - saveData.lastSavedAt) / 1000));
      autoBtn.title = `Last Saved ${sec} Seconds Ago`;
    }
  }, 1000);

  function syncSoundToggleButtons() {
    const vol = saveData.settings.audioVol;
    if (vol > 0.01) lastAudibleVol = vol;
    const isMuted = vol <= 0.01;
    const label = isMuted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
    const title = isMuted ? 'Sound Muted (Click to Unmute)' : `Sound ON (${Math.round(vol * 100)}%)`;
    ['topSoundBtn', 'menuSoundBtn', 'pauseSoundBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.textContent = label;
      btn.title = title;
      btn.classList.toggle('on', !isMuted);
      btn.classList.toggle('muted', isMuted);
    });
  }

  function toggleSoundMute() {
    const wasMuted = saveData.settings.audioVol <= 0.01;
    if (wasMuted) {
      saveData.settings.audioVol = lastAudibleVol > 0.01 ? lastAudibleVol : 0.7;
    } else {
      lastAudibleVol = saveData.settings.audioVol;
      saveData.settings.audioVol = 0;
    }
    syncSoundToggleButtons();
    save(true);
    const volRange = document.getElementById('smVolRange') as HTMLInputElement | null;
    if (volRange) {
      volRange.value = String(saveData.settings.audioVol);
      const lbl = volRange.parentElement;
      if (lbl && lbl.firstChild) {
        lbl.firstChild.textContent = `Audio Volume (${Math.round(saveData.settings.audioVol * 100)}%): `;
      }
    }
    if (wasMuted) {
      ensureAudio();
      sfx(780, 0.08, 'triangle', 0.07);
    }
  }

  function applyVisualSettings() {
    document.body.classList.remove('theme-dark', 'theme-cyan', 'theme-gold', 'theme-crimson');
    document.body.classList.add('theme-' + (saveData.settings.hudTheme || 'dark'));
    document.body.classList.remove('cb-none', 'cb-protan', 'cb-deutan', 'cb-tritan');
    document.body.classList.add('cb-' + (saveData.settings.colorblind || 'none'));
    document.body.classList.remove('claw-standard', 'claw-claw3', 'claw-claw4');
    document.body.classList.add('claw-' + (saveData.settings.touchPreset || 'standard'));
    syncSoundToggleButtons();
    updateHudCrosshair(0, true);
  }

  // Smooth modal & overlay fade helpers
  const fadeTimers = new Map<string, number>();

  function showFade(id: string, displayVal = 'block') {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = fadeTimers.get(id);
    if (prev !== undefined) {
      window.clearTimeout(prev);
      fadeTimers.delete(id);
    }
    el.classList.remove('ui-leaving');
    el.style.display = displayVal;
  }

  function hideFade(id: string, duration = 200) {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = fadeTimers.get(id);
    if (prev !== undefined) {
      window.clearTimeout(prev);
      fadeTimers.delete(id);
    }
    const curDisplay = getComputedStyle(el).display;
    if (curDisplay === 'none') {
      el.classList.remove('ui-leaving');
      el.style.display = 'none';
      return;
    }
    el.classList.add('ui-leaving');
    const tid = window.setTimeout(() => {
      fadeTimers.delete(id);
      if (disposed) return;
      el.style.display = 'none';
      el.classList.remove('ui-leaving');
    }, duration);
    fadeTimers.set(id, tid);
  }

  function isModalOpen(id: string): boolean {
    const el = document.getElementById(id);
    return !!el && el.style.display === 'block' && !el.classList.contains('ui-leaving');
  }

  function clearInputs() {
    for (const k of Object.keys(keys)) keys[k] = 0;
    down = false;
    scoped = false;
    touchJump = false;
    touchSprint = false;
    touchCrouch = false;
    touchCapture = false;
    captureBtnHeld = false;
    lastCaptureAudioPct = -1;
    gpZoom = false;
    gpSprintToggle = false;
    mv.x = 0;
    mv.y = 0;
    jid = -1;
    lid = -1;
    jo = null;
    if (jr) jr.style.display = 'none';
    if (jk) jk.style.transform = '';
    const scopeEl = document.getElementById('scopeOverlay');
    if (scopeEl) scopeEl.style.display = 'none';
    const capPrompt = document.getElementById('capturePrompt');
    if (capPrompt) {
      capPrompt.style.display = 'none';
      capPrompt.classList.remove('capturing');
    }
    const capBtnMob = document.getElementById('bcapture');
    if (capBtnMob) capBtnMob.style.display = 'none';
    const qcEl = document.getElementById('qcMenu');
    if (qcEl) {
      const prev = fadeTimers.get('qcMenu');
      if (prev !== undefined) {
        window.clearTimeout(prev);
        fadeTimers.delete('qcMenu');
      }
      qcEl.classList.remove('ui-leaving');
      qcEl.style.display = 'none';
    }
  }

  function resetRunVisuals() {
    waveT = 0;
    hitT = 0;
    hurtT = 0;
    fireT = 0;
    recoil = 0;
    kick = 0;
    sprK = 0;
    coyoteT = 0;
    jumpBuf = 0;
    prevJumpIn = false;
    walkBob = 0;
    camRoll = 0;
    landDip = 0;
    wasAir = false;
    scoped = false;
    stealthT = 0;
    phantomSpdT = 0;
    cam.rotation.z = 0;
    gun.position.set(0.25, -0.22, -0.5);
    statsSaveAcc = 0;
    $('dm').style.opacity = '0';
    $('hm').style.opacity = '0';
    $('fx').style.opacity = '0';
    $('fx2').style.opacity = '0';
    const scopeEl = document.getElementById('scopeOverlay');
    if (scopeEl) scopeEl.style.display = 'none';
    const capPrompt = document.getElementById('capturePrompt');
    if (capPrompt) {
      capPrompt.style.display = 'none';
      capPrompt.classList.remove('capturing');
    }
    const capBtnMob = document.getElementById('bcapture');
    if (capBtnMob) capBtnMob.style.display = 'none';
    qcTimers.forEach(id => window.clearTimeout(id));
    qcTimers.clear();
    const feedEl = document.getElementById('qcFeed');
    if (feedEl) feedEl.innerHTML = '';
  }

  function fmtDuration(sec: number): string {
    const tot = Math.max(0, Math.floor(sec));
    const h = Math.floor(tot / 3600);
    const m = Math.floor((tot % 3600) / 60);
    const s = tot % 60;
    if (h > 0) {
      return h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
    }
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderStatsPanel() {
    const st = getStats();
    const killsEl = document.getElementById('stKills');
    const killsSubEl = document.getElementById('stKillsSub');
    const timeEl = document.getElementById('stTime');
    const timeSubEl = document.getElementById('stTimeSub');
    const heroEl = document.getElementById('stHero');
    const heroImgEl = document.getElementById('statHeroImg') as HTMLImageElement | null;
    const heroSubEl = document.getElementById('stHeroSub');
    const winsEl = document.getElementById('stWins');
    const winsSubEl = document.getElementById('stWinsSub');
    if (!killsEl || !timeEl || !heroEl || !winsEl) return;

    killsEl.textContent = String(st.totalKills);
    if (killsSubEl) {
      killsSubEl.textContent =
        `Story ${st.killsByMode.story} · Waves ${st.killsByMode.waves} · FFA ${st.killsByMode.ffa} · Hunt ${st.killsByMode.hunt || 0}`;
    }

    timeEl.textContent = fmtDuration(st.totalTimeSec);
    if (timeSubEl) {
      timeSubEl.textContent = `${st.runs} ${st.runs === 1 ? 'run' : 'runs'} · ${st.crystalsCaptured || 0} Crystals`;
    }

    const heroNames = new Set<string>([
      ...Object.keys(st.timeByHero),
      ...Object.keys(st.runsByHero),
    ]);
    let topHero = '';
    let topTime = -1;
    let topRuns = -1;
    heroNames.forEach(name => {
      const t = st.timeByHero[name] || 0;
      const r = st.runsByHero[name] || 0;
      if (t <= 0 && r <= 0) return;
      if (t > topTime || (t === topTime && r > topRuns)) {
        topHero = name;
        topTime = t;
        topRuns = r;
      }
    });

    if (topHero) {
      heroEl.textContent = topHero;
      const portrait = getHeroPortrait(topHero);
      if (heroImgEl) {
        if (portrait) {
          heroImgEl.src = portrait;
          heroImgEl.style.display = 'block';
        } else {
          heroImgEl.style.display = 'none';
        }
      }
      if (heroSubEl) {
        heroSubEl.textContent = fmtDuration(topTime) + ' · ' + topRuns + (topRuns === 1 ? ' run' : ' runs');
      }
    } else {
      heroEl.textContent = '—';
      if (heroImgEl) heroImgEl.style.display = 'none';
      if (heroSubEl) heroSubEl.textContent = 'Play any mode to track';
    }

    winsEl.textContent = String(st.wins);
    if (winsSubEl) {
      const accPct = st.totalShots > 0 ? Math.round((st.totalHits / st.totalShots) * 100) : 0;
      winsSubEl.textContent = 'Best Wave: ' + st.bestWave + ' · Acc: ' + accPct + '%';
    }

    const histListEl = document.getElementById('statsHistoryList');
    const histCountEl = document.getElementById('stHistCount');
    if (histListEl) {
      const recent = (saveData.matchLog || []).slice(0, 10);
      if (histCountEl) histCountEl.textContent = `${recent.length} / 10`;
      if (!recent.length) {
        histListEl.innerHTML = '<div class="histEmpty">No completed matches yet. Finish any run to log results here.</div>';
      } else {
        const modeNames: Record<string, string> = {
          story: 'STORY',
          train: 'TRAINING',
          waves: 'WAVES',
          ffa: 'FFA',
          hunt: 'HUNT',
          dom4: '4v4 DOM',
          dom5: '5v5 ESC',
        };
        const fmtMatchDate = (ts: number) => {
          try {
            const d = new Date(ts);
            if (Number.isNaN(d.getTime())) return '—';
            const day = d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
            const tm = d.toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit', hour12: false});
            return `${day} · ${tm}`;
          } catch {
            return '—';
          }
        };
        histListEl.innerHTML =
          '<div class="histRow hdr"><span>RESULT</span><span>MODE</span><span>HERO</span><span style="text-align:right">KILLS</span><span style="text-align:right">DATE</span></div>' +
          recent
            .map(m => {
              const resCls = m.victory ? 'win' : 'loss';
              const resTxt = m.victory ? 'WIN' : 'LOSS';
              const modeTxt = modeNames[m.mode] || m.mode.toUpperCase();
              const safeHero = (m.hero || 'Unknown').replace(/[<>&"]/g, '');
              return `<div class="histRow">
                <span class="histRes ${resCls}">${resTxt}</span>
                <span class="histMode">${modeTxt}</span>
                <span class="histHero" title="${safeHero}">${safeHero}</span>
                <span class="histKills">${m.kills ?? 0}K</span>
                <span class="histDate">${fmtMatchDate(m.ts)}</span>
              </div>`;
            })
            .join('');
      }
    }
  }

  function recordRunStart() {
    const st = getStats();
    st.runs++;
    const heroName = curHero().n;
    st.runsByHero[heroName] = (st.runsByHero[heroName] || 0) + 1;
    save();
  }

  function recordKill(m: 'story' | 'waves' | 'ffa' | 'hunt' | 'dom4' | 'dom5') {
    const st = getStats();
    st.totalKills++;
    st.killsByMode[m] = (st.killsByMode[m] || 0) + 1;
    saveData.weaponKills[saveData.equippedWeapon] = (saveData.weaponKills[saveData.equippedWeapon] || 0) + 1;
    const kbBounty = saveData.bounties.find(b => b.id === 'b_kills');
    if (kbBounty && !kbBounty.claimed) {
      kbBounty.progress = Math.min(kbBounty.target, kbBounty.progress + 1);
    }
  }

  function isBindDown(action: BindAction): boolean {
    return !!keys[getKb()[action]];
  }

  function gain(n: number) {
    if (n > 0) {
      saveData.coins += n;
      saveData.credits += n * 3;
    }
    syncTopSaveBar();
    save();
  }

  function fmtTime(sec: number): string {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s - m * 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return String(m).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + '.' + tenths;
  }

  interface LbEntry {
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
  }

  function renderLeaderboardRows(entries: LbEntry[]) {
    const rowsEl = $('lbRows');
    rowsEl.innerHTML = '';
    if (!entries.length) {
      $('lbMsg').textContent = 'No Waves + Boss runs yet — play a match to claim #1!';
      return;
    }
    entries.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'lbRow';

      const rank = document.createElement('span');
      rank.className = 'lbRank' + (idx === 0 ? ' r1' : idx === 1 ? ' r2' : idx === 2 ? ' r3' : '');
      rank.textContent = '#' + (idx + 1);

      const player = document.createElement('span');
      player.className = 'lbPlayer';
      player.textContent = item.playerName + ' ';
      const hero = document.createElement('span');
      hero.className = 'lbMeta';
      hero.textContent = '(' + item.character + ')';
      player.appendChild(hero);

      const wv = document.createElement('span');
      wv.className = item.victory ? 'lbClear' : 'lbMeta';
      wv.textContent = item.victory ? '★ CLEAR' : 'W' + item.wave;

      const tmEl = document.createElement('span');
      tmEl.textContent = fmtTime(item.survivalTimeSec);

      const klEl = document.createElement('span');
      klEl.textContent = String(item.kills);

      const scEl = document.createElement('span');
      scEl.textContent = String(item.score);

      row.appendChild(rank);
      row.appendChild(player);
      row.appendChild(wv);
      row.appendChild(tmEl);
      row.appendChild(klEl);
      row.appendChild(scEl);
      rowsEl.appendChild(row);
    });
    $('lbMsg').textContent =
      'Showing top ' +
      entries.length +
      ' Waves + Boss runs · Sorted by ' +
      (lbSort === 'kills' ? 'Kills' : 'Survival Time');
  }

  async function fetchLeaderboards(statusOverride?: string) {
    const msgEl = document.getElementById('lbMsg');
    if (!msgEl) return;
    if (!statusOverride) msgEl.textContent = 'Refreshing leaderboards...';
    try {
      const resp = await fetch('/api/leaderboards?sort=' + lbSort);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = (await resp.json()) as {entries?: LbEntry[]};
      if (disposed) return;
      renderLeaderboardRows(Array.isArray(data.entries) ? data.entries : []);
      if (statusOverride) msgEl.textContent = statusOverride;
    } catch {
      if (disposed) return;
      msgEl.textContent = 'Online leaderboards unavailable in offline mode';
    }
  }

  async function refreshServerCounts() {
    try {
      const resp = await fetch('/api/servers');
      if (!resp.ok) return;
      const data = (await resp.json()) as {counts?: Record<string, number>};
      if (disposed || !data.counts) return;
      const el = document.getElementById('srvCounts');
      if (el) {
        el.textContent = `ONLINE · ME:${data.counts.me || 0} EU:${data.counts.eu || 0} ASIA:${data.counts.asia || 0}`;
      }
    } catch {
      // ignore offline
    }
  }

  async function submitWavesRun(victory: boolean) {
    if (mode !== 'waves') return;
    const payload = {
      playerName: saveData.playerName,
      character: curHero().n,
      weapon: WP().n,
      map: MAPS[mapI].n,
      wave,
      kills,
      survivalTimeSec: Math.round(runTimeSec * 10) / 10,
      score,
      victory,
    };
    try {
      const resp = await fetch('/api/leaderboards', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      await fetchLeaderboards(
        'Posted run: ' + fmtTime(payload.survivalTimeSec) + ' · ' + payload.kills + ' kills'
      );
    } catch {
      // Keep UI usable if offline
    }
  }

  const lbNameEl = document.getElementById('lbName') as HTMLInputElement | null;
  if (lbNameEl) {
    lbNameEl.value = saveData.playerName;
    lbNameEl.onclick = e => e.stopPropagation();
    lbNameEl.oninput = () => {
      saveData.playerName = lbNameEl.value.trim().slice(0, 16) || 'Survivor';
      save();
    };
  }
  const lbPanelEl = document.getElementById('lbPanel');
  if (lbPanelEl) lbPanelEl.onclick = e => e.stopPropagation();
  const lbSortTimeBtn = document.getElementById('lbSortTime');
  const lbSortKillsBtn = document.getElementById('lbSortKills');
  const lbRefreshBtn = document.getElementById('lbRefresh');
  if (lbSortTimeBtn && lbSortKillsBtn && lbRefreshBtn) {
    lbSortTimeBtn.onclick = e => {
      e.stopPropagation();
      lbSort = 'time';
      lbSortTimeBtn.classList.add('on');
      lbSortKillsBtn.classList.remove('on');
      fetchLeaderboards();
    };
    lbSortKillsBtn.onclick = e => {
      e.stopPropagation();
      lbSort = 'kills';
      lbSortKillsBtn.classList.add('on');
      lbSortTimeBtn.classList.remove('on');
      fetchLeaderboards();
    };
    lbRefreshBtn.onclick = e => {
      e.stopPropagation();
      fetchLeaderboards();
    };
  }
  const statsPanelEl = document.getElementById('statsPanel');
  if (statsPanelEl) statsPanelEl.onclick = e => e.stopPropagation();
  const statsResetBtn = document.getElementById('statsReset');
  if (statsResetBtn) {
    statsResetBtn.onclick = e => {
      e.stopPropagation();
      saveData.stats = createDefaultSave().stats;
      saveData.matchLog = [];
      save(true);
      renderStatsPanel();
    };
  }
  ['topSoundBtn', 'menuSoundBtn', 'pauseSoundBtn'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.onclick = e => {
        e.stopPropagation();
        toggleSoundMute();
      };
    }
  });
  syncSoundToggleButtons();

  const WPN: ShopWeaponDef[] = [
    {n: 'Pulse Rifle', p: 0, d: 1, r: 0.11, m: 30, l: 1, reloadSec: 1.2, s: 'DMG 1 / FAST / MAG 30'},
    {n: 'Plasma Pistol', p: 60, d: 1.8, r: 0.28, m: 12, l: 0.6, reloadSec: 0.85, s: 'DMG 1.8 / MED / MAG 12'},
    {n: 'SMG', p: 100, d: 0.7, r: 0.065, m: 40, l: 0.75, reloadSec: 1.0, sp: 0.02, s: 'DMG .7 / V.FAST / MAG 40'},
    {n: 'Shotgun', p: 160, d: 0.7, r: 0.75, m: 8, l: 1.1, reloadSec: 1.55, pl: 6, sp: 0.09, s: '6 PELLETS / CLOSE / MAG 8'},
    {n: 'Sniper', p: 220, d: 5, r: 0.95, m: 5, l: 1.6, reloadSec: 1.9, s: 'DMG 5 / SCOPE 2.5x-5x / PIERCE / MAG 5'},
    {n: 'Crossbow', p: 190, d: 3.8, r: 0.72, m: 6, l: 1.15, reloadSec: 1.35, isBolt: true, s: 'DMG 3.8 / 3D BOLT / SCOPE / MAG 6'},
  ];

  function WP(): ShopWeaponDef {
    const base = WPN[saveData.equippedWeapon] || WPN[0];
    const mod = saveData.weaponAttachments[saveData.equippedWeapon] || 'Standard';
    if (mod === 'Extended Mag') return {...base, m: Math.round(base.m * 1.35)};
    if (mod === 'Laser Sight') return {...base, sp: (base.sp || 0) * 0.5};
    if (mod === 'Heavy Barrel') return {...base, d: Math.round(base.d * 1.15 * 10) / 10};
    return base;
  }

  function equip(i: number) {
    saveData.equippedWeapon = i;
    MAG = WP().m;
    ammo = MAG;
    gun.scale.set(1, 1, WP().l);
    save();
  }
  MAG = WP().m;
  gun.scale.set(1, 1, WP().l);

  function mhp() {
    const h = curHero();
    const relicBonus = saveData.equippedRelic === 'core' ? 8 : 0;
    return (h.hp || 100) + relicBonus;
  }

  renderStatsPanel();
  fetchLeaderboards();
  refreshServerCounts();
  syncTopSaveBar();


  // Crosshair UI & HUD sync
  let lastRenderedSpread = -999;
  let previewSpreadPulse = 0;

  function updateHudCrosshair(spreadPx: number, force = false) {
    const qSpread = Math.round(spreadPx * 2) / 2;
    if (!force && Math.abs(qSpread - lastRenderedSpread) < 0.5) return;
    lastRenderedSpread = qSpread;
    $('cross').innerHTML = renderCrosshairSVG(getXh(), qSpread, 64);
  }

  function updatePreviewCrosshair(spreadPx = 0) {
    $('xhPreviewCross').innerHTML = renderCrosshairSVG(getXh(), spreadPx, 64);
    $('xhPreviewHm').innerHTML = renderHitmarkerSVG('#ff5a4d');
  }

  function refreshCrosshairModalUI() {
    const xhCfg = getXh();
    const stylesEl = $('xhStyles');
    stylesEl.innerHTML = '';
    CROSSHAIR_STYLES.forEach(st => {
      const btn = document.createElement('button');
      btn.className = 'cb sm xhStyleBtn' + (xhCfg.style === st.id ? ' on' : '');
      const iconCfg: CrosshairConfig = {
        style: st.id,
        color: '#ffffff',
        size: 'sm',
        dot: true,
        dynamic: false,
      };
      btn.innerHTML =
        '<span style="display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center">' +
        renderCrosshairSVG(iconCfg, 0, 22) +
        '</span><span>' +
        st.label +
        '</span>';
      btn.onclick = e => {
        e.stopPropagation();
        xhCfg.style = st.id;
        saveData.settings.heroCrosshairs[saveData.selectedHeroId] = {...xhCfg};
        save();
        refreshCrosshairModalUI();
        updateHudCrosshair(0, true);
      };
      stylesEl.appendChild(btn);
    });

    const colorsEl = $('xhColors');
    colorsEl.innerHTML = '';
    CROSSHAIR_COLORS.forEach(col => {
      const btn = document.createElement('button');
      btn.className = 'xhColor' + (xhCfg.color.toLowerCase() === col.hex.toLowerCase() ? ' on' : '');
      btn.style.background = col.hex;
      btn.title = col.name;
      btn.onclick = e => {
        e.stopPropagation();
        xhCfg.color = col.hex;
        saveData.settings.heroCrosshairs[saveData.selectedHeroId] = {...xhCfg};
        save();
        refreshCrosshairModalUI();
        updateHudCrosshair(0, true);
      };
      colorsEl.appendChild(btn);
    });

    $('xhSizes')
      .querySelectorAll<HTMLButtonElement>('[data-xsz]')
      .forEach(btn => {
        btn.classList.toggle('on', btn.dataset.xsz === xhCfg.size);
        btn.onclick = e => {
          e.stopPropagation();
          xhCfg.size = btn.dataset.xsz as CrosshairSize;
          saveData.settings.heroCrosshairs[saveData.selectedHeroId] = {...xhCfg};
          save();
          refreshCrosshairModalUI();
          updateHudCrosshair(0, true);
        };
      });

    $('xhDotBtn').textContent = 'CENTER DOT: ' + (xhCfg.dot ? 'ON' : 'OFF');
    $('xhDotBtn').classList.toggle('on', xhCfg.dot);
    $('xhDynBtn').textContent = 'DYNAMIC SPREAD: ' + (xhCfg.dynamic ? 'ON' : 'OFF');
    $('xhDynBtn').classList.toggle('on', xhCfg.dynamic);
    updatePreviewCrosshair(previewSpreadPulse);
  }

  $('xhDotBtn').onclick = e => {
    e.stopPropagation();
    const xhCfg = getXh();
    xhCfg.dot = !xhCfg.dot;
    save();
    refreshCrosshairModalUI();
    updateHudCrosshair(0, true);
  };
  $('xhDynBtn').onclick = e => {
    e.stopPropagation();
    const xhCfg = getXh();
    xhCfg.dynamic = !xhCfg.dynamic;
    save();
    refreshCrosshairModalUI();
    updateHudCrosshair(0, true);
  };
  $('xhTestSpread').onclick = e => {
    e.stopPropagation();
    previewSpreadPulse = 12;
    updatePreviewCrosshair(previewSpreadPulse);
    setTimeout(() => {
      if (disposed) return;
      previewSpreadPulse = 0;
      updatePreviewCrosshair(0);
    }, 240);
  };
  $('xhTestHit').onclick = e => {
    e.stopPropagation();
    $('xhPreviewHm').style.opacity = '1';
    sfx(600, 0.06, 'square', 0.06);
    setTimeout(() => {
      if (disposed) return;
      $('xhPreviewHm').style.opacity = '0';
    }, 220);
  };
  $('xhOpen').onclick = e => {
    e.stopPropagation();
    clearInputs();
    refreshCrosshairModalUI();
    showFade('xhModal', 'block');
  };
  $('pauseXhBtn').onclick = e => {
    e.stopPropagation();
    clearInputs();
    refreshCrosshairModalUI();
    showFade('xhModal', 'block');
  };
  $('xhClose').onclick = e => {
    e.stopPropagation();
    hideFade('xhModal', 180);
  };
  $('xhModal').onclick = e => {
    e.stopPropagation();
    if (e.target === $('xhModal')) hideFade('xhModal', 180);
  };

  $('hm').innerHTML = renderHitmarkerSVG('#ff5a4d');
  updateHudCrosshair(0, true);

  // Key Remapping UI & Live PC Controls Sync
  function renderPcControlsGrid() {
    const gpcEl = document.getElementById('gpc');
    if (!gpcEl) return;
    const kb = getKb();
    const rows: [string, string][] = [
      ['Fire', (kb.fire === 'Mouse0' ? 'Left Click' : keyLabel(kb.fire)) + ' (hold = auto)'],
      ['Scope', (kb.scope === 'Mouse2' ? 'Right Click' : keyLabel(kb.scope)) + ' (ADS / 2.5x-5x)'],
      ['Reload', keyLabel(kb.reload)],
      ['Sprint', 'Hold ' + keyLabel(kb.sprint)],
      ['Move', keyLabel(kb.forward) + ' ' + keyLabel(kb.left) + ' ' + keyLabel(kb.back) + ' ' + keyLabel(kb.right)],
      ['Jump / Double', keyLabel(kb.jump)],
      ['View', keyLabel(kb.view) + ' (1st/3rd)'],
      ['Crouch / Slide', keyLabel(kb.crouch)],
      ['Skill 1 / 2', keyLabel(kb.skill) + ' / ' + keyLabel(kb.skill2)],
      ['Ultimate / Stance', keyLabel(kb.ult) + ' / ' + keyLabel(kb.stance)],
      ['Capture Artifact', 'Hold ' + keyLabel(kb.capture) + ' (Hunt)'],
      ['Quick Chat', keyLabel(kb.quickChat) + ' (1-8 presets)'],
      ['Pause', 'Esc'],
    ];
    gpcEl.innerHTML = '';
    rows.forEach(([title, desc]) => {
      const card = document.createElement('div');
      card.className = 'gd';
      const b = document.createElement('b');
      b.textContent = title;
      card.appendChild(b);
      card.appendChild(document.createTextNode(desc));
      gpcEl.appendChild(card);
    });
  }

  // Quick Chat Preset Radio Overlay & Feed
  let qcSel = 0;
  const qcTimers = new Set<number>();

  function pushQuickChatFeed(sender: string, text: string, accentHex?: number) {
    const feedEl = document.getElementById('qcFeed');
    if (!feedEl) return;
    while (feedEl.children.length >= 4) {
      feedEl.removeChild(feedEl.firstElementChild!);
    }
    const row = document.createElement('div');
    row.className = 'qcMsg';
    row.style.borderLeftColor = '#' + ((accentHex || 0x6af0ff) >>> 0).toString(16).padStart(6, '0');

    const who = document.createElement('span');
    who.className = 'qcWho';
    who.textContent = sender;

    const msg = document.createElement('span');
    msg.className = 'qcText';
    msg.textContent = text;

    row.appendChild(who);
    row.appendChild(msg);
    feedEl.appendChild(row);

    const fadeTid = window.setTimeout(() => {
      qcTimers.delete(fadeTid);
      if (disposed || !row.isConnected) return;
      row.classList.add('ui-leaving');
      const rmTid = window.setTimeout(() => {
        qcTimers.delete(rmTid);
        if (row.isConnected) row.remove();
      }, 280);
      qcTimers.add(rmTid);
    }, 5200);
    qcTimers.add(fadeTid);
  }

  function renderQuickChatMenu() {
    const listEl = document.getElementById('qcList');
    const hintEl = document.getElementById('qcHint');
    if (!listEl) return;
    if (hintEl) {
      hintEl.textContent =
        dev === 'g'
          ? 'D-PAD NAV · A SEND · B CLOSE'
          : dev === 'm'
            ? 'TAP COMMAND TO SEND'
            : 'PRESS 1-' + QUICK_CHAT_PRESETS.length + ' · ' + keyLabel(getKb().quickChat) + ' CLOSE';
    }
    listEl.innerHTML = '';
    QUICK_CHAT_PRESETS.forEach((phrase, idx) => {
      const b = document.createElement('button');
      b.className = 'qcBtn' + (idx === qcSel ? ' on' : '');
      const num = document.createElement('span');
      num.className = 'qcNum';
      num.textContent = String(idx + 1);
      const txt = document.createElement('span');
      txt.textContent = phrase;
      b.appendChild(num);
      b.appendChild(txt);
      b.onclick = e => {
        e.stopPropagation();
        sendQuickChat(idx);
      };
      listEl.appendChild(b);
    });
  }

  function openQuickChat() {
    if (state !== 'play') return;
    qcSel = 0;
    renderQuickChatMenu();
    showFade('qcMenu', 'block');
    sfx(640, 0.04, 'triangle', 0.04);
  }

  function closeQuickChat(immediate = false) {
    if (immediate) {
      const prev = fadeTimers.get('qcMenu');
      if (prev !== undefined) {
        window.clearTimeout(prev);
        fadeTimers.delete('qcMenu');
      }
      const el = document.getElementById('qcMenu');
      if (el) {
        el.classList.remove('ui-leaving');
        el.style.display = 'none';
      }
      return;
    }
    hideFade('qcMenu', 150);
  }

  function toggleQuickChat() {
    if (state !== 'play') return;
    if (isModalOpen('qcMenu')) closeQuickChat();
    else openQuickChat();
  }

  function sendQuickChat(idx: number) {
    const safeIdx = Math.max(0, Math.min(QUICK_CHAT_PRESETS.length - 1, idx));
    const phrase = QUICK_CHAT_PRESETS[safeIdx];
    const hero = curC();
    const col = hero.ac || hero.c;
    const label = `${saveData.playerName} (${hero.n}):`;
    pushQuickChatFeed(label, phrase, col);
    if (mp.connected) {
      mp.sendQuickChat(label, phrase, col);
    }
    sfx(880, 0.05, 'triangle', 0.05);
    window.setTimeout(() => {
      if (!disposed) sfx(1180, 0.07, 'triangle', 0.045);
    }, 55);
    closeQuickChat();
  }

  const qcMenuEl = document.getElementById('qcMenu');
  if (qcMenuEl) {
    qcMenuEl.onclick = e => e.stopPropagation();
  }
  const qcCloseBtn = document.getElementById('qcClose');
  if (qcCloseBtn) {
    qcCloseBtn.onclick = e => {
      e.stopPropagation();
      closeQuickChat();
    };
  }

  function refreshKeybindsModal(notice?: string) {
    const listEl = document.getElementById('kbList');
    const statusEl = document.getElementById('kbStatus');
    if (!listEl || !statusEl) return;
    const kb = getKb();
    if (listeningBind) {
      const active = BIND_ACTIONS.find(a => a.id === listeningBind);
      statusEl.textContent =
        'PRESS ANY KEY OR MOUSE BUTTON FOR "' + (active ? active.label.toUpperCase() : '') + '" (ESC TO CANCEL)';
      statusEl.classList.add('listen');
    } else {
      statusEl.textContent =
        notice || 'Click any control below, then press a key or mouse button to rebind (ESC cancels)';
      statusEl.classList.remove('listen');
    }
    listEl.innerHTML = '';
    BIND_ACTIONS.forEach(act => {
      const row = document.createElement('div');
      row.className = 'kbRow';
      const lbl = document.createElement('span');
      lbl.className = 'kbAction';
      lbl.textContent = act.label;
      const btn = document.createElement('button');
      const isListen = listeningBind === act.id;
      btn.className = 'cb sm kbKeyBtn' + (isListen ? ' listening' : '');
      btn.textContent = isListen ? 'PRESS KEY...' : keyLabel(kb[act.id]);
      btn.onclick = e => {
        e.stopPropagation();
        listeningBind = listeningBind === act.id ? null : act.id;
        refreshKeybindsModal();
      };
      row.appendChild(lbl);
      row.appendChild(btn);
      listEl.appendChild(row);
    });
  }

  function applyKeyBind(action: BindAction, code: string) {
    if (!code || code === 'Escape') {
      listeningBind = null;
      refreshKeybindsModal('ESC is reserved for Pause / Cancel');
      return;
    }
    const kb = getKb();
    const prev = kb[action];
    let swappedLabel = '';
    for (const act of BIND_ACTIONS) {
      if (act.id !== action && kb[act.id] === code) {
        kb[act.id] = prev;
        swappedLabel = act.label;
        break;
      }
    }
    kb[action] = code;
    listeningBind = null;
    save();
    renderPcControlsGrid();
    const boundMeta = BIND_ACTIONS.find(a => a.id === action);
    const msg = swappedLabel
      ? 'Bound ' + (boundMeta?.label || action) + ' to ' + keyLabel(code) + ' (swapped with ' + swappedLabel + ')'
      : 'Bound ' + (boundMeta?.label || action) + ' to ' + keyLabel(code);
    refreshKeybindsModal(msg);
  }

  function openKeybindsModal() {
    clearInputs();
    listeningBind = null;
    refreshKeybindsModal();
    showFade('kbModal', 'block');
  }

  function closeKeybindsModal() {
    listeningBind = null;
    hideFade('kbModal', 180);
  }

  const kbOpenBtn = document.getElementById('kbOpen');
  if (kbOpenBtn) {
    kbOpenBtn.onclick = e => {
      e.stopPropagation();
      openKeybindsModal();
    };
  }
  const pauseKbBtn = document.getElementById('pauseKbBtn');
  if (pauseKbBtn) {
    pauseKbBtn.onclick = e => {
      e.stopPropagation();
      openKeybindsModal();
    };
  }
  const kbCloseBtn = document.getElementById('kbClose');
  if (kbCloseBtn) {
    kbCloseBtn.onclick = e => {
      e.stopPropagation();
      closeKeybindsModal();
    };
  }
  const kbResetBtn = document.getElementById('kbReset');
  if (kbResetBtn) {
    kbResetBtn.onclick = e => {
      e.stopPropagation();
      listeningBind = null;
      saveData.settings.kb = {...DEFAULT_BINDS};
      save();
      renderPcControlsGrid();
      refreshKeybindsModal('Restored default PC keybinds');
    };
  }
  const kbModalEl = document.getElementById('kbModal');
  if (kbModalEl) {
    kbModalEl.onclick = e => {
      e.stopPropagation();
      if (e.target === kbModalEl && !listeningBind) closeKeybindsModal();
    };
  }
  renderPcControlsGrid();

  // Side-by-Side Hero Comparison Modal (All 11 Heroes)
  function selectHeroIndex(idx: number) {
    const hero = HEROES[Math.max(0, Math.min(HEROES.length - 1, idx))];
    if (isHeroPlayable(hero)) {
      saveData.selectedHeroId = hero.id;
      save();
      setSkin();
      refreshHeroRosterUI();
    } else {
      saveData.nextUnlockTargetHeroId = hero.id;
      save();
      refreshAllUi();
    }
    renderHeroComparison();
  }

  function buildHeroCompareCard(idx: number, containerId: string) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const h = HEROES[idx];
    const accentHex = '#' + (h.ac >>> 0).toString(16).padStart(6, '0');
    const equipped = saveData.selectedHeroId === h.id;
    const playable = isHeroPlayable(h);

    el.innerHTML = '';
    el.style.borderColor = equipped ? '#4dff88' : accentHex;

    const top = document.createElement('div');
    top.className = 'cmpHeroTop';

    const img = document.createElement('img');
    img.className = 'cmpHeroImg';
    img.alt = h.n;
    img.src = getHeroPortrait(h.n);
    img.style.borderColor = accentHex;

    const meta = document.createElement('div');
    meta.className = 'cmpHeroMeta';

    const name = document.createElement('div');
    name.className = 'cmpHeroName';
    name.textContent = h.n;

    const role = document.createElement('div');
    role.className = 'cmpHeroRole';
    role.textContent = `${h.title} · ${playable ? 'UNLOCKED' : '◈ ' + h.creditCost}`;

    const pickBtn = document.createElement('button');
    pickBtn.className = 'cb sm' + (equipped ? ' on' : '');
    pickBtn.style.marginTop = '4px';
    pickBtn.textContent = equipped ? '★ EQUIPPED' : playable ? 'SELECT HERO' : 'PIN UNLOCK';
    pickBtn.onclick = e => {
      e.stopPropagation();
      selectHeroIndex(idx);
    };

    meta.appendChild(name);
    meta.appendChild(role);
    meta.appendChild(pickBtn);
    top.appendChild(img);
    top.appendChild(meta);

    const skillBox = document.createElement('div');
    skillBox.className = 'cmpSkillBox';
    const skTitle = document.createElement('span');
    skTitle.className = 'cmpSkillTitle';
    skTitle.textContent = `KIT: ${h.kit.weaponName.toUpperCase()} · PASSIVE: ${h.kit.passiveName}`;
    const skDesc = document.createElement('div');
    skDesc.textContent =
      `Q: ${h.kit.skill1Name} (${h.kit.skill1Cd}s) · E: ${h.kit.skill2Name} (${h.kit.skill2Cd}s) · F: ${h.kit.ultName} (${h.kit.ultCd}s) — ${h.lore}`;
    skillBox.appendChild(skTitle);
    skillBox.appendChild(skDesc);

    el.appendChild(top);
    el.appendChild(skillBox);
  }

  function renderHeroComparison() {
    const selA = document.getElementById('cmpSelA') as HTMLSelectElement | null;
    const selB = document.getElementById('cmpSelB') as HTMLSelectElement | null;
    const rowsEl = document.getElementById('cmpRows');
    if (!selA || !selB || !rowsEl) return;

    if (selA.options.length !== HEROES.length) {
      selA.innerHTML = '';
      selB.innerHTML = '';
      HEROES.forEach((hero, i) => {
        const optA = document.createElement('option');
        optA.value = String(i);
        optA.textContent = `${hero.n} (${hero.title})`;
        selA.appendChild(optA);

        const optB = document.createElement('option');
        optB.value = String(i);
        optB.textContent = `${hero.n} (${hero.title})`;
        selB.appendChild(optB);
      });
    }
    selA.value = String(cmpA);
    selB.value = String(cmpB);

    buildHeroCompareCard(cmpA, 'cmpCardA');
    buildHeroCompareCard(cmpB, 'cmpCardB');

    const a = HEROES[cmpA];
    const b = HEROES[cmpB];
    const acA = '#' + (a.ac >>> 0).toString(16).padStart(6, '0');
    const acB = '#' + (b.ac >>> 0).toString(16).padStart(6, '0');

    interface CmpMetric {
      label: string;
      valA: number;
      valB: number;
      textA: string;
      textB: string;
      pctA: number;
      pctB: number;
      lowerBetter?: boolean;
      unit?: string;
    }

    const hpA = a.hp;
    const hpB = b.hp;
    const spdA = 6.2 * a.spd;
    const spdB = 6.2 * b.spd;
    const sprA = 10.4 * a.spd;
    const sprB = 10.4 * b.spd;
    const jmpA = 9.2 * a.jmp;
    const jmpB = 9.2 * b.jmp;
    const dpsA = a.kit.weaponDmg / a.kit.weaponRate;
    const dpsB = b.kit.weaponDmg / b.kit.weaponRate;

    const metrics: CmpMetric[] = [
      {
        label: 'HEALTH',
        valA: hpA,
        valB: hpB,
        textA: hpA + ' HP',
        textB: hpB + ' HP',
        pctA: (hpA / 170) * 100,
        pctB: (hpB / 170) * 100,
        unit: 'HP',
      },
      {
        label: 'WALK SPEED',
        valA: spdA,
        valB: spdB,
        textA: spdA.toFixed(1) + ' m/s',
        textB: spdB.toFixed(1) + ' m/s',
        pctA: (spdA / 8.2) * 100,
        pctB: (spdB / 8.2) * 100,
      },
      {
        label: 'SPRINT SPEED',
        valA: sprA,
        valB: sprB,
        textA: sprA.toFixed(1) + ' m/s',
        textB: sprB.toFixed(1) + ' m/s',
        pctA: (sprA / 13.5) * 100,
        pctB: (sprB / 13.5) * 100,
      },
      {
        label: 'JUMP POWER',
        valA: jmpA,
        valB: jmpB,
        textA: a.jmp.toFixed(2) + 'x',
        textB: b.jmp.toFixed(2) + 'x',
        pctA: (jmpA / 14) * 100,
        pctB: (jmpB / 14) * 100,
      },
      {
        label: 'KIT DPS',
        valA: dpsA,
        valB: dpsB,
        textA: dpsA.toFixed(1) + ' DPS',
        textB: dpsB.toFixed(1) + ' DPS',
        pctA: Math.min(100, (dpsA / 14) * 100),
        pctB: Math.min(100, (dpsB / 14) * 100),
      },
      {
        label: 'SKILL / ULT CD',
        valA: a.kit.skill1Cd + a.kit.ultCd,
        valB: b.kit.skill1Cd + b.kit.ultCd,
        textA: `${a.kit.skill1Cd}s / ${a.kit.ultCd}s`,
        textB: `${b.kit.skill1Cd}s / ${b.kit.ultCd}s`,
        pctA: 82,
        pctB: 82,
        lowerBetter: true,
        unit: 's',
      },
    ];

    rowsEl.innerHTML = '';
    metrics.forEach(m => {
      const aWins = m.lowerBetter ? m.valA < m.valB - 0.001 : m.valA > m.valB + 0.001;
      const bWins = m.lowerBetter ? m.valB < m.valA - 0.001 : m.valB > m.valA + 0.001;
      const diff = Math.abs(m.valA - m.valB);
      const diffTxt =
        m.lowerBetter
          ? '★ ' + Math.round(diff) + 's FASTER'
          : m.unit === 'HP'
            ? '★ +' + Math.round(diff) + ' HP'
            : '★ +' + diff.toFixed(1);

      const row = document.createElement('div');
      row.className = 'cmpRow';

      const top = document.createElement('div');
      top.className = 'cmpRowTop';

      const vA = document.createElement('div');
      vA.className = 'cmpValA' + (aWins ? ' win' : '');
      vA.textContent = m.textA;
      if (aWins) {
        const tag = document.createElement('span');
        tag.className = 'cmpTag';
        tag.textContent = diffTxt;
        vA.appendChild(tag);
      }

      const name = document.createElement('div');
      name.className = 'cmpStatName';
      name.textContent = m.label;

      const vB = document.createElement('div');
      vB.className = 'cmpValB' + (bWins ? ' win' : '');
      if (bWins) {
        const tag = document.createElement('span');
        tag.className = 'cmpTag';
        tag.textContent = diffTxt;
        vB.appendChild(tag);
      }
      vB.appendChild(document.createTextNode(m.textB));

      top.appendChild(vA);
      top.appendChild(name);
      top.appendChild(vB);

      const bars = document.createElement('div');
      bars.className = 'cmpBars';

      const trA = document.createElement('div');
      trA.className = 'cmpTrack cmpTrackA';
      const flA = document.createElement('div');
      flA.className = 'cmpFill';
      flA.style.width = Math.max(8, Math.min(100, m.pctA)) + '%';
      flA.style.background = aWins ? '#4dff88' : acA;
      trA.appendChild(flA);

      const trB = document.createElement('div');
      trB.className = 'cmpTrack cmpTrackB';
      const flB = document.createElement('div');
      flB.className = 'cmpFill';
      flB.style.width = Math.max(8, Math.min(100, m.pctB)) + '%';
      flB.style.background = bWins ? '#4dff88' : acB;
      trB.appendChild(flB);

      bars.appendChild(trA);
      bars.appendChild(trB);

      row.appendChild(top);
      row.appendChild(bars);
      rowsEl.appendChild(row);
    });
  }

  function openCompareModal() {
    clearInputs();
    const curIdx = Math.max(0, HEROES.findIndex(h => h.id === saveData.selectedHeroId));
    cmpA = curIdx;
    cmpB = (curIdx + 1) % HEROES.length;
    renderHeroComparison();
    showFade('cmpModal', 'block');
  }

  function closeCompareModal() {
    hideFade('cmpModal', 180);
  }

  const cmpOpenBtn = document.getElementById('cmpOpen');
  if (cmpOpenBtn) {
    cmpOpenBtn.onclick = e => {
      e.stopPropagation();
      openCompareModal();
    };
  }
  const cmpCloseBtn = document.getElementById('cmpClose');
  if (cmpCloseBtn) {
    cmpCloseBtn.onclick = e => {
      e.stopPropagation();
      closeCompareModal();
    };
  }
  const cmpSwapBtn = document.getElementById('cmpSwap');
  if (cmpSwapBtn) {
    cmpSwapBtn.onclick = e => {
      e.stopPropagation();
      const tmp = cmpA;
      cmpA = cmpB;
      cmpB = tmp;
      renderHeroComparison();
    };
  }
  const cmpPrevABtn = document.getElementById('cmpPrevA');
  const cmpNextABtn = document.getElementById('cmpNextA');
  const cmpPrevBBtn = document.getElementById('cmpPrevB');
  const cmpNextBBtn = document.getElementById('cmpNextB');
  if (cmpPrevABtn) {
    cmpPrevABtn.onclick = e => {
      e.stopPropagation();
      cmpA = (cmpA - 1 + HEROES.length) % HEROES.length;
      renderHeroComparison();
    };
  }
  if (cmpNextABtn) {
    cmpNextABtn.onclick = e => {
      e.stopPropagation();
      cmpA = (cmpA + 1) % HEROES.length;
      renderHeroComparison();
    };
  }
  if (cmpPrevBBtn) {
    cmpPrevBBtn.onclick = e => {
      e.stopPropagation();
      cmpB = (cmpB - 1 + HEROES.length) % HEROES.length;
      renderHeroComparison();
    };
  }
  if (cmpNextBBtn) {
    cmpNextBBtn.onclick = e => {
      e.stopPropagation();
      cmpB = (cmpB + 1) % HEROES.length;
      renderHeroComparison();
    };
  }
  const cmpSelAEl = document.getElementById('cmpSelA') as HTMLSelectElement | null;
  const cmpSelBEl = document.getElementById('cmpSelB') as HTMLSelectElement | null;
  if (cmpSelAEl) {
    cmpSelAEl.onclick = e => e.stopPropagation();
    cmpSelAEl.onchange = () => {
      cmpA = Math.max(0, Math.min(HEROES.length - 1, Number(cmpSelAEl.value) || 0));
      renderHeroComparison();
    };
  }
  if (cmpSelBEl) {
    cmpSelBEl.onclick = e => e.stopPropagation();
    cmpSelBEl.onchange = () => {
      cmpB = Math.max(0, Math.min(HEROES.length - 1, Number(cmpSelBEl.value) || 0));
      renderHeroComparison();
    };
  }
  const cmpModalEl = document.getElementById('cmpModal');
  if (cmpModalEl) {
    cmpModalEl.onclick = e => {
      e.stopPropagation();
      if (e.target === cmpModalEl) closeCompareModal();
    };
  }

  // Effects & Active Combat Helpers
  const bub = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 20, 14),
    new THREE.MeshBasicMaterial({color: 0x44aaff, transparent: true, opacity: 0.25, side: THREE.DoubleSide})
  );
  bub.visible = false;
  scene.add(bub);

  function ring(col: number, max: number, dur: number, y?: number) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 48),
      new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide})
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(cam.position.x, y || 0.1, cam.position.z);
    scene.add(m);
    fxs.push({m, t: 0, dur, max});
  }

  function ringAt(x: number, z: number, col: number, max: number, dur: number) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 48),
      new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide})
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.1, z);
    scene.add(m);
    fxs.push({m, t: 0, dur, max});
  }

  function flash(col: string, o: number) {
    const e = $('fx');
    e.style.transition = 'none';
    e.style.background = col;
    e.style.opacity = String(o);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (disposed) return;
        e.style.transition = 'opacity .5s';
        e.style.opacity = '0';
      })
    );
  }

  function removeEnemy(e: EnemyObj) {
    if (e.aimLn) {
      scene.remove(e.aimLn);
      disposeObj(e.aimLn);
      e.aimLn = null;
    }
    scene.remove(e.m);
    disposeObj(e.m);
    const idx = enemies.indexOf(e);
    if (idx !== -1) enemies.splice(idx, 1);
  }

  function removeRemoteAvatar(id: string) {
    const av = remoteAvatars.get(id);
    if (!av) return;
    scene.remove(av.m);
    disposeObj(av.m);
    remoteAvatars.delete(id);
  }

  function clearAllEntities() {
    enemies.slice().forEach(removeEnemy);
    enemies = [];
    targets.forEach(t => {
      scene.remove(t.m);
      disposeObj(t.m);
    });
    targets.length = 0;
    bots.forEach(b => {
      scene.remove(b.m);
      disposeObj(b.m);
    });
    bots.length = 0;
    tracers.forEach(tr => {
      scene.remove(tr.ln);
      disposeObj(tr.ln);
    });
    tracers.length = 0;
    fxs.forEach(fx => {
      scene.remove(fx.m);
      disposeObj(fx.m);
    });
    fxs.length = 0;
    bolts.forEach(b => {
      scene.remove(b.m);
      disposeObj(b.m);
    });
    bolts.length = 0;
    turrets.forEach(t => {
      scene.remove(t.m);
      disposeObj(t.m);
    });
    turrets.length = 0;
    mines.forEach(mn => {
      scene.remove(mn.m);
      disposeObj(mn.m);
    });
    mines.length = 0;
    Array.from(remoteAvatars.keys()).forEach(removeRemoteAvatar);
    latestRemotePlayers = [];
  }

  function awardElim(isBot: boolean, bossBonus = false, gunKind = false) {
    kills++;
    const mKey = (mode === 'story' || mode === 'waves' || mode === 'ffa' || mode === 'hunt' || mode === 'dom4' || mode === 'dom5') ? mode : 'waves';
    recordKill(mKey);
    if (saveData.equippedRelic === 'vamp') {
      hp = Math.min(mhp(), hp + 5);
    }
    score += isBot ? 1 : bossBonus ? 200 : 10 * wave;
    gain(isBot ? 2 : bossBonus ? 25 : gunKind ? 2 : 1);
  }

  function aoeDamage(cx: number, cz: number, radius: number, dmgEnemy: number, dmgBot: number, pullIn = 0, chillSec = 0) {
    for (const e of enemies.slice()) {
      const dx = e.m.position.x - cx;
      const dz = e.m.position.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        if (pullIn !== 0 && d > 0.5) {
          const factor = pullIn / d;
          e.m.position.x = Math.max(-38, Math.min(38, e.m.position.x - dx * factor));
          e.m.position.z = Math.max(-38, Math.min(38, e.m.position.z - dz * factor));
          resolve(e.m.position, e.boss ? 1.2 : 0.6);
        }
        if (chillSec > 0) e.chillT = Math.max(e.chillT || 0, chillSec);
        e.hp -= dmgEnemy;
        if (mode === 'story' && chap === 1 && ti < TS.length - 1 && e.hp < 1) e.hp = 1;
        if (e.hp <= 0) {
          removeEnemy(e);
          awardElim(false, !!e.boss, e.kind === 'gun');
        }
      }
    }
    for (const b of bots) {
      const dx = b.m.position.x - cx;
      const dz = b.m.position.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < radius && (b.team === 'ffa' || b.team !== myTeam)) {
        if (pullIn !== 0 && d > 0.5) {
          const factor = pullIn / d;
          b.m.position.x = Math.max(-38, Math.min(38, b.m.position.x - dx * factor));
          b.m.position.z = Math.max(-38, Math.min(38, b.m.position.z - dz * factor));
          resolve(b.m.position, 0.6);
        }
        if (chillSec > 0) b.chillT = Math.max(b.chillT || 0, chillSec);
        b.hp -= dmgBot;
        if (b.hp <= 0) {
          awardElim(true);
          b.hp = 100;
          place(b);
        }
      }
    }
    if (mp.connected) {
      remoteAvatars.forEach(r => {
        if (r.team !== 'ffa' && r.team === myTeam) return;
        const d = Math.hypot(r.m.position.x - cx, r.m.position.z - cz);
        if (d < radius) {
          mp.sendHit(r.id, dmgBot);
        }
      });
    }
  }

  function dash(dist = 7) {
    const p = cam.position;
    const cl = (v: number) => Math.max(-38, Math.min(38, v));
    p.x = cl(p.x - Math.sin(yaw) * dist);
    p.z = cl(p.z - Math.cos(yaw) * dist);
    resolve(p, 0.5);
    sfx(250, 0.15, 'triangle', 0.1);
  }

  function annihilate(range = 20, coneCos = 0.6) {
    const p = cam.position;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const hit = (x: number, z: number) => {
      const dx = x - p.x;
      const dz = z - p.z;
      const d = Math.hypot(dx, dz);
      return d > 0 && d < range && (dx * fx + dz * fz) / d > Math.cos(coneCos);
    };
    for (const e of enemies.slice()) {
      if (hit(e.m.position.x, e.m.position.z)) {
        if (mode === 'story' && chap === 1 && ti < TS.length - 1) {
          e.hp = Math.max(1, e.hp - 5);
        } else {
          removeEnemy(e);
          awardElim(false, !!e.boss, e.kind === 'gun');
        }
      }
    }
    for (const b of bots) {
      if ((b.team === 'ffa' || b.team !== myTeam) && hit(b.m.position.x, b.m.position.z)) {
        awardElim(true);
        b.hp = 100;
        place(b);
      }
    }
    for (const t of targets) {
      if (hit(t.m.position.x, t.m.position.z)) {
        hits++;
        getStats().totalHits++;
        score++;
        tele(t);
      }
    }
    if (mp.connected) {
      remoteAvatars.forEach(r => {
        if ((r.team === 'ffa' || r.team !== myTeam) && hit(r.m.position.x, r.m.position.z)) {
          mp.sendHit(r.id, 85);
        }
      });
    }
    sfx(60, 0.6, 'sawtooth', 0.25);
  }

  function cdFactor(): number {
    return saveData.equippedRelic === 'chrono' ? 0.85 : 1;
  }

  function spawnPlayerBolt(dmg: number, col: number, speed: number, spread = 0, isArrow = false, pierce = 1) {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(cam.quaternion);
    if (spread > 0) {
      dir.x += (Math.random() - 0.5) * spread;
      dir.y += (Math.random() - 0.5) * spread * 0.5;
      dir.z += (Math.random() - 0.5) * spread;
      dir.normalize();
    }
    const pos = cam.position.clone().addScaledVector(dir, 0.8);
    pos.y -= 0.14;
    const m = createBoltMesh(col, isArrow);
    m.position.copy(pos);
    m.lookAt(pos.clone().add(dir));
    scene.add(m);
    bolts.push({
      m,
      pos,
      vel: dir.multiplyScalar(speed),
      life: 2.2,
      dmg,
      col,
      pierce,
      fromPlayer: true,
      hitSet: new Set(),
    });
  }

  function useAb() {
    if (state !== 'play' || abCd > 0) return;
    tutUsedSkill = true;
    const hero = curHero();
    abCd = hero.kit.skill1Cd * cdFactor();
    const p = cam.position;
    const acCol = curC().ac || 0x6af0ff;

    switch (hero.id) {
      case 'rex':
        shield = 3;
        flash('#44aaff', 0.35);
        ring(0x44aaff, 2.5, 0.5);
        sfx(220, 0.25, 'triangle', 0.1);
        break;
      case 'kai':
        dash(8.5);
        flash('#ffd24a', 0.3);
        kick = 1;
        ring(0xffd24a, 2.5, 0.35);
        break;
      case 'milo': {
        // Stationary ground Arc Turret (NO flying pets/drones)
        if (turrets.length >= 2) {
          const old = turrets.shift()!;
          scene.remove(old.m);
          disposeObj(old.m);
        }
        const tx = Math.max(-36, Math.min(36, p.x - Math.sin(yaw) * 1.6));
        const tz = Math.max(-36, Math.min(36, p.z - Math.cos(yaw) * 1.6));
        const m = createArcTurretMesh(acCol);
        m.position.set(tx, 0, tz);
        resolve(m.position, 0.5);
        scene.add(m);
        turrets.push({m, pos: m.position.clone(), life: 12, cd: 0.4, team: myTeam, dmg: 18});
        flash('#3be8ff', 0.26);
        ringAt(tx, tz, acCol, 3, 0.4);
        sfx(420, 0.16, 'square', 0.08);
        break;
      }
      case 'nova':
        annihilate(11, 0.55);
        flash('#ff9a2e', 0.35);
        ring(0xff9a2e, 5, 0.4);
        break;
      case 'luna':
        hp = Math.min(mhp(), hp + 40);
        phantomSpdT = Math.max(phantomSpdT, 2.2);
        flash('#3dff88', 0.35);
        ring(0x3dff88, 2.4, 0.6);
        sfx(680, 0.2, 'sine', 0.1);
        break;
      case 'vex':
        dash(9.0);
        phantomSpdT = Math.max(phantomSpdT, 2.0);
        aoeDamage(cam.position.x, cam.position.z, 5.5, 2.5, 38);
        flash('#ff38a8', 0.3);
        kick = 0.8;
        ring(0xff38a8, 3.2, 0.35);
        break;
      case 'atlas':
        aoeDamage(p.x, p.z, 11, 3, 45, 2.4, 1.5);
        flash('#ffb020', 0.4);
        kick = 1;
        ring(0xffb020, 11, 0.55);
        sfx(90, 0.35, 'sawtooth', 0.16);
        break;
      case 'zephyr':
        dash(8.5);
        phantomSpdT = Math.max(phantomSpdT, 3.0);
        flash('#4dffb8', 0.3);
        ring(0x4dffb8, 3.5, 0.45);
        break;
      case 'lyra':
        aoeDamage(p.x, p.z, 9.5, 2.5, 36);
        ammo = MAG;
        reloadT = 0;
        flash('#f6d860', 0.35);
        ring(0xf6d860, 8, 0.45);
        sfx(820, 0.16, 'triangle', 0.08);
        break;
      case 'freya':
        dash(7.5);
        aoeDamage(cam.position.x, cam.position.z, 8.5, 3, 44, 0, 3.2);
        flash('#8ce6ff', 0.36);
        ring(0x8ce6ff, 8, 0.55);
        sfx(240, 0.28, 'triangle', 0.12);
        break;
      default: // void
        annihilate(15, 0.65);
        flash('#7a2bff', 0.45);
        kick = 0.9;
        ring(0x9a5aff, 6.5, 0.5);
        break;
    }
  }

  function useSkill2() {
    if (state !== 'play' || skill2Cd > 0) return;
    const hero = curHero();
    skill2Cd = hero.kit.skill2Cd * cdFactor();
    const p = cam.position;
    const acCol = curC().ac || 0x6af0ff;

    switch (hero.id) {
      case 'rex':
        hp = Math.min(mhp(), hp + 20);
        aoeDamage(p.x, p.z, 9, 3, 45, -2.5);
        flash('#ffb020', 0.35);
        ring(0xffb020, 9, 0.45);
        sfx(85, 0.35, 'sawtooth', 0.15);
        break;
      case 'kai':
        rapid = Math.max(rapid, 3.0);
        aoeDamage(p.x, p.z, 7, 2.2, 35);
        flash('#ffd24a', 0.3);
        ring(0xffd24a, 6.5, 0.4);
        break;
      case 'milo': {
        // Stationary ground Gravity Mine (NO flying pets/drones)
        if (mines.length >= 3) {
          const old = mines.shift()!;
          scene.remove(old.m);
          disposeObj(old.m);
        }
        const mx = Math.max(-36, Math.min(36, p.x - Math.sin(yaw) * 1.8));
        const mz = Math.max(-36, Math.min(36, p.z - Math.cos(yaw) * 1.8));
        const m = createGravityMineMesh(acCol);
        m.position.set(mx, 0, mz);
        resolve(m.position, 0.5);
        scene.add(m);
        mines.push({m, pos: m.position.clone(), life: 16, triggered: false, team: myTeam, radius: 6.5});
        ringAt(mx, mz, 0xb47bff, 4.5, 0.4);
        sfx(320, 0.14, 'sine', 0.08);
        break;
      }
      case 'nova':
        rapid = Math.max(rapid, 4.0);
        flash('#ff9a2e', 0.32);
        ring(0xff9a2e, 4, 0.4);
        sfx(520, 0.15, 'triangle', 0.08);
        break;
      case 'luna':
        slow = Math.max(slow, 3.0);
        aoeDamage(p.x, p.z, 12, 1.5, 24, 0, 3.0);
        flash('#6a5cff', 0.38);
        ring(0x6af0ff, 12, 0.8);
        sfx(380, 0.25, 'sine', 0.1);
        break;
      case 'vex':
        for (let k = -1; k <= 1; k++) {
          spawnPlayerBolt(2.6, 0xff38a8, 56, 0.03 * Math.abs(k), false, 2);
        }
        flash('#ff38a8', 0.24);
        sfx(680, 0.09, 'triangle', 0.09);
        break;
      case 'atlas':
        shield = Math.max(shield, 2.5);
        aoeDamage(p.x, p.z, 7.5, 2, 32, -1.8);
        flash('#44aaff', 0.32);
        ring(0xffb020, 6.5, 0.5);
        break;
      case 'zephyr':
        for (let i = 0; i < 5; i++) {
          spawnPlayerBolt(2.2, 0x4dffb8, 62, 0.08, true, 2);
        }
        flash('#4dffb8', 0.24);
        sfx(720, 0.1, 'triangle', 0.08);
        break;
      case 'lyra':
        hp = Math.min(mhp(), hp + 22);
        rapid = Math.max(rapid, 2.5);
        flash('#fff0a0', 0.3);
        ring(0xf6d860, 4.5, 0.5);
        sfx(780, 0.15, 'sine', 0.08);
        break;
      case 'freya':
        spawnPlayerBolt(4.6, 0x99f0ff, 68, 0, false, 3);
        flash('#99f0ff', 0.26);
        sfx(480, 0.14, 'triangle', 0.1);
        break;
      default: // void Phase Shift
        dash(9.5);
        shield = Math.max(shield, 1.2);
        flash('#7a2bff', 0.38);
        ring(0xb47bff, 4, 0.45);
        break;
    }
  }

  function useUlt() {
    if (state !== 'play' || ultCd > 0) return;
    const hero = curHero();
    ultCd = hero.kit.ultCd * cdFactor();
    const mastered = !!saveData.heroMasteredToggle[hero.id];
    const p = cam.position;
    const dmgScale = mastered ? 1.35 : 1;

    switch (hero.id) {
      case 'vex':
        stealthT = mastered ? 5.5 : 4.0;
        phantomSpdT = Math.max(phantomSpdT, 4.0);
        aoeDamage(p.x, p.z, mastered ? 13 : 9, 4 * dmgScale, 60 * dmgScale);
        flash('#1e0628', 0.5);
        ring(0xff38a8, 12, 0.65);
        break;
      case 'luna':
        hp = mhp();
        slow = Math.max(slow, mastered ? 5.5 : 4.0);
        aoeDamage(p.x, p.z, 15, 3 * dmgScale, 45 * dmgScale, 0, 4.0);
        flash('#3dff88', 0.45);
        ring(0x6af0ff, 15, 1.0);
        break;
      case 'nova':
        annihilate(mastered ? 28 : 22, 0.7);
        rapid = Math.max(rapid, 4.0);
        flash('#ff7b00', 0.5);
        kick = 1.1;
        ring(0xff9a2e, 14, 0.7);
        break;
      case 'milo':
        rapid = Math.max(rapid, mastered ? 7.0 : 5.5);
        shield = Math.max(shield, 3.0);
        turrets.forEach(t => (t.life += 8));
        flash('#3be8ff', 0.42);
        ring(0x3be8ff, 10, 0.65);
        break;
      case 'kai':
        dash(8.0);
        aoeDamage(cam.position.x, cam.position.z, mastered ? 14 : 11, 5 * dmgScale, 75 * dmgScale);
        flash('#ffd24a', 0.48);
        kick = 1.0;
        ring(0xffd24a, 12, 0.6);
        break;
      case 'rex':
        hp = Math.min(mhp(), hp + 50);
        shield = Math.max(shield, mastered ? 5.0 : 3.5);
        aoeDamage(p.x, p.z, mastered ? 15 : 12, 5 * dmgScale, 80 * dmgScale, -2.5);
        flash('#ffb020', 0.48);
        kick = 1.2;
        ring(0xffb020, 14, 0.7);
        break;
      case 'atlas':
        aoeDamage(p.x, p.z, mastered ? 16 : 13, 6 * dmgScale, 85 * dmgScale, 4.0, 2.8);
        flash('#ff9a2e', 0.5);
        kick = 1.2;
        ring(0xffb020, 15, 0.8);
        break;
      case 'zephyr':
        phantomSpdT = Math.max(phantomSpdT, 5.0);
        aoeDamage(p.x, p.z, mastered ? 15 : 12, 4.5 * dmgScale, 68 * dmgScale, 3.2);
        flash('#4dffb8', 0.42);
        ring(0x4dffb8, 13, 0.75);
        break;
      case 'lyra':
        hp = Math.min(mhp(), hp + 45);
        annihilate(mastered ? 26 : 20, 0.8);
        flash('#fff4a8', 0.5);
        ring(0xf6d860, 14, 0.7);
        break;
      case 'freya':
        slow = Math.max(slow, mastered ? 6.0 : 4.5);
        aoeDamage(p.x, p.z, mastered ? 16 : 13, 5 * dmgScale, 72 * dmgScale, 0, 5.0);
        flash('#99f0ff', 0.48);
        ring(0x99f0ff, 15, 0.9);
        break;
      default: // void
        annihilate(mastered ? 30 : 24, 0.85);
        flash('#1a0033', 0.65);
        kick = 1.2;
        ring(0x9a5aff, 16, 0.8);
        break;
    }
    sfx(68, 0.55, 'sawtooth', 0.22);
  }

  function puff() {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 6, 5),
      new THREE.MeshBasicMaterial({color: 0xbba88a, transparent: true, opacity: 0.7})
    );
    m.position.set(
      cam.position.x + (Math.random() - 0.5) * 0.4,
      0.15,
      cam.position.z + (Math.random() - 0.5) * 0.4
    );
    scene.add(m);
    fxs.push({m, t: 0, dur: 0.45, max: 3.5});
  }

  // Real-Time WebSocket Multiplayer Client
  function syncRemoteAvatarMeshes(players: RemotePlayerState[]) {
    const seen = new Set<string>();
    for (const r of players) {
      if (r.id === mp.myId) continue;
      seen.add(r.id);
      let av = remoteAvatars.get(r.id);
      if (!av || av.heroId !== r.heroId || av.skinIdx !== r.skinIdx || av.chromaIdx !== r.chromaIdx) {
        if (av) removeRemoteAvatar(r.id);
        const hero = HEROES.find(h => h.id === r.heroId) || HEROES[0];
        const spec = curC(hero, r.skinIdx, r.chromaIdx);
        const m = buildHeroAvatar(spec, {h: 0, b: 0, l: 0, s: 0});
        const plate = createNameplateSprite(r.name, r.team, r.hp / Math.max(1, r.maxHp));
        plate.position.set(0, 2.45, 0);
        m.add(plate);
        m.position.set(r.x, 0, r.z);
        scene.add(m);
        av = {
          id: r.id,
          m,
          plate,
          heroId: r.heroId,
          skinIdx: r.skinIdx,
          chromaIdx: r.chromaIdx,
          team: r.team,
          targetPos: new THREE.Vector3(r.x, 0, r.z),
          targetYaw: r.yaw,
          hp: r.hp,
          maxHp: r.maxHp,
          name: r.name,
        };
        m.traverse(o => {
          o.userData.remoteId = r.id;
        });
        remoteAvatars.set(r.id, av);
      } else {
        av.targetPos.set(r.x, Math.max(0, r.y - 1.7), r.z);
        av.targetYaw = r.yaw;
        av.team = r.team;
        if (av.hp !== r.hp || av.maxHp !== r.maxHp || av.name !== r.name) {
          av.hp = r.hp;
          av.maxHp = r.maxHp;
          av.name = r.name;
          av.plate.userData.team = r.team;
          updateNameplateSprite(av.plate, r.name, r.hp / Math.max(1, r.maxHp));
        }
        av.m.visible = !r.stealth;
        av.m.userData.spr = !!r.spr;
        av.m.userData.sl = !!r.sl;
        av.m.userData.air = !!r.air;
      }
    }
    for (const id of Array.from(remoteAvatars.keys())) {
      if (!seen.has(id)) removeRemoteAvatar(id);
    }
  }

  function applyCrystalStates(list: CrystalServerState[]) {
    if (!list.length) return;
    list.forEach(srv => {
      const node = crystalNodes.find(n => n.def.id === srv.id);
      if (node) node.state = {...srv};
    });
    const centerC = crystalNodes.find(n => n.def.id === 'C');
    const bridgeOpen = mode === 'hunt' || (!!centerC && centerC.state.owner !== 'neutral');
    bridgeNodes.forEach(b => {
      b.unlocked = bridgeOpen;
      const mat = b.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = bridgeOpen ? 0.65 : 0.16;
      mat.emissiveIntensity = bridgeOpen ? 1.1 : 0.3;
    });
    syncCrystalHud();
  }

  function isCrystalMode(m: GameMode = mode): boolean {
    return m === 'hunt' || m === 'dom4' || m === 'dom5';
  }

  function syncModeWorldObjects() {
    const show = isCrystalMode();
    crystalNodes.forEach(n => {
      n.group.visible = show && n.state.active;
    });
    bridgeNodes.forEach(b => {
      b.mesh.visible = show;
    });
    syncCrystalHud();
  }

  function syncCrystalHud() {
    const hudEl = document.getElementById('crystalHud');
    const voidEl = document.getElementById('cVoidScore');
    const novaEl = document.getElementById('cNovaScore');
    const dotsEl = document.getElementById('cDots');
    const timerEl = document.getElementById('cTimer');
    if (!hudEl || !voidEl || !novaEl || !dotsEl || !timerEl) return;

    const showHud = isCrystalMode();
    hudEl.style.display = showHud && state === 'play' ? 'flex' : 'none';
    if (!showHud) return;

    voidEl.textContent = mode === 'hunt' ? `CRYSTALS ${mpScoreVoid}` : `VOID ${mpScoreVoid}`;
    novaEl.textContent = mode === 'hunt' ? `GOAL 10` : `NOVA ${mpScoreNova}`;
    dotsEl.innerHTML = crystalNodes
      .map(n => {
        const cls = n.state.gold ? 'gold' : n.state.owner;
        return `<span class="cDot ${cls}" style="opacity:${n.state.active ? 1 : 0.25}">${n.def.id}</span>`;
      })
      .join('');
    timerEl.textContent =
      mode === 'dom4' && mpRelocateIn !== undefined
        ? `RELOCATE ${mpRelocateIn}s`
        : mode === 'dom5'
          ? 'ESCALATION 5v5'
          : 'ARTIFACT HUNT';
  }

  const mp = new MultiplayerClient({
    onWelcome: (_id, team, players, crystals, sv, sn) => {
      myTeam = team;
      mpScoreVoid = sv;
      mpScoreNova = sn;
      latestRemotePlayers = players;
      if (crystals.length) applyCrystalStates(crystals);
      syncCrystalHud();
    },
    onPlayersUpdate: players => {
      latestRemotePlayers = players;
    },
    onShootFx: (fromId, ax, ay, az, bx, by, bz, col, isBolt) => {
      if (fromId === mp.myId) return;
      const A = new THREE.Vector3(ax, ay, az);
      const B = new THREE.Vector3(bx, by, bz);
      if (isBolt) {
        const dir = B.clone().sub(A).normalize();
        const m = createBoltMesh(col, true);
        m.position.copy(A);
        m.lookAt(B);
        scene.add(m);
        bolts.push({m, pos: A, vel: dir.multiplyScalar(58), life: 1.4, dmg: 0, col, pierce: 1, fromPlayer: false, hitSet: new Set()});
      } else {
        addTr(A, B, col);
      }
    },
    onDamage: (_fromId, _fromName, amount) => {
      if (state !== 'play') return;
      if (shield <= 0) hp -= amount;
      hurtT = 0.25;
      $('dm').style.opacity = '0.8';
      sfx(100, 0.15, 'sawtooth', 0.1);
    },
    onKillEvent: (killer, victim) => {
      pushQuickChatFeed('⚡ ELIM', `${killer} eliminated ${victim}`, 0xff5a4d);
    },
    onCrystalSync: (crystals, sv, sn, relocateIn) => {
      const prevSv = mpScoreVoid;
      mpScoreVoid = sv;
      mpScoreNova = sn;
      mpRelocateIn = relocateIn;
      applyCrystalStates(crystals);
      if (mode === 'hunt' && sv > prevSv && state === 'play') {
        const delta = sv - prevSv;
        getStats().crystalsCaptured += delta;
        const cbBounty = saveData.bounties.find(b => b.id === 'b_crystals');
        if (cbBounty && !cbBounty.claimed) {
          cbBounty.progress = Math.min(cbBounty.target, cbBounty.progress + delta);
        }
        score += 50 * delta;
        sfx(920, 0.18, 'triangle', 0.09);
        pushQuickChatFeed('◆ ARTIFACT', `Artifact Captured (${sv}/10)`, 0xffd24a);
      }
    },
    onQuickChat: (sender, text, col) => {
      pushQuickChatFeed(sender, text, col);
    },
    onStatus: (connected, text) => {
      const badge = document.getElementById('mpStatusBadge');
      if (!badge) return;
      badge.textContent = text;
      badge.style.borderColor = connected ? '#4dff88' : '#6af0ff';
      badge.style.color = connected ? '#4dff88' : '#d8e4ff';
    },
  });

  function setSkin() {
    if (me) {
      scene.remove(me);
      disposeObj(me);
    }
    const hero = curHero();
    const c = curC(hero);
    me = buildHeroAvatar(c, acc);
    scene.add(me);

    const gunCol = saveData.weaponGlowSync ? c.gl || c.ac : WPN[saveData.equippedWeapon]?.n === 'Sniper' ? 0x2a3140 : 0x55606f;
    const gunMat = gun.material as THREE.MeshStandardMaterial;
    gunMat.color.setHex(gunCol);
    gunMat.emissive.setHex(saveData.weaponGlowSync ? c.gl || c.ac : 0);
    gunMat.emissiveIntensity = saveData.weaponGlowSync ? 0.35 : 0;

    const portrait = getHeroPortrait(hero.n);
    if (portrait) {
      ($('art') as HTMLImageElement).src = portrait;
      $('art').style.display = 'block';
      ($('pt') as HTMLImageElement).src = portrait;
      $('pt').style.display = 'block';
    }
    const stanceWeapon = isDualStance() ? hero.kit.weaponName : WP().n;
    $('cd').textContent =
      `${hero.n} — ${hero.title} (${hero.hp} HP · ${stanceWeapon})\n` +
      `Passive: ${hero.kit.passiveName} · Q: ${hero.kit.skill1Name} (3s) · E: ${hero.kit.skill2Name} (3s) · F: ${hero.kit.ultName} (20s)\n` +
      hero.lore;
  }

  function buildCyberBuilding(b: BuildingDef, q: MapDef) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    if (b.rotY) g.rotation.y = b.rotY;

    const trimHex = b.trim ?? q.trim;
    const baseMat = new THREE.MeshStandardMaterial({color: q.wl, roughness: 0.72, metalness: 0.25});
    const upperMat = new THREE.MeshStandardMaterial({color: q.ob, roughness: 0.55, metalness: 0.35});
    const darkMat = new THREE.MeshStandardMaterial({color: 0x0d1322, roughness: 0.4, metalness: 0.5});
    const glowMat = new THREE.MeshStandardMaterial({
      color: trimHex,
      emissive: trimHex,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.2,
    });

    if (b.kind === 'tower') {
      const h1 = b.h * 0.45;
      const h2 = b.h * 0.38;
      const h3 = b.h * 0.17;

      // Ground story tier
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(b.w, h1, b.d), baseMat);
      tier1.position.y = h1 / 2;
      g.add(tier1);

      // Mid recessed story
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.78, h2, b.d * 0.78), upperMat);
      tier2.position.y = h1 + h2 / 2;
      g.add(tier2);

      // Upper crown + overhanging lit roof slab
      const tier3 = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.6, h3, b.d * 0.6), darkMat);
      tier3.position.y = h1 + h2 + h3 / 2;
      g.add(tier3);

      const roofRim = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.86, 0.32, b.d * 0.86), glowMat);
      roofRim.position.y = h1 + h2 + h3 + 0.18;
      g.add(roofRim);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.7, 0.22, b.d * 0.7), darkMat);
      roofCap.position.y = h1 + h2 + h3 + 0.46;
      g.add(roofCap);

      // Horizontal glowing story band between tier 1 & tier 2 (offset clear of faces)
      const midBand = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.82, 0.22, b.d * 0.82), glowMat);
      midBand.position.y = h1 + 0.14;
      g.add(midBand);

      // Lit vertical corner fins on tier 1
      const corners = [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ];
      corners.forEach(([sx, sz]) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, h1 + h2 * 0.85, 0.24), glowMat);
        fin.position.set(sx * (b.w * 0.49), (h1 + h2 * 0.85) / 2, sz * (b.d * 0.49));
        g.add(fin);
      });

      obs.push({x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2});
    } else if (b.kind === 'arch') {
      const pierW = Math.min(2.1, b.w * 0.22);
      const spanOffset = b.w / 2 - pierW / 2;
      const pierH = b.h - 1.35;

      [-1, 1].forEach(side => {
        const px = side * spanOffset;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, b.d), baseMat);
        pier.position.set(px, pierH / 2, 0);
        g.add(pier);

        const trimCol = new THREE.Mesh(new THREE.BoxGeometry(0.22, pierH - 0.3, b.d + 0.12), glowMat);
        trimCol.position.set(px - side * (pierW * 0.44), pierH / 2, 0);
        g.add(trimCol);

        // Register ONLY the solid side columns as movement/collision boxes so players run freely under the arch
        const rotated = Math.abs(Math.sin(b.rotY || 0)) > 0.7;
        const worldX = b.x + (rotated ? 0 : px);
        const worldZ = b.z + (rotated ? -px : 0);
        obs.push({
          x: worldX,
          z: worldZ,
          hw: (rotated ? b.d : pierW) / 2,
          hd: (rotated ? pierW : b.d) / 2,
        });
      });

      // Elevated arch lintel beam & lit roof strip
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 1.35, b.d + 0.3), upperMat);
      lintel.position.y = pierH + 0.68;
      g.add(lintel);

      const archGlow = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.26, b.d + 0.42), glowMat);
      archGlow.position.y = pierH + 1.5;
      g.add(archGlow);
    } else {
      // Pavilion: armored bunker core + lit overhanging canopy roof
      const bodyH = b.h * 0.68;
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, bodyH, b.d), baseMat);
      body.position.y = bodyH / 2;
      g.add(body);

      const winBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.1, 0.28, b.d + 0.1), glowMat);
      winBand.position.y = bodyH * 0.72;
      g.add(winBand);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.72, b.h * 0.18, b.d * 0.72), upperMat);
      neck.position.y = bodyH + b.h * 0.09;
      g.add(neck);

      const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.24, 0.34, b.d * 1.24), darkMat);
      roofPlate.position.y = bodyH + b.h * 0.18 + 0.2;
      g.add(roofPlate);

      const roofGlow = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.28, 0.16, b.d * 1.28), glowMat);
      roofGlow.position.y = bodyH + b.h * 0.18 + 0.46;
      g.add(roofGlow);

      obs.push({x: b.x, z: b.z, hw: b.w / 2, hd: b.d / 2});
    }

    scene.add(g);
    solids.push(g);
  }

  function buildMap(i: number) {
    mapI = Math.max(0, Math.min(MAPS.length - 1, i));
    const q = MAPS[mapI];
    solids.forEach(o => {
      scene.remove(o);
      disposeObj(o);
    });
    solids.length = 0;
    obs.length = 0;
    crystalNodes.forEach(n => {
      scene.remove(n.group);
      disposeObj(n.group);
    });
    crystalNodes.length = 0;
    bridgeNodes.forEach(b => {
      scene.remove(b.mesh);
      disposeObj(b.mesh);
    });
    bridgeNodes.length = 0;

    scene.background = new THREE.Color(q.bg);
    (scene.fog as THREE.Fog).color.setHex(q.bg);
    (fl.material as THREE.MeshStandardMaterial).color.setHex(q.fl);
    box(0, -40, 80, 6, 1, q.wl);
    box(0, 40, 80, 6, 1, q.wl);
    box(-40, 0, 1, 6, 80, q.wl);
    box(40, 0, 1, 6, 80, q.wl);
    q.L.forEach(a => box(a[0], a[1], a[2], a[3], a[4], q.ob));
    if (q.buildings) {
      q.buildings.forEach(b => buildCyberBuilding(b, q));
    }

    // Glowing Mazean energy trim rails around arena floor
    const trimMat = new THREE.MeshBasicMaterial({color: q.trim, transparent: true, opacity: 0.55});
    [
      [0, -39.3, 78, 0.08, 0.16],
      [0, 39.3, 78, 0.08, 0.16],
      [-39.3, 0, 0.16, 0.08, 78],
      [39.3, 0, 0.16, 0.08, 78],
    ].forEach(([tx, tz, tw, th, td]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), trimMat);
      m.position.set(tx, th / 2, tz);
      scene.add(m);
      solids.push(m);
    });

    q.crystals.forEach((cDef, idx) => {
      const initState: CrystalServerState = {
        id: cDef.id,
        owner: 'neutral',
        progress: 0,
        gold: idx === 2,
        x: cDef.x,
        z: cDef.z,
        active: true,
      };
      const node = createCrystalNode(cDef, initState);
      scene.add(node.group);
      crystalNodes.push(node);
    });

    q.bridges.forEach(bDef => {
      const bNode = createBridgeNode(bDef);
      scene.add(bNode.mesh);
      bridgeNodes.push(bNode);
    });

    const mapBtn = document.getElementById('mapb');
    if (mapBtn) mapBtn.textContent = '🗺️ Map: ' + q.n;
    syncModeWorldObjects();
  }
  buildMap(0);

  function mapCards() {
    const el = $('maps');
    const hx = (n: number) => '#' + n.toString(16).padStart(6, '0');
    const showDots = isCrystalMode();
    el.innerHTML = '';
    MAPS.forEach((q, i) => {
      const d = document.createElement('div');
      d.className = 'mc' + (i === mapI ? ' on' : '');
      const bldSvg = (q.buildings || [])
        .map(b => {
          const rot = Math.abs(Math.sin(b.rotY || 0)) > 0.7;
          const bw = rot ? b.d : b.w;
          const bd = rot ? b.w : b.d;
          return (
            '<rect x="' +
            (b.x + 40 - bw / 2) +
            '" y="' +
            (b.z + 40 - bd / 2) +
            '" width="' +
            bw +
            '" height="' +
            bd +
            '" fill="' +
            (b.kind === 'arch' ? 'none' : hx(q.trim)) +
            '" stroke="' +
            hx(q.trim) +
            '" stroke-width="0.9" opacity="0.65"/>'
          );
        })
        .join('');
      const crystalSvg = showDots
        ? q.crystals
            .map(
              c =>
                '<circle cx="' +
                (c.x + 40) +
                '" cy="' +
                (c.z + 40) +
                '" r="2.2" fill="' +
                (c.id === 'C' ? '#ffd24a' : '#6af0ff') +
                '"/>'
            )
            .join('')
        : '';
      d.innerHTML =
        '<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="' +
        hx(q.bg) +
        '"/><rect x="1" y="1" width="78" height="78" fill="' +
        hx(q.fl) +
        '" stroke="' +
        hx(q.trim) +
        '" stroke-width="2"/><g fill="' +
        hx(q.ob) +
        '">' +
        q.L.map(
          a =>
            '<rect x="' +
            (a[0] + 40 - a[2] / 2) +
            '" y="' +
            (a[1] + 40 - a[4] / 2) +
            '" width="' +
            a[2] +
            '" height="' +
            a[4] +
            '"/>'
        ).join('') +
        '</g>' +
        bldSvg +
        crystalSvg +
        '</svg><b>' +
        q.n +
        '</b>';
      d.onclick = e => {
        e.stopPropagation();
        buildMap(i);
        mapCards();
      };
      el.appendChild(d);
    });
  }
  mapCards();

  $('mapb').onclick = e => {
    e.stopPropagation();
    const m = $('maps');
    m.style.display = m.style.display === 'flex' ? 'none' : 'flex';
  };

  // Quality presets
  const QS = {
    potato: {pr: 0.35, sh: 0, far: 28},
    low: {pr: 0.6, sh: 0, far: 45},
    med: {pr: 1, sh: 0, far: 65},
    high: {pr: Math.min(devicePixelRatio, 1.5), sh: 1, far: 85},
    legacy: {pr: Math.min(devicePixelRatio, 2), sh: 1, far: 110},
  };

  function setQ(k: keyof typeof QS) {
    qk = k;
    saveData.settings.quality = k;
    const q = QS[k];
    ren.setPixelRatio(q.pr);
    ren.setSize(innerWidth, innerHeight);
    ren.shadowMap.enabled = !!q.sh;
    ren.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = !!q.sh;
    sun.position.set(15, 30, 10);
    sun.shadow.bias = -0.0005;
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    const m = k === 'legacy' ? 2048 : 1024;
    sun.shadow.mapSize.set(m, m);
    const c = sun.shadow.camera;
    c.left = -45;
    c.right = 45;
    c.top = 45;
    c.bottom = -45;
    c.near = 1;
    c.far = 90;
    c.updateProjectionMatrix();
    (scene.fog as THREE.Fog).far = q.far;
    cam.far = q.far + 15;
    cam.updateProjectionMatrix();
    ren.toneMapping = THREE.ACESFilmicToneMapping;
    scene.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach(mt => (mt.needsUpdate = true));
        else mesh.material.needsUpdate = true;
      }
    });
    fl.receiveShadow = true;
    sht = 9;
  }

  function grp(sel: string, fn: (b: HTMLElement) => void) {
    document.querySelectorAll<HTMLElement>(sel).forEach(b => {
      b.onclick = e => {
        e.stopPropagation();
        document.querySelectorAll(sel).forEach(x => x.classList.toggle('on', x === b));
        fn(b);
      };
    });
  }

  grp('[data-q]', b => {
    setQ(b.dataset.q as keyof typeof QS);
    save();
  });
  setQ(qk);

  // Progression, Roster, Next-Unlock Tracker & 5 WIP Buttons
  function refreshHeroRosterUI() {
    const chr = $('chr');
    chr.innerHTML = '';
    const rot = getWeekendFreeRotation();

    if (roleFilter !== 'wip') {
      const list = HEROES.filter(h => {
        if (roleFilter === 'all') return true;
        if (roleFilter === 'starter') return h.isStarter;
        return h.role === roleFilter;
      });
      list.forEach(h => {
        const b = document.createElement('button');
        const unlocked = !!saveData.unlockedHeroes[h.id];
        const freeRot = !unlocked && rot.active && rot.heroIds.includes(h.id);
        const active = saveData.selectedHeroId === h.id;
        b.className = 'cb sm' + (active ? ' on' : '') + (!unlocked && !freeRot ? ' locked' : '');
        const tag = unlocked ? '' : freeRot ? ' [FREE WKND]' : ` [◈${heroCreditsPrice(h)}]`;
        b.textContent = (h.v ? '☠ ' : h.g === 'M' ? '♂ ' : '♀ ') + h.n + tag;
        b.style.borderColor = '#' + (h.ac || h.c).toString(16).padStart(6, '0');
        b.onclick = e => {
          e.stopPropagation();
          if (isHeroPlayable(h) || unlocked) {
            saveData.selectedHeroId = h.id;
            save();
            setSkin();
            refreshHeroRosterUI();
          } else {
            saveData.nextUnlockTargetHeroId = h.id;
            const price = heroCreditsPrice(h);
            if (saveData.credits >= price) {
              saveData.credits -= price;
              if (saveData.unlockCoupons25 > 0) saveData.unlockCoupons25--;
              saveData.unlockedHeroes[h.id] = true;
              saveData.selectedHeroId = h.id;
              sfx(900, 0.18, 'triangle', 0.1);
              save(true);
              setSkin();
              refreshAllUi();
              showWipToast(`✓ UNLOCKED ${h.n.toUpperCase()}!`);
            } else {
              save();
              refreshAllUi();
              showWipToast(`PINNED ${h.n.toUpperCase()} (${saveData.credits}/${price} CR)`);
            }
          }
        };
        chr.appendChild(b);
      });
    }

    if (roleFilter === 'all' || roleFilter === 'wip') {
      WIP_HEROES.forEach(w => {
        const b = document.createElement('button');
        b.className = 'cb sm wip';
        b.innerHTML = `<img src="${WIP_PORTRAITS[w.id]}" alt="" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;border:1px solid ${w.ac}"/>🔒 ${w.n}`;
        b.style.borderColor = w.ac;
        b.onclick = e => {
          e.stopPropagation();
          sfx(240, 0.09, 'square', 0.05);
          showWipToast('Work in Progress');
        };
        chr.appendChild(b);
      });
    }

    // Selected hero details, Mastery bar, Chromas, Dual-Stance & Unlock controls
    const hero = curHero();
    const unlocked = !!saveData.unlockedHeroes[hero.id];
    const masteryPct = Math.min(100, saveData.heroMastery[hero.id] || 0);
    const mText = document.getElementById('masteryText');
    const mFill = document.getElementById('masteryFill');
    if (mText) {
      const boostsLeft = Math.max(0, 5 - (saveData.heroMatchesPlayed[hero.id] || 0));
      mText.textContent = `MASTERY ${masteryPct}%${boostsLeft > 0 ? ` · 2X BOOST (${boostsLeft} MATCHES LEFT)` : ''}`;
    }
    if (mFill) mFill.style.width = `${masteryPct}%`;

    const stanceBtn = document.getElementById('stanceBtn');
    if (stanceBtn) {
      const ds = isDualStance();
      stanceBtn.textContent = ds ? `⚔️ STANCE: ${hero.kit.weaponName.toUpperCase()}` : `🔫 STANCE: ${WP().n.toUpperCase()}`;
      stanceBtn.classList.toggle('on', ds);
    }

    const unlockBtn = document.getElementById('unlockHeroBtn');
    if (unlockBtn) {
      if (unlocked) {
        unlockBtn.style.display = 'none';
      } else {
        const price = heroCreditsPrice(hero);
        unlockBtn.style.display = 'inline-block';
        unlockBtn.textContent = `🔓 UNLOCK ${hero.n.toUpperCase()} (◈ ${price})`;
      }
    }

    const targetBtn = document.getElementById('targetUnlockBtn');
    if (targetBtn) {
      const targetHero = HEROES.find(h => h.id === saveData.nextUnlockTargetHeroId && !saveData.unlockedHeroes[h.id])
        || HEROES.find(h => !saveData.unlockedHeroes[h.id]);
      targetBtn.textContent = targetHero ? `📌 TRACKING: ${targetHero.n.toUpperCase()}` : '✓ ALL 11 UNLOCKED';
    }

    const mToggle = document.getElementById('masteredToggle');
    if (mToggle) {
      mToggle.style.display = masteryPct >= 100 ? 'inline-block' : 'none';
      const on = !!saveData.heroMasteredToggle[hero.id];
      mToggle.textContent = `✨ MASTERED OVERDRIVE: ${on ? 'ON' : 'OFF'}`;
      mToggle.classList.toggle('on', on);
    }

    const chromaBar = document.getElementById('chromaBar');
    if (chromaBar) {
      const eqChroma = saveData.equippedChroma[hero.n] ?? -1;
      chromaBar.innerHTML = '';
      const baseBtn = document.createElement('button');
      baseBtn.className = 'cb sm' + (eqChroma === -1 ? ' on' : '');
      baseBtn.textContent = 'BASE PALETTE';
      baseBtn.onclick = e => {
        e.stopPropagation();
        saveData.equippedChroma[hero.n] = -1;
        setSkin();
        save();
        refreshHeroRosterUI();
      };
      chromaBar.appendChild(baseBtn);

      CHROMA_PALETTES.forEach((chp, ci) => {
        const cOwned = !!saveData.ownChromas[`${hero.n}_${ci}`];
        const b = document.createElement('button');
        b.className = 'cb sm' + (eqChroma === ci ? ' on' : '');
        b.style.borderColor = chp.hex;
        b.textContent = eqChroma === ci ? `★ ${chp.label}` : cOwned ? chp.label : `🪙${chp.costCoins} ${chp.label}`;
        b.onclick = e => {
          e.stopPropagation();
          if (cOwned) {
            saveData.equippedChroma[hero.n] = ci;
          } else if (saveData.coins >= chp.costCoins) {
            saveData.coins -= chp.costCoins;
            saveData.ownChromas[`${hero.n}_${ci}`] = 1;
            saveData.equippedChroma[hero.n] = ci;
            sfx(760, 0.12, 'triangle', 0.08);
          }
          setSkin();
          save(true);
          refreshAllUi();
        };
        chromaBar.appendChild(b);
      });
    }
  }

  function refreshProgressBanners() {
    const targetHero =
      HEROES.find(h => h.id === saveData.nextUnlockTargetHeroId && !saveData.unlockedHeroes[h.id]) ||
      HEROES.find(h => !saveData.unlockedHeroes[h.id]);

    const txtEl = document.getElementById('nextUnlockText');
    const fillEl = document.getElementById('nextUnlockFill');
    if (txtEl && fillEl) {
      if (targetHero) {
        const price = heroCreditsPrice(targetHero);
        const pct = Math.min(100, Math.round((saveData.credits / price) * 100));
        txtEl.textContent = `${saveData.credits.toLocaleString()} / ${price.toLocaleString()} Credits to unlock ${targetHero.n}${saveData.unlockCoupons25 > 0 ? ' (25% Coupon Ready!)' : ''}`;
        fillEl.style.width = `${pct}%`;
      } else {
        const unlockedTotal = Object.values(saveData.unlockedHeroes).filter(Boolean).length;
        txtEl.textContent = `★ ORIGINAL ELEVEN COMPLETE (${unlockedTotal}/11 Heroes Unlocked!)`;
        fillEl.style.width = '100%';
      }
    }

    const surgeEl = document.getElementById('surgeBar');
    if (surgeEl) {
      const hh = isHappyHourActive(saveData.settings.region);
      const frenzy = isMonthlyFrenzyActive();
      const rot = getWeekendFreeRotation();
      const dailyLeft = Math.max(0, 3 - saveData.dailyMatchesDone);
      const pills = [
        dailyLeft > 0 ? `<span class="surgePill hot">+300 DAILY CREDITS (${dailyLeft}/3 LEFT)</span>` : '<span class="surgePill">DAILY SURGE DONE</span>',
        hh ? `<span class="surgePill hot">⚡ HAPPY HOUR +50% CR (${saveData.settings.region.toUpperCase()})</span>` : `<span class="surgePill">HAPPY HOUR: 18:00-20:00</span>`,
        frenzy ? '<span class="surgePill gold">🔥 48H ALL-STAR 2X CREDIT FRENZY</span>' : '',
        `<span class="surgePill">${rot.label}</span>`,
        `<span class="surgePill">ORB SPIN IN ${Math.max(1, 5 - saveData.matchesSinceJackpot)} MATCHES</span>`,
      ].filter(Boolean);
      surgeEl.innerHTML = pills.join('');
    }
  }

  function refreshAllUi() {
    syncTopSaveBar();
    refreshHeroRosterUI();
    refreshProgressBanners();
    renderStatsPanel();
  }

  // Filter buttons & Hero Action Bar
  document.querySelectorAll<HTMLElement>('#roleFilters [data-role]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      roleFilter = btn.dataset.role as typeof roleFilter;
      document.querySelectorAll('#roleFilters [data-role]').forEach(x => x.classList.toggle('on', x === btn));
      refreshHeroRosterUI();
    };
  });

  document.getElementById('stanceBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const h = curHero();
    saveData.dualStance[h.id] = !saveData.dualStance[h.id];
    save();
    setSkin();
    refreshHeroRosterUI();
  });

  document.getElementById('unlockHeroBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const h = curHero();
    const price = heroCreditsPrice(h);
    if (!saveData.unlockedHeroes[h.id] && saveData.credits >= price) {
      saveData.credits -= price;
      if (saveData.unlockCoupons25 > 0) saveData.unlockCoupons25--;
      saveData.unlockedHeroes[h.id] = true;
      sfx(920, 0.18, 'triangle', 0.1);
      save(true);
      refreshAllUi();
    } else {
      showWipToast(`Need ${price} Credits (${saveData.credits} owned)`);
    }
  });

  document.getElementById('targetUnlockBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const locked = HEROES.filter(h => !saveData.unlockedHeroes[h.id]);
    if (!locked.length) return;
    const idx = locked.findIndex(h => h.id === saveData.nextUnlockTargetHeroId);
    const next = locked[(idx + 1) % locked.length];
    saveData.nextUnlockTargetHeroId = next.id;
    save();
    refreshAllUi();
  });

  document.getElementById('affinityBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const h = curHero();
    const curLv = saveData.heroAffinity[h.id] || 0;
    const line = h.affinityLines[curLv % h.affinityLines.length];
    saveData.heroAffinity[h.id] = Math.min(3, curLv + 1);
    save();
    showWipToast(`${h.n}: "${line}"`);
  });

  document.getElementById('masteredToggle')?.addEventListener('click', e => {
    e.stopPropagation();
    const h = curHero();
    saveData.heroMasteredToggle[h.id] = !saveData.heroMasteredToggle[h.id];
    setSkin();
    save();
    refreshHeroRosterUI();
  });

  // Multiplayer Bar (Region / Lobby Code / Squad / Mentor)
  document.querySelectorAll<HTMLElement>('#mpBar [data-srv]').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.srv === saveData.settings.region);
    btn.onclick = e => {
      e.stopPropagation();
      saveData.settings.region = btn.dataset.srv as ServerRegion;
      document.querySelectorAll('#mpBar [data-srv]').forEach(x => x.classList.toggle('on', x === btn));
      save();
      refreshProgressBanners();
    };
  });
  const lobbyCodeEl = document.getElementById('lobbyCode') as HTMLInputElement | null;
  if (lobbyCodeEl) {
    lobbyCodeEl.value = lobbyCode;
    lobbyCodeEl.onclick = e => e.stopPropagation();
    lobbyCodeEl.oninput = () => {
      lobbyCode = lobbyCodeEl.value.trim().toUpperCase().slice(0, 12) || 'PUBLIC';
    };
  }
  const squadBtn = document.getElementById('squadBtn');
  if (squadBtn) {
    squadBtn.classList.toggle('on', saveData.squadPartyActive);
    squadBtn.onclick = e => {
      e.stopPropagation();
      saveData.squadPartyActive = !saveData.squadPartyActive;
      squadBtn.classList.toggle('on', saveData.squadPartyActive);
      save();
    };
  }
  const mentorBtn = document.getElementById('mentorBtn');
  if (mentorBtn) {
    mentorBtn.classList.toggle('on', saveData.veteranMentorActive);
    mentorBtn.onclick = e => {
      e.stopPropagation();
      saveData.veteranMentorActive = !saveData.veteranMentorActive;
      mentorBtn.classList.toggle('on', saveData.veteranMentorActive);
      save();
    };
  }

  // UI Hub & Save System Modals
  const uiSyncCtx: UiSyncCtx = {
    save,
    refreshAllUi,
    setSkin,
    applyVisualSettings,
    equipWeapon: equip,
    openKeybinds: () => openKeybindsModal(),
    openCrosshair: () => {
      clearInputs();
      refreshCrosshairModalUI();
      showFade('xhModal', 'block');
    },
    sfx,
  };

  document.getElementById('autoSaveBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    saveData.autoSave = !saveData.autoSave;
    save(true);
    syncTopSaveBar();
  });

  document.getElementById('hubOpen')?.addEventListener('click', e => {
    e.stopPropagation();
    clearInputs();
    renderHubModal(hubTab, saveData, uiSyncCtx);
    showFade('hubModal', 'block');
  });
  document.getElementById('hubClose')?.addEventListener('click', e => {
    e.stopPropagation();
    hideFade('hubModal', 180);
  });
  document.getElementById('hubModal')?.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === document.getElementById('hubModal')) hideFade('hubModal', 180);
  });
  document.querySelectorAll<HTMLElement>('#hubModal [data-hub]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      hubTab = btn.dataset.hub as typeof hubTab;
      renderHubModal(hubTab, saveData, uiSyncCtx);
    };
  });

  document.getElementById('settingsOpen')?.addEventListener('click', e => {
    e.stopPropagation();
    clearInputs();
    renderSaveModal(saveData, uiSyncCtx);
    showFade('saveModal', 'block');
  });
  document.getElementById('saveModalClose')?.addEventListener('click', e => {
    e.stopPropagation();
    hideFade('saveModal', 180);
  });
  document.getElementById('saveModal')?.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === document.getElementById('saveModal')) hideFade('saveModal', 180);
  });

  // First-time Launch Starter Hero Picker
  if (!saveData.starterChosen) {
    renderStarterModal(saveData, uiSyncCtx);
  }
  applyVisualSettings();
  refreshAllUi();
  setSkin();

  // Shop (delegates to hubUi.ts: Weapons + Sniper/Crossbow, 77 Skins + 3 Chromas, Free Credit Supply Crate + Chests + Bi-Weekly Gold)
  const SKIN_COSTS = [0, 80, 120, 160, 200, 260, 320];
  function shopR() {
    renderShopContent(shopT, saveData, WPN, SKIN_COSTS, uiSyncCtx, () => {
      refreshAllUi();
      shopR();
    });
  }

  $('shw').onclick = e => {
    e.stopPropagation();
    clearInputs();
    shopT = 'w';
    showFade('shop', 'block');
    shopR();
  };
  $('shs').onclick = e => {
    e.stopPropagation();
    clearInputs();
    shopT = 's';
    showFade('shop', 'block');
    shopR();
  };
  $('shop').onclick = e => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.id === 'sx') {
      pauseShopSkinPreview();
      hideFade('shop', 180);
      return;
    }
    if (b.dataset.t) {
      shopT = b.dataset.t as 'w' | 's' | 'c';
      shopR();
    }
  };

  // Story & Dialogue
  const CH: ChapterDef[] = [
    {
      t: 'TUTORIAL',
      n: 0,
      sp: 0,
      hp: 0,
      tut: 1,
      sc: 0,
      b: {
        h: 14,
        s: 1,
        c: 0x6a7a8a,
        sk: 0x8a9aaa,
        t: 0x66ccff,
        dm: 6,
        sp: 1.6,
        nm: 'TRAINING GOLEM',
      },
      dl: [
        [
          'Narrator',
          'Long before the arena had a name, a shard of living light fell from the sky. People called it THE ARTIFACT.',
        ],
        ['{a}', '{n}, the shard is waking. Something stirs below the arena.'],
        ['{n}', 'Then we train first. Show me what that golem can do.'],
        ['Golem', 'WARM UP... FOLLOW THE PROMPTS... FIGHT ME.'],
      ],
      a: 'The Golem crumbles into dust. You are ready. Now the real fight begins.',
    },
    {
      t: 'CHAPTER 1: THE FALL',
      n: 6,
      sp: 2.6,
      hp: 2,
      sc: 1,
      dl: [
        ['{b}', 'Shadebound crawl out of the cracks. They do not speak and they do not tire.'],
        ['{n}', 'Then neither do we. Clear them out.'],
      ],
      a: 'The Gate hums. A voice that sounds like your own whispers: turn back.',
    },
    {
      t: 'CHAPTER 2: THE HOLLOW GATE',
      n: 10,
      sp: 3.1,
      hp: 3,
      sc: 2,
      dl: [
        ['{a}', 'Past the Gate they move faster. The Artifact is driving them.'],
        ['{n}', 'Gunners keep their distance. Stay moving and slide under their fire.'],
      ],
      a: 'Fewer rise. The silence is worse than the noise.',
    },
    {
      t: 'CHAPTER 3: VOICES IN THE DARK',
      n: 14,
      sp: 3.5,
      hp: 3,
      sc: 3,
      dl: [
        ['Narrator', 'Shadows wear the faces of friends you thought lost.'],
        ['{b}', 'Do not hesitate, {n}. They are not them.'],
      ],
      a: 'Stone grinds against stone. The Warden has woken.',
    },
    {
      t: 'CHAPTER 4: THE WARDEN',
      n: 4,
      sp: 3.2,
      hp: 3,
      sc: 4,
      b: {h: 60, s: 1.2, c: 0x4a3a6a, dm: 22, nm: 'THE WARDEN'},
      dl: [
        ['{a}', 'The Warden, first guardian of the Artifact. Ages alone broke its mind.'],
        ['{n}', 'Then I will end its long night.'],
        ['Warden', 'NO THIEF... SHALL... TOUCH IT.'],
      ],
      a: 'The Warden crumbles. The way to the Artifact is open.',
    },
    {
      t: 'CHAPTER 5: THE VOID',
      n: 8,
      sp: 3.8,
      hp: 4,
      sc: 5,
      b: {h: 90, s: 1.5, v: 1, dm: 34, nm: 'THE VOID'},
      dl: [
        [
          'Narrator',
          'The shard hangs cracked and bleeding light. Around it, shadow gathers into a crowned figure.',
        ],
        ['The Void', 'I am what the Artifact cast away. Give it to me and I will unmake it.'],
        ['{n}', 'Not today.'],
      ],
      a: '',
    },
  ];
  const EPI =
    'The light cools and the Hollow King falls silent. You carry the shard out of the Arena, knowing others will come for it. Perhaps next time the Void will not be an enemy. To be continued...';

  function nm(t: string) {
    const heroIdx = Math.max(0, HEROES.findIndex(h => h.id === saveData.selectedHeroId));
    return t
      .replace(/\{n\}/g, HEROES[heroIdx].n)
      .replace(/\{a\}/g, HEROES[(heroIdx + 1) % HEROES.length].n)
      .replace(/\{b\}/g, HEROES[(heroIdx + 2) % HEROES.length].n);
  }

  function drawScene(cv: HTMLCanvasElement, k: number) {
    const x = cv.getContext('2d');
    if (!x) return;
    const w = cv.width;
    const h = cv.height;
    const P = [
      ['#1a1030', '#4a2a6a', '#ffb86a'],
      ['#10142a', '#2a3a6a', '#6aa8ff'],
      ['#0c1a2a', '#1d3a5a', '#6af0ff'],
      ['#14081a', '#3a1040', '#ff4a8a'],
      ['#101820', '#30404a', '#9ab0c0'],
      ['#1a0a0a', '#4a1a1a', '#ff6a3a'],
      ['#07070d', '#1a1a2a', '#c9ced6'],
    ][k % 7];
    const R = (c: string, a: number, b: number, ww: number, hh: number) => {
      x.fillStyle = c;
      x.fillRect(a | 0, b | 0, ww, hh);
    };
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, P[0]);
    g.addColorStop(1, P[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) R('#fff', (i * 47) % w, (i * 31) % (h * 0.5), 1, 1);
    for (let r = 0; r < 13; r++) {
      const hw = r < 7 ? r : 12 - r;
      R(P[2], w / 2 - hw, h * 0.2 + r, 2 * hw + 1, 1);
    }
    R('#07070d', 0, h * 0.78, w, h);
    R('#10101c', 0, h * 0.6, 22, h * 0.2);
    R('#10101c', w - 22, h * 0.58, 22, h * 0.22);
    if (k === 0) {
      R('#5a6a7a', w * 0.3, h * 0.5, 16, 26);
      R('#6a7a8a', w * 0.3 + 3, h * 0.42, 10, 10);
    }
    if (k === 2) {
      R('#0a0a14', w * 0.2, h * 0.3, 8, 50);
      R('#0a0a14', w * 0.8 - 8, h * 0.3, 8, 50);
      R('#0a0a14', w * 0.2, h * 0.3, w * 0.6, 8);
    }
    if (k === 3) {
      for (let i = 0; i < 5; i++) {
        R('#05050a', w * 0.15 + i * 26, h * 0.58, 6, 18);
        R('#05050a', w * 0.15 + i * 26 - 1, h * 0.52, 8, 6);
      }
    }
    if (k === 4) {
      R('#2a2236', w * 0.65, h * 0.36, 18, 32);
      R('#3a3050', w * 0.65 + 4, h * 0.28, 10, 10);
    }
    if (k >= 5) {
      R('#000', w * 0.62, h * 0.36, 10, 28);
      R('#c9ced6', w * 0.62 + 2, h * 0.28, 6, 8);
      R('#c9ced6', w * 0.62 + 4, h * 0.22, 2, 6);
      R('#c9ced6', w * 0.62 - 2, h * 0.3, 3, 2);
      R('#c9ced6', w * 0.62 + 9, h * 0.3, 3, 2);
    }
  }

  function dShow() {
    const L = dl[di];
    const who = nm(L[0]);
    $('dnm').textContent = who;
    dfull = nm(L[1]);
    dpos = 0;
    const A = getHeroPortrait(who);
    const im = $('dpt') as HTMLImageElement;
    if (A) {
      im.src = A;
      im.style.display = 'block';
    } else {
      im.style.display = 'none';
    }
    if (dtm) clearInterval(dtm);
    dtm = setInterval(() => {
      dpos += 2;
      $('dtx').textContent = dfull.slice(0, dpos);
      if (dpos >= dfull.length && dtm) {
        clearInterval(dtm);
        dtm = null;
      }
    }, 28);
    $('s').textContent =
      di < dl.length - 1
        ? dev === 'g'
          ? 'PRESS A OR CLICK TO CONTINUE'
          : 'CLICK TO CONTINUE'
        : dev === 'g'
          ? 'PRESS A OR CLICK TO START'
          : 'CLICK TO START';
  }

  function dlgNext(): boolean {
    if (state !== 'card' || !dl.length) return false;
    if (dpos < dfull.length) {
      dpos = dfull.length;
      $('dtx').textContent = dfull;
      if (dtm) {
        clearInterval(dtm);
        dtm = null;
      }
      return true;
    }
    if (di < dl.length - 1) {
      di++;
      dShow();
      return true;
    }
    return false;
  }

  function showDlg(lines: [string, string][], title: string, sc: number) {
    state = 'card';
    clearInputs();
    if (document.pointerLockElement) document.exitPointerLock();
    dl = lines;
    di = 0;
    $('t').textContent = title;
    $('st').style.display = 'none';
    $('cfg').style.display = 'none';
    $('pauseBar').style.display = 'none';
    const statsP = document.getElementById('statsPanel');
    if (statsP) statsP.style.display = 'none';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'none';
    $('s').style.display = 'block';
    $('dlg').style.display = 'block';
    drawScene($('dcv') as HTMLCanvasElement, sc);
    dShow();
    showFade('ov', 'flex');
    if (touch) {
      $('tc').style.display = 'none';
    }
  }

  function startStory() {
    inStory = true;
    storyFinished = false;
    chap = 1;
    clearAllEntities();
    resetRunVisuals();
    syncModeWorldObjects();
    score = 0;
    kills = 0;
    runTimeSec = 0;
    wave = 1;
    recordRunStart();
    showDlg(CH[0].dl, CH[0].t, CH[0].sc);
  }

  function beginChap() {
    $('st').style.display = 'none';
    $('dlg').style.display = 'none';
    $('pauseBar').style.display = 'none';
    dl = [];
    if (dtm) {
      clearInterval(dtm);
      dtm = null;
    }
    clearAllEntities();
    resetRunVisuals();
    hp = mhp();
    abCd = 0;
    skill2Cd = 0;
    ultCd = 0;
    shield = 0;
    rapid = 0;
    slow = 0;
    ammo = MAG;
    reloadT = 0;
    tutUsedSkill = false;
    cam.position.set(0, 1.7, 30);
    resolve(cam.position, 0.5);
    yaw = 0;
    pitch = 0;
    vy = 0;
    vx = vz = 0;
    sld = 0;
    eh = 1.7;
    coyoteT = 0;
    jumpBuf = 0;
    prevJumpIn = false;
    landDip = 0;
    wasAir = false;
    camRoll = 0;
    gpSprintToggle = false;
    airJumpsLeft = 1;
    lastInputAt = performance.now();
    antiAfkBotActive = false;
    const C = CH[chap - 1];
    if (C.tut) {
      ti = 0;
      tm = 0;
      ty = 0;
      lyaw = 0;
    }
    shots = 0;
    hits = 0;
    for (let i = 0; i < C.n; i++) spawnE(C.sp, C.hp, i + chap);
    if (C.b) bossSt(C.b);
    state = 'play';
  }

  function nextChap() {
    score += 100 * chap;
    gain(10 * chap);
    const a = CH[chap - 1].a;
    if (chap >= CH.length) {
      storyFinished = true;
      saveData.storyCheckpoint = Math.max(saveData.storyCheckpoint, 6);
      save(true);
      showDlg(
        [
          ['Narrator', EPI],
          ['{a}', 'We carried the shard out. Others will come for it.'],
        ],
        'THE END',
        6
      );
    } else {
      saveData.storyCheckpoint = Math.max(saveData.storyCheckpoint, chap + 1);
      save(true);
      chap++;
      showDlg((a ? ([['Narrator', a]] as [string, string][]) : []).concat(CH[chap - 1].dl), CH[chap - 1].t, CH[chap - 1].sc);
    }
  }

  const EN: AvatarCharSpec[] = [
    {n: 'Shadebound', mon: 1, g: 'M', x: 'mon', c: 0x2a1b3d, hair: 0x14091f, sk: 0x4a3a6a, pn: 0x1d1230, tint: 0xb44bff},
    {n: 'Emberhound', mon: 1, g: 'M', x: 'mon', c: 0x3d1b1b, hair: 0x1f0909, sk: 0x6a3a3a, pn: 0x2a1212, tint: 0xff6a3a},
    {n: 'Frostgunner', mon: 1, g: 'F', x: 'mon', c: 0x1b2f3d, hair: 0x09161f, sk: 0x3a5a6a, pn: 0x122230, tint: 0x3ad0ff},
  ];

  function flashE(m: THREE.Object3D, on: number) {
    m.traverse(o => {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (mesh.isMesh && mat && mat.emissive) {
        if (on) {
          if (mesh.userData.oe === undefined) mesh.userData.oe = mat.emissive.getHex();
          mat.emissive.setHex(0x999999);
        } else if (mesh.userData.oe !== undefined) {
          mat.emissive.setHex(mesh.userData.oe);
          mesh.userData.oe = undefined;
        }
      }
    });
  }

  function rp() {
    for (let attempt = 0; attempt < 30; attempt++) {
      const x = (Math.random() - 0.5) * 66;
      const z = (Math.random() - 0.5) * 66;
      if (!insideObs(x, z, 1.4)) return {x, z};
    }
    return {x: (Math.random() - 0.5) * 56, z: (Math.random() - 0.5) * 56};
  }

  function spawnE(sp: number, h: number, k: number) {
    let x = 0;
    let z = 0;
    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = rp();
      if (Math.hypot(cand.x - cam.position.x, cand.z - cam.position.z) >= 18) {
        x = cand.x;
        z = cand.z;
        break;
      }
      x = cand.x;
      z = cand.z;
    }
    const T3 = EN[k % 3];
    const m = buildHeroAvatar({...T3, gl: T3.tint, armed: k % 3 === 2}, {h: k % 3 === 1 ? 5 : 0, b: 0, l: 0});
    const e: EnemyObj = {
      m,
      kind: k % 3 === 2 ? 'gun' : 'melee',
      hp: h,
      sp: sp + Math.random() * 0.6,
      aimLn: null,
    };
    m.position.set(x, 0, z);
    resolve(m.position, 0.7);
    m.traverse(o => {
      o.userData.e = e;
    });
    scene.add(m);
    enemies.push(e);
  }

  function bossSt(b: NonNullable<ChapterDef['b']>) {
    const chDef: AvatarCharSpec = {
      n: b.nm || 'BOSS',
      mon: 1,
      g: 'M',
      x: 'mon',
      c: b.c || 0x2a1b3d,
      hair: 0x14091f,
      sk: b.sk || 0x4a3a6a,
      pn: 0x1d1230,
      tint: b.t || 0xff3a6a,
    };
    const voidHero = HEROES.find(h => h.id === 'void') || HEROES[HEROES.length - 1];
    const m = b.v
      ? buildHeroAvatar({...curC(voidHero), gl: 0xb06aff}, {h: 4, b: 0, l: 0})
      : buildHeroAvatar(chDef, {h: 3, b: 2, l: 0});
    m.scale.setScalar(b.s * 1.6);
    m.position.set(0, 0, -25);
    resolve(m.position, 1.3);
    const e: EnemyObj = {
      m,
      hp: b.h,
      mh: b.h,
      nm: b.nm || 'BOSS',
      sp: b.sp || 2.6,
      boss: 1,
      kind: 'melee',
      v: b.v,
      r: 1.5 * b.s,
      dm: b.dm || 30,
    };
    m.traverse(o => {
      o.userData.e = e;
    });
    scene.add(m);
    enemies.push(e);
  }

  function spawnWave() {
    if (mode === 'waves' && wave > getStats().bestWave) {
      getStats().bestWave = wave;
      save();
    }
    if (wave === 5) boss();
    const n = wave === 5 ? 3 : 3 + wave * 2;
    for (let i = 0; i < n; i++) spawnE(2.4 + wave * 0.25, 2 + Math.floor(wave / 3), i);
  }

  function boss() {
    bossSt({h: 50, s: 1.3, nm: 'THE VOID', v: 1, dm: 26});
  }

  function hasLOS(A: THREE.Vector3, B: THREE.Vector3): boolean {
    const dir = B.clone().sub(A);
    const dist = dir.length();
    if (dist < 0.05) return true;
    losRc.set(A, dir.normalize());
    losRc.near = 0;
    losRc.far = dist;
    return losRc.intersectObjects(solids, true).length === 0;
  }

  function addTr(a: THREE.Vector3, b: THREE.Vector3, c?: number) {
    const ln = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({color: c || 0xffdd88})
    );
    scene.add(ln);
    tracers.push({ln, t: 0.06});
  }

  function enemyAI(e: EnemyObj, dt: number, p: THREE.Vector3): boolean {
    const m = e.m;
    const P = m.position;
    const dx = p.x - P.x;
    const dz = p.z - P.z;
    const d = Math.hypot(dx, dz) || 0.01;
    let sl = slow > 0 ? 0.35 : 1;
    if ((e.chillT || 0) > 0) {
      e.chillT = Math.max(0, (e.chillT || 0) - dt);
      sl *= 0.55;
    }
    const t = performance.now() / 1000;
    const nx = dx / d;
    const nz = dz / d;

    if (e.f && e.f > 0) {
      e.f -= dt;
      if (e.f <= 0) flashE(m, 0);
    } else if (e.tf && e.tf > 0) {
      e.tf -= dt;
      if (e.tf <= 0) flashE(m, 0);
    }

    e.cd = (e.cd === undefined ? 1 + Math.random() * 2 : e.cd) - dt * sl;
    e.ph = e.ph || Math.random() * 6;
    e.st = e.st || 'move';

    let mx = 0;
    let mz = 0;
    let sp = e.sp * sl;
    const reach = e.boss ? (e.r || 1.5) + 1.6 : 2.3;
    const hurt = (dm: number) => {
      if (shield <= 0) hp -= dm;
      hurtT = 0.25;
      $('dm').style.opacity = '0.8';
      sfx(100, 0.15, 'sawtooth', 0.1);
    };

    if (e.kind === 'gun') {
      const want = 11;
      const str = Math.sin(t * 1.2 + e.ph);
      const A = new THREE.Vector3(P.x, 1.2, P.z);
      const B = new THREE.Vector3(p.x, p.y - 0.5, p.z);
      if (e.st === 'aim') {
        e.wt = (e.wt || 0) - dt;
        sp = 0;
        if (!e.aimLn) {
          e.aimLn = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([A, B]),
            new THREE.LineBasicMaterial({color: 0xff3322, transparent: true, opacity: 0.7})
          );
          scene.add(e.aimLn);
        } else {
          const pos = e.aimLn.geometry.attributes.position as THREE.BufferAttribute;
          pos.setXYZ(0, A.x, A.y, A.z);
          pos.setXYZ(1, B.x, B.y, B.z);
          pos.needsUpdate = true;
        }
        if ((e.wt || 0) <= 0) {
          e.st = 'move';
          e.cd = 1.4 + Math.random();
          if (e.aimLn) {
            scene.remove(e.aimLn);
            disposeObj(e.aimLn);
            e.aimLn = null;
          }
          addTr(A, B, 0xffee88);
          if (hasLOS(A, B) && Math.random() < (isBindDown('crouch') || touchCrouch || sld > 0 ? 0.3 : 0.6)) {
            hurt(e.dm || 8);
          }
        }
      } else {
        if (e.aimLn) {
          scene.remove(e.aimLn);
          disposeObj(e.aimLn);
          e.aimLn = null;
        }
        if (d > want + 3) {
          mx = nx;
          mz = nz;
        } else if (d < want - 3) {
          mx = -nx;
          mz = -nz;
        } else {
          mx = -nz * str;
          mz = nx * str;
        }
        sp *= 0.9;
        if (e.cd <= 0 && d < 22 && hasLOS(A, B)) {
          e.st = 'aim';
          e.wt = 0.55;
          flashE(m, 1);
          e.tf = 0.14;
        }
      }
    } else {
      if (e.st === 'wind') {
        e.wt = (e.wt || 0) - dt;
        sp = 0;
        if ((e.wt || 0) <= 0) {
          e.st = 'hit';
          e.ht = 0.28;
          if (e.boss && Math.random() < 0.5) {
            e.slam = 1;
            ringAt(P.x, P.z, e.v ? 0xa05aff : 0xff5533, 8, 0.5);
            if (d < 8 && p.y < eh + 0.4) hurt((e.dm || 14) * 1.2);
          } else if (d < reach + 1.2) {
            hurt(e.dm || 14);
          }
        }
      } else if (e.st === 'hit') {
        e.ht = (e.ht || 0) - dt;
        sp *= e.slam ? 0 : 3.6;
        mx = nx;
        mz = nz;
        if ((e.ht || 0) <= 0) {
          e.st = 'move';
          e.slam = 0;
          e.cd = e.boss ? 1.3 : 1.9;
        }
      } else {
        const fl = Math.sin(t * 0.9 + e.ph) * Math.min(1, d / 10) * 0.7;
        mx = nx - nz * fl;
        mz = nz + nx * fl;
        const l2 = Math.hypot(mx, mz) || 1;
        mx /= l2;
        mz /= l2;
        if (d < (e.boss ? e.r || 1.5 : 1.1)) {
          mx = mz = 0;
        }
        if (d < reach && e.cd <= 0) {
          e.st = 'wind';
          e.wt = e.boss ? 0.65 : 0.5;
          flashE(m, 1);
          e.tf = 0.2;
        }
      }
    }

    P.x += mx * sp * dt;
    P.z += mz * sp * dt;
    resolve(P, e.boss ? 1.2 : 0.6);
    P.x = Math.max(-38, Math.min(38, P.x));
    P.z = Math.max(-38, Math.min(38, P.z));
    m.rotation.y = Math.atan2(-dx, -dz);
    animAv(m, dt);
    return true;
  }

  function animAv(g: THREE.Group, dt: number, keep?: number) {
    const u = g.userData;
    if (!u.legs) return;
    const p = g.position;
    if (!u.lp) u.lp = {x: p.x, z: p.z};
    const d = Math.hypot(p.x - u.lp.x, p.z - u.lp.z);
    u.lp.x = p.x;
    u.lp.z = p.z;
    const v = Math.min(1, d / (dt || 0.016) / 6.2);
    const q = (n: number) => Math.min(1, dt * n);
    const nowSec = performance.now() / 1000;
    u.ph = (u.ph || 0) + Math.min(d, 0.5) * 6.5;
    u.amp = (u.amp || 0) + (v - (u.amp || 0)) * q(12);
    const w = Math.sin(u.ph) * 0.9 * u.amp;
    let l0 = w;
    let l1 = -w;
    let lean = -0.18 * u.amp * (u.spr ? 1.65 : 0.7);
    let bob =
      Math.abs(Math.sin(u.ph)) * 0.065 * u.amp +
      Math.sin(nowSec * 2.2) * 0.012 * (1 - u.amp);
    let a0x = u.l1 !== undefined ? -u.l1 * 0.6 : 0;
    let a1x = u.l0 !== undefined ? -u.l0 * 0.35 : 0;
    let a0z = -0.05;
    let a1z = 0.05;
    if (u.air) {
      l0 = 0.72;
      l1 = -0.45;
      lean = -0.12;
      a0x = -0.45;
      a1x = 0.25;
      a0z = -0.22;
      a1z = 0.22;
    }
    if (u.sl) {
      l0 = 1.25;
      l1 = 1.05;
      lean = 0.78;
      bob = -0.22;
      a0x = -0.65;
      a1x = 0.35;
      a0z = -0.16;
      a1z = 0.16;
    }
    g.rotation.order = 'YXZ';
    u.rx = (u.rx || 0) + (lean - (u.rx || 0)) * q(14);
    g.rotation.x = u.rx;
    u.by = (u.by || 0) + (bob - (u.by || 0)) * q(14);
    if (keep) g.position.y += u.by;
    else g.position.y = u.by;
    u.l0 = (u.l0 || 0) + (l0 - (u.l0 || 0)) * q(18);
    u.l1 = (u.l1 || 0) + (l1 - (u.l1 || 0)) * q(18);
    u.legs[0].rotation.x = u.l0;
    u.legs[1].rotation.x = u.l1;

    if (u.arms) {
      u.a0x = (u.a0x || 0) + (a0x - (u.a0x || 0)) * q(16);
      u.a1x = (u.a1x || 0) + (a1x - (u.a1x || 0)) * q(16);
      u.a0z = (u.a0z || 0) + (a0z - (u.a0z || 0)) * q(14);
      u.a1z = (u.a1z || 0) + (a1z - (u.a1z || 0)) * q(14);
      u.arms[0].rotation.set(u.a0x, 0, u.a0z);
      u.arms[1].rotation.set(u.a1x, 0, u.a1z);
    }
    if (u.tail) {
      u.tail.rotation.y = Math.sin(nowSec * 3.4 + (u.ph || 0) * 0.3) * (0.2 + u.amp * 0.25);
    }
    if (u.cape) {
      u.cape.rotation.x = 0.1 + u.amp * 0.24 + Math.sin(nowSec * 4.2) * 0.06;
    }
  }

  // Tutorial prompts dynamically matching active device
  let ti = 0;
  let tm = 0;
  let ty = 0;
  let lyaw = 0;
  const TS: [() => string, () => boolean][] = [
    [
      () => {
        const kb = getKb();
        return dev === 'g'
          ? 'Move: Left Stick'
          : dev === 'm'
            ? 'Move: Left thumb stick'
            : 'Move: ' +
              keyLabel(kb.forward) +
              ' ' +
              keyLabel(kb.left) +
              ' ' +
              keyLabel(kb.back) +
              ' ' +
              keyLabel(kb.right);
      },
      () => tm > 5,
    ],
    [
      () =>
        dev === 'g'
          ? 'Look around: Right Stick'
          : dev === 'm'
            ? 'Look around: Drag right side'
            : 'Look around: Mouse',
      () => ty > 1.5,
    ],
    [
      () => {
        const kb = getKb();
        return dev === 'g'
          ? 'Shoot the Golem: Hold RT'
          : dev === 'm'
            ? 'Shoot the Golem: Tap/hold FIRE'
            : 'Shoot the Golem: ' + (kb.fire === 'Mouse0' ? 'Click' : 'Press ' + keyLabel(kb.fire));
      },
      () => shots >= 3,
    ],
    [
      () =>
        dev === 'g'
          ? 'Reload: Press X'
          : dev === 'm'
            ? 'Reload: Tap RELOAD'
            : 'Reload: Press ' + keyLabel(getKb().reload),
      () => reloadT > 0,
    ],
    [
      () => {
        const kb = getKb();
        return dev === 'g'
          ? 'Sprint: Hold LB or press L3, then move'
          : dev === 'm'
            ? 'Sprint: Hold SPRINT + move'
            : 'Sprint: Hold ' + keyLabel(kb.sprint) + ' + ' + keyLabel(kb.forward);
      },
      () => Math.hypot(vx, vz) > 8.0,
    ],
    [
      () =>
        dev === 'g'
          ? 'Use skill: Press RB'
          : dev === 'm'
            ? 'Use skill: Tap SKILL 1'
            : 'Use skill: Press ' + keyLabel(getKb().skill),
      () => tutUsedSkill || abCd > 0,
    ],
    [() => 'Now defeat the Training Golem!', () => false],
  ];

  function tutUpdate(dt: number) {
    tm += Math.hypot(vx, vz) * dt;
    ty += Math.abs(yaw - lyaw);
    lyaw = yaw;
    if (ti < TS.length - 1 && TS[ti][1]()) {
      ti++;
      tm = 0;
      ty = 0;
      sfx(900, 0.12, 'triangle', 0.08);
    }
    $('hint').textContent = ti + 1 + '/' + TS.length + '  ' + TS[ti][0]();
  }

  const TIPS = [
    () => 'Sprint, then press ' + keyLabel(getKb().crouch) + ' (or B on Controller) to slide under fire.',
    () =>
      'Press ' +
      keyLabel(getKb().skill) +
      ' (Skill 1), ' +
      keyLabel(getKb().skill2) +
      ' (Skill 2), and ' +
      keyLabel(getKb().ult) +
      ' (Ultimate)!',
    () => 'Use ' + keyLabel(getKb().scope) + ' to Scope / ADS. Scroll wheel toggles 2.5x / 5x zoom on Sniper!',
    () => 'Press ' + keyLabel(getKb().stance) + ' to toggle Dual Stance between Shop Weapon & Signature Hero Kit!',
    () => 'Press ' + keyLabel(getKb().view) + ' (or Y on Controller) to swap between first and third person.',
    () => 'Press ' + keyLabel(getKb().quickChat) + ' (or D-Pad Up on Controller) for Quick Chat radio callouts.',
    () => 'Capture glowing Mazean Crystals in Artifact Hunting, 4v4 Domination, & 5v5 Escalation!',
    () => 'Every 5th completed match opens the Credit Jackpot Orb Spin for +250–1,500 bonus Credits!',
  ];
  function tip() {
    $('tip').textContent = '💡 ' + TIPS[(Math.random() * TIPS.length) | 0]();
  }
  tip();
  const tipTimer = setInterval(tip, 5000);

  // Accessory buttons & option groups (roster buttons already managed by refreshHeroRosterUI)
  function lab() {
    document.querySelectorAll<HTMLElement>('[data-a]').forEach(b => {
      const k = b.dataset.a as keyof AccState;
      const L: Record<keyof AccState, [string, string[]]> = {
        h: ['Head', heads],
        b: ['Back', backs],
        l: ['Legs', legsA],
        s: ['Shoulders', shs],
      };
      b.textContent = L[k][0] + ': ' + L[k][1][acc[k] || 0];
    });
  }
  document.querySelectorAll<HTMLElement>('[data-a]').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const k = b.dataset.a as keyof AccState;
      const len = {h: heads, b: backs, l: legsA, s: shs}[k].length;
      acc[k] = ((acc[k] || 0) + 1) % len;
      lab();
      setSkin();
    };
  });
  lab();
  setSkin();

  grp('[data-m]', b => {
    mode = b.dataset.m as GameMode;
    refreshHeroRosterUI();
    syncModeWorldObjects();
    mapCards();
  });
  grp('[data-v]', b => {
    view = +b.dataset.v as 1 | 3;
  });
  grp('[data-gs]', b => {
    saveData.settings.gpSens = b.dataset.gs as GpSensKey;
    save();
  });

  function place(b: BotObj) {
    let p = rp();
    for (let i = 0; i < 30; i++) {
      const cand = rp();
      if (Math.hypot(cand.x - cam.position.x, cand.z - cam.position.z) >= 15) {
        p = cand;
        break;
      }
    }
    b.m.position.set(p.x, 0, p.z);
    resolve(b.m.position, 0.6);
  }

  function spawnBots() {
    const heroIdx = Math.max(0, HEROES.findIndex(h => h.id === saveData.selectedHeroId));
    if (mode === 'ffa') {
      const count = Math.max(2, 6 - remoteAvatars.size);
      for (let i = 0; i < count; i++) {
        const s = HEROES[(heroIdx + 1 + i) % HEROES.length];
        const m = buildHeroAvatar(curC(s), {h: i % 5, b: (i * 2) % 5, l: i % 4});
        const plate = createNameplateSprite(`BOT ${s.n}`, 'bot', 1);
        plate.position.set(0, 2.45, 0);
        m.add(plate);
        const b: BotObj = {m, hp: 100, k: 0, cd: 1 + i * 0.3, bot: 1, team: 'ffa'};
        m.traverse(o => {
          o.userData.e = b;
        });
        place(b);
        scene.add(m);
        bots.push(b);
      }
    } else if (mode === 'hunt') {
      for (let i = 0; i < 3; i++) {
        const s = HEROES[(heroIdx + 2 + i) % HEROES.length];
        const m = buildHeroAvatar(curC(s), {h: i % 4, b: 1, l: i % 3});
        const plate = createNameplateSprite(`HUNTER ${s.n}`, 'bot', 1);
        plate.position.set(0, 2.45, 0);
        m.add(plate);
        const b: BotObj = {m, hp: 100, k: 0, cd: 1.1 + i * 0.25, bot: 1, team: 'void'};
        m.traverse(o => {
          o.userData.e = b;
        });
        place(b);
        scene.add(m);
        bots.push(b);
      }
    } else if (mode === 'dom4' || mode === 'dom5') {
      const perTeam = mode === 'dom5' ? 4 : 3;
      const enemyTeam: 'void' | 'nova' = myTeam === 'void' ? 'nova' : 'void';
      for (let i = 0; i < perTeam * 2; i++) {
        const tTeam: 'void' | 'nova' = i < perTeam ? enemyTeam : myTeam === 'void' || myTeam === 'nova' ? myTeam : 'nova';
        const s = HEROES[(heroIdx + 1 + i) % HEROES.length];
        const m = buildHeroAvatar(curC(s), {h: i % 5, b: i % 4, l: i % 3});
        const plate = createNameplateSprite(`${tTeam.toUpperCase()} ${s.n}`, tTeam, 1);
        plate.position.set(0, 2.45, 0);
        m.add(plate);
        const b: BotObj = {m, hp: 100, k: 0, cd: 1 + (i % 3) * 0.3, bot: 1, team: tTeam};
        m.traverse(o => {
          o.userData.e = b;
        });
        m.position.set((Math.random() - 0.5) * 18, 0, tTeam === 'void' ? -30 : 30);
        resolve(m.position, 0.6);
        scene.add(m);
        bots.push(b);
      }
    }
  }

  function tele(t: TargetObj) {
    const a = Math.random() * 6.283;
    const d = 8 + Math.random() * 18;
    const cl = (v: number) => Math.max(-36, Math.min(36, v));
    t.m.position.set(cl(cam.position.x + Math.cos(a) * d), 1 + Math.random() * 3.5, cl(cam.position.z + Math.sin(a) * d));
  }

  function addTarget() {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 12),
      new THREE.MeshStandardMaterial({color: 0xff3b3b, emissive: 0x550000})
    );
    const t: TargetObj = {m, tg: 1};
    m.userData.e = t;
    scene.add(m);
    targets.push(t);
    tele(t);
  }

  function respawn() {
    if (lastK) {
      lastK.k++;
      lastK = null;
    }
    hp = mhp();
    ammo = MAG;
    const r = mode === 'dom4' || mode === 'dom5' ? {x: (Math.random() - 0.5) * 12, z: myTeam === 'void' ? -30 : 30} : rp();
    cam.position.set(r.x, 1.7, r.z);
    resolve(cam.position, 0.5);
  }

  function lockPointer() {
    try {
      const maybePromise = ren.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          if (!disposed && dev === 'p' && state === 'play' && !document.pointerLockElement) {
            pauseGame('Cursor lock blocked — wait 1s & click RESUME');
          }
        });
      }
    } catch {
      if (!disposed && dev === 'p' && state === 'play' && !document.pointerLockElement) {
        pauseGame('Cursor lock blocked — wait 1s & click RESUME');
      }
    }
  }

  function start() {
    ensureAudio();
    mp.disconnect();
    clearAllEntities();
    resetRunVisuals();
    inStory = false;
    storyFinished = false;
    $('st').style.display = 'none';
    $('dlg').style.display = 'none';
    $('pauseBar').style.display = 'none';
    $('t').textContent = 'THE ARTIFACT';
    hp = mhp();
    abCd = 0;
    skill2Cd = 0;
    ultCd = 0;
    shield = 0;
    rapid = 0;
    slow = 0;
    stealthT = 0;
    phantomSpdT = 0;
    airJumpsLeft = 1;
    MAG = WP().m;
    ammo = MAG;
    score = 0;
    kills = 0;
    runTimeSec = 0;
    wave = 1;
    shots = 0;
    hits = 0;
    lastK = null;
    reloadT = 0;
    gpSprintToggle = false;
    mpScoreVoid = 0;
    mpScoreNova = 0;
    mpRelocateIn = undefined;
    crystalTouchAcc = 0;
    soloCrystalAcc = 0;
    huntCooldowns.clear();
    myTeam = (mode === 'dom4' || mode === 'dom5' ? 'nova' : 'ffa') as 'void' | 'nova' | 'ffa';
    lastInputAt = performance.now();
    antiAfkBotActive = false;

    const spawnZ = myTeam === 'void' ? -30 : 30;
    cam.position.set(0, 1.7, spawnZ);
    resolve(cam.position, 0.5);
    vx = vz = 0;
    sld = 0;
    eh = 1.7;
    coyoteT = 0;
    jumpBuf = 0;
    prevJumpIn = false;
    landDip = 0;
    wasAir = false;
    camRoll = 0;
    yaw = myTeam === 'void' ? Math.PI : 0;
    pitch = 0;
    vy = 0;
    recordRunStart();

    if (mode === 'train') {
      for (let i = 0; i < 3; i++) addTarget();
    } else if (mode === 'ffa' || mode === 'hunt' || mode === 'dom4' || mode === 'dom5') {
      const hero = curHero();
      mp.connect({
        region: saveData.settings.region,
        mode: mode as MpMode,
        lobbyCode,
        name: saveData.playerName,
        heroId: hero.id,
        skinIdx: saveData.equippedSkin[hero.n] || 0,
        chromaIdx: saveData.equippedChroma[hero.n] ?? -1,
        maxHp: mhp(),
        crystals: MAPS[mapI].crystals,
      });
      spawnBots();
    } else {
      spawnWave();
    }
    state = 'play';
    syncModeWorldObjects();
  }

  function end(t: string, s: string, victory = false) {
    state = 'over';
    mp.disconnect();
    clearInputs();
    if (victory) getStats().wins++;
    if (mode === 'waves' && !inStory && wave > getStats().bestWave) {
      getStats().bestWave = wave;
    }

    // Progression, Credit Surge, Hero Mastery, Season & Account XP, Ranked RP & Jackpot Orb
    const hero = curHero();
    let crEarned = (victory ? 360 : 220) + kills * 18;
    if (saveData.dailyMatchesDone < 3) {
      crEarned += 300;
      saveData.dailyMatchesDone++;
    }
    if (!saveData.firstModePlayed[mode]) {
      saveData.firstModePlayed[mode] = true;
      crEarned += 400;
    }
    if (isHappyHourActive(saveData.settings.region)) crEarned = Math.round(crEarned * 1.5);
    if (isMonthlyFrenzyActive()) crEarned *= 2;
    if (saveData.squadPartyActive) crEarned = Math.round(crEarned * 1.2);
    if (saveData.veteranMentorActive) {
      crEarned = Math.round(crEarned * 1.3);
      saveData.gold += 12;
    }

    const coinsEarned = (victory ? 60 : 30) + kills * 4 + (saveData.squadPartyActive ? 15 : 0);
    saveData.credits += crEarned;
    saveData.coins += coinsEarned;

    const prevMatches = saveData.heroMatchesPlayed[hero.id] || 0;
    const masteryGain = prevMatches < 5 ? 28 : 14;
    saveData.heroMatchesPlayed[hero.id] = prevMatches + 1;
    saveData.heroMastery[hero.id] = Math.min(100, (saveData.heroMastery[hero.id] || 0) + masteryGain);

    const xpEarned = 80 + kills * 10 + (victory ? 70 : 0) + (saveData.squadPartyActive ? 25 : 0);
    saveData.seasonXp += xpEarned;
    while (saveData.seasonXp >= 250 && saveData.seasonTier < 20) {
      saveData.seasonXp -= 250;
      saveData.seasonTier++;
      saveData.credits += 200;
      saveData.coins += 75;
    }
    saveData.accountXp += xpEarned;
    while (saveData.accountXp >= 300) {
      saveData.accountXp -= 300;
      saveData.accountLevel++;
    }

    if (mode === 'ffa' || mode === 'hunt' || mode === 'dom4' || mode === 'dom5') {
      const rpDelta = (victory ? 28 : -8) + kills * 2;
      saveData.rankedRp[mode] = Math.max(0, (saveData.rankedRp[mode] || 1000) + rpDelta);
    }

    const mBounty = saveData.bounties.find(b => b.id === 'b_matches');
    if (mBounty && !mBounty.claimed) {
      mBounty.progress = Math.min(mBounty.target, mBounty.progress + 1);
    }
    if (saveData.autoClaimBounties) {
      saveData.bounties.forEach(b => {
        if (!b.claimed && b.progress >= b.target) {
          b.claimed = true;
          saveData.credits += b.rewardCredits;
          saveData.coins += b.rewardCoins;
          saveData.accountXp += b.rewardXp;
        }
      });
    }

    saveData.matchLog.unshift({
      id: `${Date.now()}`,
      mode,
      hero: hero.n,
      map: MAPS[mapI].n,
      kills,
      score,
      creditsEarned: crEarned,
      victory,
      highlight: `${kills}K · +${crEarned} Cr`,
      ts: Date.now(),
    });
    if (saveData.matchLog.length > 20) saveData.matchLog.length = 20;

    let openOrbNow = false;
    saveData.matchesSinceJackpot++;
    if (saveData.matchesSinceJackpot >= 5) {
      saveData.matchesSinceJackpot = 0;
      openOrbNow = true;
    }

    save(true);
    refreshAllUi();
    syncCrystalHud();

    if (document.pointerLockElement) document.exitPointerLock();
    if (touch) {
      $('tc').style.display = 'none';
    }
    showFade('ov', 'flex');
    $('pauseBar').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
    const statsP = document.getElementById('statsPanel');
    if (statsP) statsP.style.display = 'block';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'block';
    $('t').textContent = t;
    $('s').style.display = 'block';
    $('s').textContent =
      s +
      ` · +${crEarned} Cr · +${coinsEarned} Coins` +
      (inStory && !storyFinished ? ' — click PLAY to retry chapter' : ' — click PLAY to play again');
    $('cfg').style.display = 'flex';
    if (mode === 'waves' && !inStory) {
      submitWavesRun(victory);
    }
    if (openOrbNow) {
      openJackpotOrbModal(saveData, uiSyncCtx);
    }
  }

  function pauseGame(statusMsg?: string) {
    if (state !== 'play') return;
    state = 'pause';
    clearInputs();
    gpNavGuard = performance.now() + 260;
    save();
    refreshAllUi();
    syncCrystalHud();
    if (document.pointerLockElement) document.exitPointerLock();
    if (touch) {
      $('tc').style.display = 'none';
    }
    $('cfg').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
    const statsP = document.getElementById('statsPanel');
    if (statsP) statsP.style.display = 'none';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'none';
    $('pauseBar').style.display = 'flex';
    $('t').textContent = 'PAUSED';
    $('s').style.display = 'block';
    $('s').textContent =
      statusMsg || (dev === 'g' ? 'Press A / Start or click RESUME' : 'Click RESUME to continue');
    showFade('ov', 'flex');
  }

  function resumeGame() {
    if (state !== 'pause') return;
    ensureAudio();
    lastInputAt = performance.now();
    antiAfkBotActive = false;
    $('pauseBar').style.display = 'none';
    state = 'play';
    syncCrystalHud();
    if (dev === 'p') {
      lockPointer();
    } else if (touch) {
      hideFade('ov', 220);
      $('tc').style.display = 'block';
    } else {
      hideFade('ov', 220);
    }
  }

  function goMainMenu() {
    state = 'menu';
    mp.disconnect();
    clearInputs();
    clearAllEntities();
    resetRunVisuals();
    save();
    refreshAllUi();
    syncModeWorldObjects();
    if (document.pointerLockElement) document.exitPointerLock();
    $('pauseBar').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
    const statsP = document.getElementById('statsPanel');
    if (statsP) statsP.style.display = 'block';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'block';
    $('t').textContent = 'THE ARTIFACT';
    $('s').style.display = 'block';
    $('s').textContent =
      dev === 'g'
        ? 'Press A / Start or click PLAY NOW'
        : touch
          ? 'Tap PLAY NOW'
          : 'Click PLAY NOW';
    $('cfg').style.display = 'flex';
    showFade('ov', 'flex');
    fetchLeaderboards();
    refreshServerCounts();
  }

  function launchPlay() {
    if (!dev) return;
    ensureAudio();
    const h = curHero();
    if (!isHeroPlayable(h)) {
      showWipToast(`Unlock ${h.n} (${heroCreditsPrice(h)} Cr) or pick an unlocked hero!`);
      return;
    }
    if (state === 'card' && dlgNext()) return;
    if (state === 'card' && storyFinished) {
      storyFinished = false;
      inStory = false;
      end('VICTORY!', 'Story Complete · Score ' + score, true);
      return;
    }
    if (mode === 'story' && state !== 'pause' && state !== 'card' && !(state === 'over' && inStory)) {
      startStory();
      return;
    }
    if (state === 'card' || (state === 'over' && inStory && mode === 'story')) {
      beginChap();
    } else if (state === 'pause') {
      resumeGame();
      return;
    } else {
      start();
    }
    if (dev === 'p') {
      lockPointer();
    } else if (touch) {
      hideFade('ov', 220);
      $('tc').style.display = 'block';
    } else {
      hideFade('ov', 220);
    }
  }

  function toggleScope(force?: boolean) {
    if (state !== 'play') return;
    scoped = force !== undefined ? force : !scoped;
    const el = document.getElementById('scopeOverlay');
    const tag = document.getElementById('scopeZoomTag');
    const wName = activeWeaponProfile().n;
    if (el) {
      el.style.display = scoped ? 'block' : 'none';
    }
    if (tag) {
      tag.textContent = wName === 'Sniper' ? `${scopeZoom}x` : wName === 'Crossbow' ? '2.5x' : 'ADS';
    }
  }

  function toggleStance() {
    const h = curHero();
    saveData.dualStance[h.id] = !saveData.dualStance[h.id];
    save();
    setSkin();
    refreshHeroRosterUI();
    showWipToast(isDualStance() ? `⚔️ ${h.kit.weaponName.toUpperCase()}` : `🔫 ${WP().n.toUpperCase()}`);
  }

  function activeWeaponProfile(): ShopWeaponDef {
    if (!isDualStance()) return WP();
    const k = curHero().kit;
    return {
      n: k.weaponName,
      p: 0,
      d: k.weaponDmg,
      r: k.weaponRate,
      m: MAG,
      l: 1,
      isBolt: curHero().id === 'zephyr',
      s: 'Signature Hero Stance',
    };
  }

  function reload() {
    if (reloadT <= 0 && ammo < MAG) reloadT = WP().reloadSec || 1.2;
  }

  function applyDamageToTargetObj(
    obj: THREE.Object3D,
    hitPoint: THREE.Vector3,
    wpn: ShopWeaponDef
  ) {
    const st = getStats();
    const isHead = hitPoint.y > (obj.parent ? obj.position.y : obj.position.y) + 1.45;
    const mult = isHead ? 1.5 : 1;

    if (obj.userData.remoteId) {
      const rid = String(obj.userData.remoteId);
      const r = remoteAvatars.get(rid);
      if (r && (r.team === 'ffa' || r.team !== myTeam)) {
        hits++;
        st.totalHits++;
        $('hm').style.opacity = '1';
        hitT = 0.12;
        sfx(isHead ? 960 : 620, 0.06, 'square', 0.07);
        const dmg = Math.round(wpn.d * 25 * mult);
        mp.sendHit(rid, dmg);
      }
      return;
    }

    const e = obj.userData.e as (EnemyObj & TargetObj & BotObj) | undefined;
    if (!e) return;
    const rootY = e.m ? e.m.position.y : 0;
    const headHit = hitPoint.y > rootY + 1.45;
    const hMult = headHit ? 1.5 : 1;

    $('hm').style.opacity = '1';
    hitT = 0.12;
    sfx(headHit ? 960 : 600, 0.06, 'square', 0.06);

    if (e.tg) {
      hits++;
      st.totalHits++;
      score++;
      if (hits % 10 === 0) gain(1);
      tele(e);
    } else if (e.bot) {
      if (e.team !== 'ffa' && e.team === myTeam) return;
      hits++;
      st.totalHits++;
      e.hp -= Math.round(25 * wpn.d * hMult);
      if (e.hp <= 0) {
        awardElim(true);
        e.hp = 100;
        place(e);
        sfx(300, 0.2, 'triangle', 0.12);
      }
    } else {
      hits++;
      st.totalHits++;
      e.hp -= wpn.d * hMult;
      if (mode === 'story' && chap === 1 && ti < TS.length - 1 && e.hp < 1) {
        e.hp = 1;
      }
      flashE(e.m, 1);
      e.f = 0.06;
      if (e.hp <= 0) {
        removeEnemy(e);
        awardElim(false, !!e.boss, e.kind === 'gun');
        sfx(300, 0.2, 'triangle', 0.12);
      }
    }

    // Lyra Passive: Luminous Prism bounces chip arc to nearest second enemy
    if (curHero().id === 'lyra' && e.m) {
      const src = e.m.position;
      for (const other of enemies.slice()) {
        if (other !== e && other.m.position.distanceTo(src) < 8) {
          addTr(src.clone().setY(1.2), other.m.position.clone().setY(1.2), 0xf6d860);
          other.hp -= wpn.d * 0.45;
          if (other.hp <= 0 && !(mode === 'story' && chap === 1 && ti < TS.length - 1)) {
            removeEnemy(other);
            awardElim(false, !!other.boss, other.kind === 'gun');
          }
          break;
        }
      }
    }
  }

  function shootRay(wpn: ShopWeaponDef) {
    const baseSp = wpn.sp || 0;
    const sp = scoped ? baseSp * 0.2 : baseSp;
    rc.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp), cam);
    const shootables: THREE.Object3D[] = [];
    enemies.forEach(e => shootables.push(e.m));
    targets.forEach(t => shootables.push(t.m));
    bots.forEach(b => shootables.push(b.m));
    remoteAvatars.forEach(r => shootables.push(r.m));
    solids.forEach(s => shootables.push(s));

    const hitsList = rc.intersectObjects(shootables, true);
    const minDist =
      view === 3 && me
        ? Math.max(0, cam.position.distanceTo(new THREE.Vector3(me.position.x, cam.position.y, me.position.z)) - 0.35)
        : 0;
    const filtered = hitsList.filter(it => it.distance >= minDist);

    const isSniper = wpn.n === 'Sniper';
    const maxPierce = isSniper ? 3 : 1;
    let hitCount = 0;
    let endPoint = new THREE.Vector3(0, 0, -60).applyMatrix4(cam.matrixWorld);
    const hitRoots = new Set<object>();

    for (const h of filtered) {
      const rootObj = h.object.userData.e || h.object.userData.remoteId;
      if (!rootObj) {
        endPoint = h.point;
        break; // stopped by solid wall
      }
      if (hitRoots.has(rootObj as object)) continue;
      hitRoots.add(rootObj as object);
      applyDamageToTargetObj(h.object, h.point, wpn);
      endPoint = h.point;
      hitCount++;
      if (hitCount >= maxPierce) break;
    }

    const from =
      view === 3 && me
        ? new THREE.Vector3(me.position.x, 1.2, me.position.z)
        : new THREE.Vector3(0.25, -0.2, -0.9).applyMatrix4(cam.matrixWorld);
    const trCol = curHero().id === 'void' || isSniper ? curC().gl || 0xffdd88 : 0xffdd88;
    addTr(from, endPoint, trCol);
    if (mp.connected) {
      mp.sendShoot(from.x, from.y, from.z, endPoint.x, endPoint.y, endPoint.z, trCol, false);
    }
    if (ammo <= 0 && mode !== 'train') reload();
  }

  function shoot() {
    if (fireT > 0) return;
    if (mode !== 'train') {
      if (ammo <= 0 || reloadT > 0) return;
      ammo--;
    }
    const wpn = activeWeaponProfile();
    shots++;
    getStats().totalShots++;
    shotAt = performance.now();
    fireT = (rapid > 0 ? 0.5 : 1) * wpn.r;
    recoil = 1;
    pitch = Math.min(1.5, pitch + (wpn.n === 'Sniper' ? 0.025 : 0.012));
    yaw += (Math.random() - 0.5) * (scoped ? 0.002 : 0.008);
    mf.intensity = 3;
    sfx(wpn.isBolt ? 460 : wpn.n === 'Sniper' ? 95 : 180, wpn.n === 'Sniper' ? 0.18 : 0.12, 'sawtooth', 0.15);

    if (wpn.isBolt) {
      const col = curC().ac || 0x4dffb8;
      spawnPlayerBolt(wpn.d, col, 64, scoped ? 0.003 : 0.014, curHero().id === 'zephyr', 2);
      if (mp.connected) {
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
        const startP = cam.position.clone().addScaledVector(dir, 0.8);
        const endP = startP.clone().addScaledVector(dir, 30);
        mp.sendShoot(startP.x, startP.y, startP.z, endP.x, endP.y, endP.z, col, true);
      }
    } else {
      const np = wpn.pl || 1;
      for (let pi = 0; pi < np; pi++) shootRay(wpn);
    }
    if (ammo <= 0 && mode !== 'train') reload();
  }

  function trySlide() {
    const spNow = Math.hypot(vx, vz);
    if (spNow > 4.4 && sld <= 0 && cam.position.y <= eh + 0.28) {
      sld = 0.72;
      const boost = Math.max(spNow * 1.32, 12.8 * (curHero().spd || 1));
      slx = (vx / spNow) * boost;
      slz = (vz / spNow) * boost;
      eh = Math.min(eh, 1.32);
      sfx(145, 0.09, 'triangle', 0.055);
    }
  }

  // Input Device Picker
  function pick(d: Exclude<DeviceMode, null>) {
    ensureAudio();
    dev = d;
    touch = d === 'm';
    $('pick').style.display = 'none';
    $('gpc').style.display = d === 'p' ? 'grid' : 'none';
    $('gcWrap').style.display = d === 'g' ? 'flex' : 'none';
    $('gc').style.display = d === 'g' ? 'grid' : 'none';
    $('gm').style.display = d === 'm' ? 'block' : 'none';
    $('gpBadge').style.display = d === 'g' ? 'block' : 'none';
    $('cp2').classList.toggle('on', d === 'p');
    $('cm2').classList.toggle('on', d === 'm');
    $('cg2').classList.toggle('on', d === 'g');

    if (state !== 'pause') {
      $('cfg').style.display = 'flex';
    }
    $('s').style.display = 'block';
    $('s').textContent =
      d === 'g'
        ? 'Press A / Start or click PLAY NOW'
        : touch
          ? 'Tap PLAY NOW'
          : 'Click PLAY NOW';

    if (touch) {
      document.body.classList.add('mob');
      try {
        const de = document.documentElement;
        if (de.requestFullscreen) {
          de.requestFullscreen()
            .then(() => {
              const scr = screen as Screen & {orientation?: {lock?: (o: string) => Promise<void>}};
              scr.orientation?.lock?.('landscape').catch(() => {});
            })
            .catch(() => {});
        }
      } catch {
        // ignore fullscreen errors
      }
    } else {
      document.body.classList.remove('mob');
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
    updateGamepadUI();
  }

  $('cp').onclick = e => {
    e.stopPropagation();
    pick('p');
  };
  $('cm').onclick = e => {
    e.stopPropagation();
    pick('m');
  };
  $('cg').onclick = e => {
    e.stopPropagation();
    pick('g');
  };
  $('cp2').onclick = e => {
    e.stopPropagation();
    pick('p');
  };
  $('cm2').onclick = e => {
    e.stopPropagation();
    pick('m');
  };
  $('cg2').onclick = e => {
    e.stopPropagation();
    pick('g');
  };

  $('playBtn').onclick = e => {
    e.stopPropagation();
    launchPlay();
  };
  $('resumeBtn').onclick = e => {
    e.stopPropagation();
    resumeGame();
  };
  $('pauseMenuBtn').onclick = e => {
    e.stopPropagation();
    goMainMenu();
  };
  const dlBtn = document.getElementById('dlHtml');
  if (dlBtn) {
    dlBtn.onclick = e => {
      e.stopPropagation();
      const a = document.createElement('a');
      a.href = '/the-artifact.html';
      a.download = 'THE_ARTIFACT.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
  }

  $('ov').onclick = e => {
    if (!dev) return;
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('.mc') ||
      target.closest('#cfg') ||
      target.closest('#statsPanel') ||
      target.closest('#lbPanel') ||
      target.closest('#topSaveBar')
    ) {
      if (state !== 'card') return;
    }
    launchPlay();
  };

  const onPointerLockChange = () => {
    if (dev !== 'p') return;
    const L = !!document.pointerLockElement;
    if (L) {
      hideFade('ov', 220);
    } else if (state === 'play') {
      pauseGame();
    }
  };
  const onPointerLockError = () => {
    if (dev === 'p' && state === 'play' && !document.pointerLockElement) {
      pauseGame('Cursor lock blocked — wait 1s & click RESUME');
    }
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);
  document.addEventListener('pointerlockerror', onPointerLockError);

  const markActiveInput = () => {
    lastInputAt = performance.now();
    antiAfkBotActive = false;
  };

  const triggerBindPress = (code: string) => {
    if (state !== 'play') return;
    markActiveInput();
    const kb = getKb();
    if (code === kb.fire) down = true;
    if (code === kb.scope) toggleScope();
    if (code === kb.reload) reload();
    if (code === kb.view) view = view === 1 ? 3 : 1;
    if (code === kb.skill) useAb();
    if (code === kb.skill2) useSkill2();
    if (code === kb.ult) useUlt();
    if (code === kb.stance) toggleStance();
    if (code === kb.quickChat) toggleQuickChat();
    if (code === kb.crouch) trySlide();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    markActiveInput();
    if (listeningBind) {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        listeningBind = null;
        refreshKeybindsModal();
        return;
      }
      applyKeyBind(listeningBind, e.code);
      return;
    }
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      if (e.code === 'Escape') (document.activeElement as HTMLElement).blur();
      return;
    }
    if (e.code === 'Escape') {
      if (isModalOpen('qcMenu')) {
        closeQuickChat();
        return;
      }
      if (isModalOpen('cmpModal')) {
        closeCompareModal();
        return;
      }
      if (isModalOpen('kbModal')) {
        closeKeybindsModal();
        return;
      }
      if (isModalOpen('xhModal')) {
        hideFade('xhModal', 180);
        return;
      }
      if (isModalOpen('hubModal')) {
        hideFade('hubModal', 180);
        return;
      }
      if (isModalOpen('saveModal')) {
        hideFade('saveModal', 180);
        return;
      }
      if (isModalOpen('shop')) {
        pauseShopSkinPreview();
        hideFade('shop', 180);
        return;
      }
    }
    const firstPress = !keys[e.code];
    keys[e.code] = 1;
    if (state === 'play' && firstPress && isModalOpen('qcMenu')) {
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (m) {
        const idx = Number(m[1]) - 1;
        if (idx >= 0 && idx < QUICK_CHAT_PRESETS.length) {
          e.preventDefault();
          sendQuickChat(idx);
          return;
        }
      }
    }
    if (state === 'play' && firstPress) {
      triggerBindPress(e.code);
    }
    if (e.code === 'Space' || (state === 'play' && Object.values(getKb()).includes(e.code))) {
      e.preventDefault();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = 0;
    if (e.code === getKb().fire && dev === 'p') down = false;
  };
  const onMouseDown = (e: MouseEvent) => {
    markActiveInput();
    const mCode = 'Mouse' + e.button;
    if (listeningBind) {
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('#kbClose') || target.closest('#kbReset'))) return;
      e.preventDefault();
      e.stopPropagation();
      applyKeyBind(listeningBind, mCode);
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && (target.closest('#qcMenu') || target.closest('#bq'))) return;
    keys[mCode] = 1;
    if (dev === 'p' && state === 'play') {
      triggerBindPress(mCode);
    }
  };
  const onMouseUp = (e: MouseEvent) => {
    const mCode = 'Mouse' + e.button;
    keys[mCode] = 0;
    if (mCode === getKb().fire) down = false;
  };
  const onWheel = (e: WheelEvent) => {
    if (state === 'play' && scoped && activeWeaponProfile().n === 'Sniper') {
      e.preventDefault();
      scopeZoom = scopeZoom === 2.5 ? 5 : 2.5;
      const tag = document.getElementById('scopeZoomTag');
      if (tag) tag.textContent = `${scopeZoom}x`;
      sfx(760, 0.04, 'triangle', 0.04);
    }
  };
  const onContextMenu = (e: MouseEvent) => {
    if (listeningBind || state === 'play') e.preventDefault();
  };
  const onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement) {
      markActiveInput();
      const sens = 0.0022 * (saveData.settings.mouseSens || 1) * (scoped ? (scopeZoom === 5 ? 0.35 : 0.55) : 1);
      yaw -= e.movementX * sens;
      pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * sens));
    }
  };
  const onWindowBlur = () => {
    clearInputs();
  };
  const onBeforeUnload = () => {
    mp.disconnect();
    save();
  };

  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('mousedown', onMouseDown);
  addEventListener('mouseup', onMouseUp);
  addEventListener('wheel', onWheel, {passive: false});
  addEventListener('mousemove', onMouseMove);
  addEventListener('contextmenu', onContextMenu);
  addEventListener('blur', onWindowBlur);
  addEventListener('beforeunload', onBeforeUnload);

  // Mobile Touch Controls
  const mv = {x: 0, y: 0};
  const jz = $('jz');
  const lz = $('lz');
  const jr = $('jr');
  const jk = $('jk');
  const NP: AddEventListenerOptions = {passive: false};
  let jo: {x: number; y: number} | null = null;
  let jid = -1;
  let lid = -1;
  let lx = 0;
  let ly = 0;

  const onJzStart = (e: TouchEvent) => {
    e.preventDefault();
    markActiveInput();
    const t = e.changedTouches[0];
    jid = t.identifier;
    jo = {x: t.clientX, y: t.clientY};
    jr.style.display = 'block';
    jr.style.left = jo.x - 50 + 'px';
    jr.style.top = jo.y - 50 + 'px';
  };
  const onJzMove = (e: TouchEvent) => {
    e.preventDefault();
    markActiveInput();
    if (!jo) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === jid) {
        let dx = (t.clientX - jo.x) / 50;
        let dy = (t.clientY - jo.y) / 50;
        const l = Math.max(1, Math.hypot(dx, dy));
        dx /= l;
        dy /= l;
        mv.x = dx;
        mv.y = dy;
        jk.style.transform = 'translate(' + dx * 35 + 'px,' + dy * 35 + 'px)';
      }
    }
  };
  const onJzEnd = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === jid) {
        jid = -1;
        mv.x = mv.y = 0;
        jr.style.display = 'none';
        jk.style.transform = '';
      }
    }
  };
  jz.addEventListener('touchstart', onJzStart, NP);
  jz.addEventListener('touchmove', onJzMove, NP);
  jz.addEventListener('touchend', onJzEnd);
  jz.addEventListener('touchcancel', onJzEnd);

  const onLzStart = (e: TouchEvent) => {
    e.preventDefault();
    markActiveInput();
    const t = e.changedTouches[0];
    lid = t.identifier;
    lx = t.clientX;
    ly = t.clientY;
  };
  const onLzMove = (e: TouchEvent) => {
    e.preventDefault();
    markActiveInput();
    const sens = 0.006 * (scoped ? 0.5 : 1);
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === lid) {
        yaw -= (t.clientX - lx) * sens;
        pitch = Math.max(-1.5, Math.min(1.5, pitch - (t.clientY - ly) * sens));
        lx = t.clientX;
        ly = t.clientY;
      }
    }
  };
  const onLzEnd = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === lid) lid = -1;
    }
  };
  lz.addEventListener('touchstart', onLzStart, NP);
  lz.addEventListener('touchmove', onLzMove, NP);
  lz.addEventListener('touchend', onLzEnd);
  lz.addEventListener('touchcancel', onLzEnd);

  const touchBtnCleanups: (() => void)[] = [];
  function btn(id: string, on: () => void, off?: () => void) {
    const b = document.getElementById(id);
    if (!b) return;
    const onStart = (e: TouchEvent) => {
      e.preventDefault();
      markActiveInput();
      on();
    };
    const onEnd = (e: TouchEvent) => {
      e.preventDefault();
      if (off) off();
    };
    b.addEventListener('touchstart', onStart, NP);
    b.addEventListener('touchend', onEnd, NP);
    b.addEventListener('touchcancel', onEnd, NP);
    touchBtnCleanups.push(() => {
      b.removeEventListener('touchstart', onStart);
      b.removeEventListener('touchend', onEnd);
      b.removeEventListener('touchcancel', onEnd);
    });
  }

  btn(
    'bf',
    () => {
      down = true;
    },
    () => {
      down = false;
    }
  );
  btn('bscope', () => toggleScope());
  btn(
    'bj',
    () => {
      touchJump = true;
    },
    () => {
      touchJump = false;
    }
  );
  btn('br', reload);
  btn(
    'bs',
    () => {
      touchSprint = true;
    },
    () => {
      touchSprint = false;
    }
  );
  btn('bv', () => {
    view = view === 1 ? 3 : 1;
  });
  btn('ba', useAb);
  btn('ba2', useSkill2);
  btn('bult', useUlt);
  btn('bstance', toggleStance);
  btn(
    'bc',
    () => {
      touchCrouch = true;
      trySlide();
    },
    () => {
      touchCrouch = false;
    }
  );
  btn('bp', pauseGame);
  $('bp').onclick = e => {
    e.stopPropagation();
    pauseGame();
  };
  btn('bq', toggleQuickChat);
  const bqEl = document.getElementById('bq');
  if (bqEl) {
    bqEl.onclick = e => e.stopPropagation();
  }
  btn(
    'bcapture',
    () => {
      touchCapture = true;
    },
    () => {
      touchCapture = false;
    }
  );
  const capturePromptEl = document.getElementById('capturePrompt');
  if (capturePromptEl) {
    const stopPromptMouse = (e: MouseEvent) => e.stopPropagation();
    capturePromptEl.addEventListener('mousedown', stopPromptMouse);
    touchBtnCleanups.push(() => capturePromptEl.removeEventListener('mousedown', stopPromptMouse));
  }
  const captureBtnEl = document.getElementById('captureBtn');
  if (captureBtnEl) {
    const onCapDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      markActiveInput();
      captureBtnHeld = true;
    };
    const onCapUp = (e: PointerEvent) => {
      e.stopPropagation();
      captureBtnHeld = false;
    };
    captureBtnEl.addEventListener('pointerdown', onCapDown);
    captureBtnEl.addEventListener('pointerup', onCapUp);
    captureBtnEl.addEventListener('pointerleave', onCapUp);
    captureBtnEl.addEventListener('pointercancel', onCapUp);
    touchBtnCleanups.push(() => {
      captureBtnEl.removeEventListener('pointerdown', onCapDown);
      captureBtnEl.removeEventListener('pointerup', onCapUp);
      captureBtnEl.removeEventListener('pointerleave', onCapUp);
      captureBtnEl.removeEventListener('pointercancel', onCapUp);
    });
  }

  // Gamepad polling & live connection state
  function getActiveGamepad(): Gamepad | null {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (gp && gp.connected) return gp;
      }
    } catch {
      // ignore if restricted
    }
    return null;
  }

  function updateGamepadUI() {
    const gp = getActiveGamepad();
    const text = gp
      ? '🎮 Connected: ' + gp.id.slice(0, 28)
      : '🎮 Connect a controller & press any button';
    if (text !== gpLastText) {
      gpLastText = text;
      const st = $('gpStatus');
      st.textContent = text;
      st.classList.toggle('ok', !!gp);
      $('gpBadge').textContent = gp ? '🎮 PAD OK' : '🎮 NO PAD';
      $('gpBadge').style.borderColor = gp ? '#4dff88' : '#ffd24a';
      $('gpBadge').style.color = gp ? '#4dff88' : '#ffd24a';
    }
  }

  const onGamepadChange = () => updateGamepadUI();
  addEventListener('gamepadconnected', onGamepadChange);
  addEventListener('gamepaddisconnected', onGamepadChange);

  function deadzone(v: number, dz = 0.16): number {
    if (Math.abs(v) < dz) return 0;
    const sign = Math.sign(v);
    const mag = (Math.abs(v) - dz) / (1 - dz);
    return sign * mag;
  }

  function pollGamepad(dt: number): {mx: number; my: number; sprint: boolean; jump: boolean; crouch: boolean; capture: boolean} {
    updateGamepadUI();
    const gp = getActiveGamepad();
    if (!gp) {
      gpZoom = false;
      return {mx: 0, my: 0, sprint: false, jump: false, crouch: false, capture: false};
    }
    const btns = gp.buttons.map(b => b.pressed || b.value > 0.5);
    const justPressed = (idx: number) => !!btns[idx] && !prevGpBtns[idx];
    const now = performance.now();

    let consumeJump = false;

    if (dev === 'g' && now > gpNavGuard) {
      if (state === 'play') {
        const rx = deadzone(gp.axes[2] || 0);
        const ry = deadzone(gp.axes[3] || 0);
        if (rx !== 0 || ry !== 0 || btns.some(Boolean)) markActiveInput();

        const sens = GP_SENS[saveData.settings.gpSens] * (gpZoom || scoped ? 0.55 : 1);
        const cx = Math.sign(rx) * (0.4 * Math.abs(rx) + 0.6 * rx * rx);
        const cy = Math.sign(ry) * (0.4 * Math.abs(ry) + 0.6 * ry * ry);
        yaw -= cx * sens * dt;
        pitch = Math.max(-1.5, Math.min(1.5, pitch - cy * sens * 0.78 * dt));

        const rtVal = gp.buttons[7] ? gp.buttons[7].value : 0;
        down = rtVal > 0.25 || !!btns[7];
        const ltVal = gp.buttons[6] ? gp.buttons[6].value : 0;
        const ltNow = ltVal > 0.25 || !!btns[6];
        if (ltNow !== gpZoom) {
          gpZoom = ltNow;
          toggleScope(ltNow);
        }

        if (isModalOpen('qcMenu')) {
          const total = QUICK_CHAT_PRESETS.length;
          if (justPressed(12)) {
            qcSel = (qcSel - 2 + total) % total;
            renderQuickChatMenu();
          } else if (justPressed(13)) {
            qcSel = (qcSel + 2) % total;
            renderQuickChatMenu();
          } else if (justPressed(14)) {
            qcSel = (qcSel - 1 + total) % total;
            renderQuickChatMenu();
          } else if (justPressed(15)) {
            qcSel = (qcSel + 1) % total;
            renderQuickChatMenu();
          } else if (justPressed(0) || justPressed(2)) {
            sendQuickChat(qcSel);
            consumeJump = true;
          } else if (justPressed(1)) {
            closeQuickChat();
          }
        } else {
          if (justPressed(12)) openQuickChat();
          if (justPressed(13)) useSkill2();
          if (justPressed(14)) toggleStance();
          if (justPressed(15)) useUlt();
          if (justPressed(1)) trySlide();
          if (justPressed(2)) reload();
          if (justPressed(3)) view = view === 1 ? 3 : 1;
          if (justPressed(5)) useAb();
        }
        if (justPressed(10)) gpSprintToggle = !gpSprintToggle;
        if (justPressed(9)) {
          prevGpBtns = btns;
          pauseGame();
          return {mx: 0, my: 0, sprint: false, jump: false, crouch: false, capture: false};
        }
      } else if (
        !isModalOpen('shop') &&
        !isModalOpen('xhModal') &&
        !isModalOpen('kbModal') &&
        !isModalOpen('cmpModal') &&
        !isModalOpen('hubModal') &&
        !isModalOpen('saveModal')
      ) {
        if (justPressed(0) || justPressed(9)) {
          gpNavGuard = now + 260;
          prevGpBtns = btns;
          launchPlay();
          return {mx: 0, my: 0, sprint: false, jump: false, crouch: false, capture: false};
        }
      }
    }

    const ax = deadzone(gp.axes[0] || 0);
    const ay = deadzone(gp.axes[1] || 0);
    if (Math.hypot(ax, ay) > 0.2) markActiveInput();
    if (Math.hypot(ax, ay) < 0.25) gpSprintToggle = false;
    prevGpBtns = btns;

    return {
      mx: ax,
      my: ay,
      sprint: !!btns[4] || gpSprintToggle,
      jump: !consumeJump && !!btns[0],
      crouch: !!btns[1],
      capture: !!btns[2],
    };
  }

  function fxUpdate(dt: number, isSprintingForward: boolean) {
    sht += dt;
    if (sht > 1) {
      sht = 0;
      if (QS[qk].sh) {
        scene.traverse(o => {
          const mesh = o as THREE.Mesh;
          if (
            mesh.isMesh &&
            mesh !== fl &&
            mesh.material &&
            (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial &&
            !mesh.castShadow
          ) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });
      }
    }
    bub.visible = shield > 0 && state === 'play';
    bub.position.set(cam.position.x, 1, cam.position.z);

    for (let i = fxs.length - 1; i >= 0; i--) {
      const q = fxs[i];
      q.t += dt;
      const k = q.t / q.dur;
      q.m.scale.setScalar(1 + k * (q.max - 1));
      (q.m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - Math.min(k, 1));
      if (k >= 1) {
        scene.remove(q.m);
        disposeObj(q.m);
        fxs.splice(i, 1);
      }
    }

    kick = Math.max(0, kick - dt * 3);
    $('hint').style.display = mode === 'story' && chap === 1 && state === 'play' ? 'block' : 'none';
    if (sld > 0) {
      dstT += dt;
      if (dstT > 0.04) {
        dstT = 0;
        puff();
      }
    }

    const bo = enemies.find(e => e.boss);
    $('bh').style.display = bo && state === 'play' ? 'block' : 'none';
    if (bo) {
      $('bh').textContent = bo.nm || 'BOSS';
      $('bh').style.setProperty('--p', Math.max(0, (bo.hp / (bo.mh || 1)) * 100) + '%');
    }

    const baseFov = saveData.settings.fov || 75;
    const horizSpd = Math.hypot(vx, vz);
    const speedFov = horizSpd > 11.2 ? Math.min(4.5, (horizSpd - 11.2) * 0.75) : 0;
    const sp2 = (isSprintingForward ? 7 : 0) + speedFov;
    sprK += (sp2 - sprK) * Math.min(1, 7.5 * dt);
    const wpnName = activeWeaponProfile().n;
    const targetFov =
      scoped && state === 'play'
        ? wpnName === 'Sniper'
          ? scopeZoom === 5
            ? 19
            : 34
          : wpnName === 'Crossbow'
            ? 36
            : Math.max(48, baseFov - 16)
        : baseFov + kick * 18 + sprK + (gpZoom && state === 'play' ? -13 : 0);

    if (Math.abs(cam.fov - targetFov) > 0.05) {
      cam.fov += (targetFov - cam.fov) * Math.min(1, 16 * dt);
      cam.updateProjectionMatrix();
    }
    (gun.material as THREE.MeshStandardMaterial).emissive.setHex(rapid > 0 ? 0xff6a00 : saveData.weaponGlowSync ? curC().gl || 0 : 0);
    const tc = stealthT > 0 ? '#9a5aff' : slow > 0 ? '#6a5cff' : rapid > 0 ? '#ff9a2e' : shield > 0 ? '#44aaff' : '';
    $('fx2').style.background = tc;
    $('fx2').style.opacity = tc ? '0.14' : '0';
  }

  // Main Loop
  let last = performance.now();
  function loop(now: number) {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const gpIn = pollGamepad(dt);
    let sprintForward = false;
    const hero = curHero();
    const st = getStats();

    if (state === 'play') {
      if (touch && innerHeight > innerWidth) {
        ren.render(scene, cam);
        return;
      }

      // 30s Anti-AFK Bot Takeover when idle in-match
      if (now - lastInputAt > 30000) {
        antiAfkBotActive = true;
      }

      let wantCrouch = !!(isBindDown('crouch') || touchCrouch || gpIn.crouch);
      let wantSprint = (isBindDown('sprint') || touchSprint || gpIn.sprint) && !wantCrouch;

      let f = (isBindDown('forward') ? 1 : 0) - (isBindDown('back') ? 1 : 0) - mv.y - gpIn.my;
      let s = (isBindDown('right') ? 1 : 0) - (isBindDown('left') ? 1 : 0) + mv.x + gpIn.mx;

      if (antiAfkBotActive) {
        const p = cam.position;
        let tx = 0;
        let tz = 0;
        let bestD = 9999;
        enemies.forEach(e => {
          const d = Math.hypot(e.m.position.x - p.x, e.m.position.z - p.z);
          if (d < bestD) {
            bestD = d;
            tx = e.m.position.x;
            tz = e.m.position.z;
          }
        });
        bots.forEach(b => {
          if (b.team === 'ffa' || b.team !== myTeam) {
            const d = Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z);
            if (d < bestD) {
              bestD = d;
              tx = b.m.position.x;
              tz = b.m.position.z;
            }
          }
        });
        if (bestD < 999) {
          const desiredYaw = Math.atan2(-(tx - p.x), -(tz - p.z));
          let dy = desiredYaw - yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          yaw += dy * Math.min(1, dt * 6);
          f = bestD > 9 ? 1 : 0;
          wantSprint = bestD > 16;
          antiAfkBotCd -= dt;
          if (bestD < 26 && antiAfkBotCd <= 0) {
            antiAfkBotCd = 0.25;
            shoot();
          }
        } else if (isCrystalMode() && crystalNodes.length) {
          const c = crystalNodes[0];
          const desiredYaw = Math.atan2(-(c.def.x - p.x), -(c.def.z - p.z));
          yaw = desiredYaw;
          f = 1;
        }
      }

      const l = Math.max(1, Math.hypot(f, s));
      f /= l;
      s /= l;
      sprintForward = wantSprint && f > 0.22;

      const relicSpd = saveData.equippedRelic === 'swift' ? 1.06 : 1;
      const phantomSpd = phantomSpdT > 0 ? 1.35 : 1;
      const spdMul = (hero.spd || 1) * relicSpd * phantomSpd;
      const sp = (wantSprint ? 10.4 : wantCrouch && sld <= 0 ? 3.6 : 6.2) * spdMul;

      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const p = cam.position;
      const tx = (-sn * f + cs * s) * sp;
      const tz = (-cs * f - sn * s) * sp;
      const onGround = p.y <= eh + 0.08 && vy <= 0.1;
      const curSp = Math.hypot(vx, vz);
      const hasWish = Math.abs(f) > 0.01 || Math.abs(s) > 0.01;
      const counterStrafe = hasWish && tx * vx + tz * vz < -0.25 ? 32 : 26;
      if (sld > 0) {
        sld -= dt;
        const slFactor = 0.6 + 0.68 * Math.max(0, sld / 0.72);
        vx = slx * slFactor + tx * 0.22;
        vz = slz * slFactor + tz * 0.22;
      } else if (onGround) {
        const gAccel = hasWish ? counterStrafe : 20;
        vx += (tx - vx) * Math.min(1, gAccel * dt);
        vz += (tz - vz) * Math.min(1, gAccel * dt);
      } else if (hasWish) {
        // Projection-based air control preserves slide-jump momentum while allowing responsive strafe turns
        const wLen = Math.hypot(tx, tz) || 1;
        const wx = tx / wLen;
        const wz = tz / wLen;
        const airBoost = hero.id === 'zephyr' ? 1.25 : 1.0;
        const proj = vx * wx + vz * wz;
        const addCap = sp - proj;
        if (addCap > 0) {
          const accelAdd = Math.min(addCap, 34 * airBoost * dt);
          vx += wx * accelAdd;
          vz += wz * accelAdd;
        }
        // Subtle lateral redirect even above cap so mid-air turns feel crisp
        const steer = Math.min(1, 4.2 * airBoost * dt);
        const speedKeep = Math.max(curSp, sp);
        const blendedX = vx + (wx * speedKeep - vx) * steer * 0.35;
        const blendedZ = vz + (wz * speedKeep - vz) * steer * 0.35;
        const blendedLen = Math.hypot(blendedX, blendedZ) || 1;
        vx = (blendedX / blendedLen) * curSp;
        vz = (blendedZ / blendedLen) * curSp;
      } else {
        const drag = Math.max(0, 1 - 0.55 * dt);
        vx *= drag;
        vz *= drag;
      }
      p.x += vx * dt;
      p.z += vz * dt;
      resolve(p, 0.5);
      p.x = Math.max(-38, Math.min(38, p.x));
      p.z = Math.max(-38, Math.min(38, p.z));

      eh += ((wantCrouch || sld > 0 ? 1.1 : 1.7) - eh) * Math.min(1, 15 * dt);
      if (onGround) {
        coyoteT = 0.14;
        airJumpsLeft = hero.id === 'zephyr' ? 1 : 0;
      } else {
        coyoteT = Math.max(0, coyoteT - dt);
      }

      const jumpDown = !!(isBindDown('jump') || touchJump || gpIn.jump);
      if (jumpDown && !prevJumpIn) jumpBuf = 0.16;
      else jumpBuf = Math.max(0, jumpBuf - dt);
      const freshJumpTap = jumpDown && !prevJumpIn;
      prevJumpIn = jumpDown;

      if ((jumpBuf > 0 || (jumpDown && onGround)) && coyoteT > 0) {
        vy = 9.4 * (hero.jmp || 1);
        if (sld > 0) {
          const spCarry = Math.min(18.5 * spdMul, Math.max(curSp * 1.14, 12.6 * spdMul));
          const curH = Math.max(0.01, Math.hypot(vx, vz));
          vx = (vx / curH) * spCarry;
          vz = (vz / curH) * spCarry;
          sld = 0;
          sfx(225, 0.08, 'sine', 0.055);
        }
        coyoteT = 0;
        jumpBuf = 0;
      } else if (freshJumpTap && !onGround && airJumpsLeft > 0) {
        // Zephyr Passive "Tailwind Stride" Double-Jump
        airJumpsLeft--;
        vy = 8.8 * (hero.jmp || 1);
        ring(0x4dffb8, 2.5, 0.3, p.y - 1.2);
        sfx(320, 0.1, 'triangle', 0.06);
      }

      p.y += vy * dt;
      vy -= (vy > 0 ? 24.5 : 30.0) * dt;
      if (p.y <= eh + 0.05 && vy <= 0) {
        if (wasAir) {
          landDip = Math.min(0.18, Math.abs(vy) * 0.011);
        }
        p.y = eh;
        vy = 0;
        wasAir = false;
      } else if (p.y > eh + 0.14) {
        wasAir = true;
      }
      landDip = Math.max(0, landDip - dt * 0.95);

      const targetRoll = -s * 0.022 + (sld > 0 ? 0.028 : 0);
      camRoll += (targetRoll - camRoll) * Math.min(1, 10 * dt);
      if (onGround && curSp > 0.6) {
        walkBob += dt * (sprintForward ? 12.5 : 8.5) * Math.min(1.2, curSp / 7);
      }

      runTimeSec += dt;
      st.totalTimeSec += dt;
      st.timeByHero[hero.n] = (st.timeByHero[hero.n] || 0) + dt;
      statsSaveAcc += dt;
      if (statsSaveAcc >= 2.5) {
        statsSaveAcc = 0;
        save();
      }
      fireT -= dt;
      abCd = Math.max(0, abCd - dt);
      skill2Cd = Math.max(0, skill2Cd - dt);
      ultCd = Math.max(0, ultCd - dt);
      shield = Math.max(0, shield - dt);
      rapid = Math.max(0, rapid - dt);
      slow = Math.max(0, slow - dt);
      stealthT = Math.max(0, stealthT - dt);
      phantomSpdT = Math.max(0, phantomSpdT - dt);

      if (down) shoot();
      if (reloadT > 0) {
        reloadT -= dt;
        if (reloadT <= 0) ammo = MAG;
      }

      // Crossbow / Kunai / Wind Arrow 3D Projectile Simulation
      for (let bi = bolts.length - 1; bi >= 0; bi--) {
        const bl = bolts[bi];
        bl.life -= dt;
        const step = bl.vel.clone().multiplyScalar(dt);
        bl.pos.add(step);
        bl.m.position.copy(bl.pos);

        if (bl.life <= 0 || insideObs(bl.pos.x, bl.pos.z, 0.2)) {
          scene.remove(bl.m);
          disposeObj(bl.m);
          bolts.splice(bi, 1);
          continue;
        }
        if (bl.fromPlayer) {
          let removed = false;
          for (const e of enemies.slice()) {
            if (bl.hitSet.has(e)) continue;
            const d = Math.hypot(e.m.position.x - bl.pos.x, e.m.position.z - bl.pos.z);
            const hitCenterY = e.boss ? 1.8 : 1.1;
            const hitHalfH = e.boss ? 2.2 : 1.3;
            if (d < (e.boss ? 1.65 : 0.9) && Math.abs(bl.pos.y - hitCenterY) < hitHalfH) {
              bl.hitSet.add(e);
              applyDamageToTargetObj(e.m, bl.pos, {n: 'Bolt', p: 0, d: bl.dmg, r: 0.5, m: 6, l: 1, s: ''});
              bl.pierce--;
              if (bl.pierce <= 0) {
                scene.remove(bl.m);
                disposeObj(bl.m);
                bolts.splice(bi, 1);
                removed = true;
                break;
              }
            }
          }
          if (removed) continue;

          for (const b of bots) {
            if (bl.hitSet.has(b) || (b.team !== 'ffa' && b.team === myTeam)) continue;
            const d = Math.hypot(b.m.position.x - bl.pos.x, b.m.position.z - bl.pos.z);
            if (d < 0.9 && Math.abs(bl.pos.y - 1.1) < 1.3) {
              bl.hitSet.add(b);
              applyDamageToTargetObj(b.m, bl.pos, {n: 'Bolt', p: 0, d: bl.dmg, r: 0.5, m: 6, l: 1, s: ''});
              bl.pierce--;
              if (bl.pierce <= 0) {
                scene.remove(bl.m);
                disposeObj(bl.m);
                bolts.splice(bi, 1);
                removed = true;
                break;
              }
            }
          }
          if (removed) continue;

          if (mp.connected) {
            for (const r of remoteAvatars.values()) {
              if (bl.hitSet.has(r) || (r.team !== 'ffa' && r.team === myTeam)) continue;
              const d = Math.hypot(r.m.position.x - bl.pos.x, r.m.position.z - bl.pos.z);
              if (d < 0.95 && Math.abs(bl.pos.y - 1.1) < 1.3) {
                bl.hitSet.add(r);
                mp.sendHit(r.id, Math.round(bl.dmg * 25));
                hits++;
                st.totalHits++;
                $('hm').style.opacity = '1';
                hitT = 0.12;
                sfx(780, 0.06, 'square', 0.07);
                bl.pierce--;
                if (bl.pierce <= 0) {
                  scene.remove(bl.m);
                  disposeObj(bl.m);
                  bolts.splice(bi, 1);
                  removed = true;
                  break;
                }
              }
            }
            if (removed) continue;
          }
        }
      }

      // Stationary Arc Turrets (Milo Skill 1)
      for (let ti2 = turrets.length - 1; ti2 >= 0; ti2--) {
        const tr = turrets[ti2];
        tr.life -= dt;
        tr.cd -= dt;
        if (tr.life <= 0) {
          scene.remove(tr.m);
          disposeObj(tr.m);
          turrets.splice(ti2, 1);
          continue;
        }
        if (tr.cd <= 0) {
          let fired = false;
          for (const e of enemies.slice()) {
            if (e.m.position.distanceTo(tr.pos) < 18) {
              addTr(tr.pos.clone().setY(0.75), e.m.position.clone().setY(1.1), 0x3be8ff);
              e.hp -= 1.2;
              if (e.hp <= 0 && !(mode === 'story' && chap === 1 && ti < TS.length - 1)) {
                removeEnemy(e);
                awardElim(false, !!e.boss, e.kind === 'gun');
              }
              fired = true;
              break;
            }
          }
          if (!fired) {
            for (const b of bots) {
              if ((b.team === 'ffa' || b.team !== myTeam) && b.m.position.distanceTo(tr.pos) < 18) {
                addTr(tr.pos.clone().setY(0.75), b.m.position.clone().setY(1.1), 0x3be8ff);
                b.hp -= tr.dmg;
                if (b.hp <= 0) {
                  awardElim(true);
                  b.hp = 100;
                  place(b);
                }
                fired = true;
                break;
              }
            }
          }
          tr.cd = fired ? 0.55 : 0.2;
        }
      }

      // Stationary Gravity Mines (Milo Skill 2)
      for (let mi = mines.length - 1; mi >= 0; mi--) {
        const mn = mines[mi];
        mn.life -= dt;
        let detonate = false;
        enemies.forEach(e => {
          if (e.m.position.distanceTo(mn.pos) < 2.8) detonate = true;
        });
        bots.forEach(b => {
          if ((b.team === 'ffa' || b.team !== myTeam) && b.m.position.distanceTo(mn.pos) < 2.8) detonate = true;
        });
        if (detonate) {
          aoeDamage(mn.pos.x, mn.pos.z, mn.radius, 3.2, 48, 3.2, 3.5);
          ringAt(mn.pos.x, mn.pos.z, 0xb47bff, mn.radius, 0.55);
          sfx(120, 0.25, 'sawtooth', 0.14);
          scene.remove(mn.m);
          disposeObj(mn.m);
          mines.splice(mi, 1);
        } else if (mn.life <= 0) {
          scene.remove(mn.m);
          disposeObj(mn.m);
          mines.splice(mi, 1);
        }
      }

      for (const e of enemies) {
        if (enemyAI(e, dt, p)) continue;
      }

      // WebSocket Multiplayer Sync + Crystal Capture Simulation
      if (mode === 'ffa' || mode === 'hunt' || mode === 'dom4' || mode === 'dom5') {
        if (mp.connected) {
          mp.sendState({
            name: saveData.playerName,
            heroId: hero.id,
            skinIdx: saveData.equippedSkin[hero.n] || 0,
            chromaIdx: saveData.equippedChroma[hero.n] ?? -1,
            team: myTeam,
            x: p.x,
            y: p.y,
            z: p.z,
            yaw,
            pitch,
            hp: Math.max(0, Math.ceil(hp)),
            maxHp: mhp(),
            kills,
            deaths: 0,
            spr: sprintForward,
            sl: sld > 0,
            air: p.y > eh + 0.3,
            stealth: stealthT > 0,
            shield: shield > 0,
          });
          syncRemoteAvatarMeshes(latestRemotePlayers);
          remoteAvatars.forEach(av => {
            av.m.position.lerp(av.targetPos, Math.min(1, dt * 14));
            let dYaw = av.targetYaw - av.m.rotation.y;
            dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
            av.m.rotation.y += dYaw * Math.min(1, dt * 14);
            animAv(av.m, dt, 1);
          });
        }

        const timeSec = now / 1000;
        const crystalModeActive = isCrystalMode();
        let huntNearNode: CrystalMeshNode | null = null;
        let huntNearDist = 4.2;
        let nearestAnyActiveNode: CrystalMeshNode | null = null;
        let nearestAnyDist = Infinity;

        crystalNodes.forEach(node => {
          if (mode === 'hunt' && !mp.connected && !node.state.active) {
            const left = huntCooldowns.get(node.def.id);
            if (left !== undefined) {
              const nextT = left - dt;
              if (nextT <= 0) {
                huntCooldowns.delete(node.def.id);
                node.state.active = true;
                node.state.owner = 'neutral';
                node.state.progress = 0;
                syncCrystalHud();
              } else {
                huntCooldowns.set(node.def.id, nextT);
              }
            }
          }
          updateCrystalVisual(node, timeSec, crystalModeActive);
          if (!crystalModeActive) return;

          const dist = Math.hypot(p.x - node.def.x, p.z - node.def.z);
          if (mode === 'hunt') {
            if (node.state.active) {
              if (dist < nearestAnyDist) {
                nearestAnyDist = dist;
                nearestAnyActiveNode = node;
              }
              if (dist < huntNearDist) {
                huntNearDist = dist;
                huntNearNode = node;
              }
            }
          } else if (mode === 'dom4' || mode === 'dom5') {
            if (node.state.active && dist < 3.4) {
              if (mp.connected) {
                crystalTouchAcc += dt;
                if (crystalTouchAcc >= 0.2) {
                  crystalTouchAcc = 0;
                  mp.sendCrystalTouch(node.def.id);
                }
              } else {
                soloCrystalAcc += dt;
                if (soloCrystalAcc >= 0.15) {
                  soloCrystalAcc = 0;
                  const dir = myTeam === 'void' ? -1 : 1;
                  node.state.progress = Math.max(-100, Math.min(100, node.state.progress + dir * 12));
                  if (Math.abs(node.state.progress) >= 100) {
                    const prevOwner = node.state.owner;
                    node.state.owner = dir > 0 ? 'nova' : 'void';
                    if (prevOwner !== node.state.owner) {
                      st.crystalsCaptured++;
                      const cbBounty = saveData.bounties.find(b => b.id === 'b_crystals');
                      if (cbBounty && !cbBounty.claimed) {
                        cbBounty.progress = Math.min(cbBounty.target, cbBounty.progress + 1);
                      }
                      if (node.state.owner === 'nova') mpScoreNova += 20;
                      else mpScoreVoid += 20;
                      ringAt(node.def.x, node.def.z, 0xffd24a, 6, 0.5);
                      sfx(880, 0.16, 'triangle', 0.08);
                    }
                  }
                  syncCrystalHud();
                }
              }
            }
          }
        });

        const capPromptEl = document.getElementById('capturePrompt');
        const capRingEl = document.getElementById('captureRingFill');
        const capLabelEl = document.getElementById('captureLabel');
        const capSubEl = document.getElementById('captureSub');
        const capMobBtn = document.getElementById('bcapture');
        const capBtnHtml = document.getElementById('captureBtn') as HTMLButtonElement | null;
        const CIRC = 169.65;

        if (mode === 'hunt') {
          const capKeyTxt = keyLabel(getKb().capture);
          if (huntNearNode) {
            const targetNode = huntNearNode as CrystalMeshNode;
            const capHeld = isBindDown('capture') || touchCapture || captureBtnHeld || (dev === 'g' && !!gpIn.capture);

            if (!mp.connected) {
              crystalNodes.forEach(n => {
                if (n !== targetNode && n.state.active && n.state.progress > 0) {
                  n.state.progress = Math.max(0, n.state.progress - dt * 35);
                }
              });
              if (capHeld) {
                targetNode.state.progress = Math.min(100, targetNode.state.progress + dt * 110);
                const pctStep = Math.floor(targetNode.state.progress / 25);
                if (pctStep > lastCaptureAudioPct && targetNode.state.progress < 100) {
                  lastCaptureAudioPct = pctStep;
                  sfx(460 + pctStep * 110, 0.05, 'triangle', 0.05);
                }
                if (targetNode.state.progress >= 100) {
                  st.crystalsCaptured++;
                  const cbBounty = saveData.bounties.find(b => b.id === 'b_crystals');
                  if (cbBounty && !cbBounty.claimed) {
                    cbBounty.progress = Math.min(cbBounty.target, cbBounty.progress + 1);
                  }
                  mpScoreVoid++;
                  score += 50;
                  ringAt(targetNode.def.x, targetNode.def.z, 0xffd24a, 6.5, 0.55);
                  sfx(920, 0.18, 'triangle', 0.09);
                  pushQuickChatFeed('◆ ARTIFACT', `Captured Crystal ${targetNode.def.id} (${mpScoreVoid}/10)`, 0xffd24a);
                  targetNode.state.active = false;
                  targetNode.state.owner = 'neutral';
                  targetNode.state.progress = 0;
                  huntCooldowns.set(targetNode.def.id, 4.0);
                  lastCaptureAudioPct = -1;
                  syncCrystalHud();
                }
              } else {
                lastCaptureAudioPct = -1;
                targetNode.state.progress = Math.max(0, targetNode.state.progress - dt * 38);
              }
            } else if (capHeld) {
              crystalTouchAcc += dt;
              if (crystalTouchAcc >= 0.16) {
                crystalTouchAcc = 0;
                mp.sendCrystalTouch(targetNode.def.id);
              }
            }

            const pct = Math.max(0, Math.min(100, Math.abs(targetNode.state.progress)));
            if (capPromptEl) {
              capPromptEl.style.display = 'flex';
              capPromptEl.classList.add('inRange');
              capPromptEl.classList.remove('outOfRange');
              capPromptEl.classList.toggle('capturing', capHeld);
            }
            if (capBtnHtml) capBtnHtml.disabled = false;
            if (capRingEl) {
              capRingEl.style.strokeDashoffset = String(CIRC * (1 - pct / 100));
            }
            if (capLabelEl) {
              capLabelEl.textContent = `ARTIFACT ${targetNode.def.id}${targetNode.state.gold ? ' ★' : ''}`;
            }
            if (capSubEl) {
              capSubEl.textContent = capHeld
                ? `CAPTURING... ${Math.round(pct)}%`
                : dev === 'g'
                  ? 'HOLD [X] OR CLICK TO CAPTURE'
                  : dev === 'm'
                    ? 'HOLD CAPTURE BUTTON'
                    : `HOLD [${capKeyTxt}] OR CLICK TO CAPTURE`;
            }
            if (capMobBtn) {
              capMobBtn.style.display = touch ? 'flex' : 'none';
              capMobBtn.style.opacity = '1';
            }
          } else {
            lastCaptureAudioPct = -1;
            if (!mp.connected) {
              crystalNodes.forEach(n => {
                if (n.state.active && n.state.progress > 0) {
                  n.state.progress = Math.max(0, n.state.progress - dt * 35);
                }
              });
            }
            if (capPromptEl) {
              capPromptEl.style.display = 'flex';
              capPromptEl.classList.remove('inRange', 'capturing');
              capPromptEl.classList.add('outOfRange');
            }
            if (capBtnHtml) capBtnHtml.disabled = true;
            if (capRingEl) capRingEl.style.strokeDashoffset = String(CIRC);
            if (capLabelEl) {
              capLabelEl.textContent = nearestAnyActiveNode
                ? `ARTIFACT ${(nearestAnyActiveNode as CrystalMeshNode).def.id} · ${Math.round(nearestAnyDist)}m`
                : 'ARTIFACTS RESPAWNING';
            }
            if (capSubEl) {
              capSubEl.textContent = nearestAnyActiveNode
                ? `APPROACH CRYSTAL · HOLD [${capKeyTxt}]`
                : 'WAIT FOR NEXT CRYSTAL SPAWN';
            }
            if (capMobBtn) {
              capMobBtn.style.display = touch ? 'flex' : 'none';
              capMobBtn.style.opacity = '0.45';
            }
          }
        } else {
          lastCaptureAudioPct = -1;
          if (capPromptEl) {
            capPromptEl.style.display = 'none';
            capPromptEl.classList.remove('inRange', 'outOfRange', 'capturing');
          }
          if (capRingEl) capRingEl.style.strokeDashoffset = String(CIRC);
          if (capMobBtn) capMobBtn.style.display = 'none';
        }

        // AI Bots in FFA / Hunt / 4v4 / 5v5
        for (const b of bots) {
          const bp = b.m.position;
          let td = Math.hypot(p.x - bp.x, p.z - bp.z);
          let tg: {x: number; z: number; pl?: number; o?: BotObj} | null =
            b.team === 'ffa' || b.team !== myTeam ? {x: p.x, z: p.z, pl: 1} : null;
          if (!tg) td = 9999;

          for (const o of bots) {
            if (o !== b && (o.team === 'ffa' || o.team !== b.team)) {
              const d = Math.hypot(o.m.position.x - bp.x, o.m.position.z - bp.z);
              if (d < td) {
                td = d;
                tg = {x: o.m.position.x, z: o.m.position.z, o};
              }
            }
          }

          let botSp = 3.4 * (slow > 0 ? 0.35 : 1);
          if ((b.chillT || 0) > 0) {
            b.chillT = Math.max(0, (b.chillT || 0) - dt);
            botSp *= 0.55;
          }

          if (tg) {
            const dx = tg.x - bp.x;
            const dz = tg.z - bp.z;
            if (td > 6) {
              bp.x += (dx / td) * botSp * dt;
              bp.z += (dz / td) * botSp * dt;
              resolve(bp, 0.6);
            }
            b.m.rotation.y = Math.atan2(-dx, -dz);
            animAv(b.m, dt);
            b.cd -= dt;
            if (b.cd <= 0 && td < 22 && !(tg.pl && stealthT > 0)) {
              const A = new THREE.Vector3(bp.x, 1.2, bp.z);
              const B = new THREE.Vector3(tg.x, 1.2, tg.z);
              if (hasLOS(A, B)) {
                b.cd = 0.75 + Math.random() * 0.6;
                addTr(A, B, b.team === 'void' ? 0xb47bff : 0xff6655);
                if (Math.random() < 0.52) {
                  if (tg.pl) {
                    if (shield <= 0) hp -= 9;
                    lastK = b;
                    hurtT = 0.25;
                    $('dm').style.opacity = '0.8';
                    sfx(100, 0.15, 'sawtooth', 0.1);
                  } else if (tg.o) {
                    tg.o.hp -= 12;
                    if (tg.o.hp <= 0) {
                      b.k++;
                      tg.o.hp = 100;
                      place(tg.o);
                    }
                  }
                }
              } else {
                b.cd = 0.25;
              }
            }
          }
        }

        if (mode === 'ffa') {
          if (kills >= 10 || score >= 10) end('YOU WIN!', '10 Eliminations · Top of the Arena!', true);
          else if (bots.some(b => b.k >= 10)) end('YOU LOST', 'A rival reached 10 eliminations', false);
        } else if (mode === 'hunt') {
          if (mpScoreVoid >= 10) end('VICTORY!', `Artifact Hunt Complete · ${kills} Kills`, true);
        } else if (mode === 'dom4' || mode === 'dom5') {
          if (mpScoreNova >= 100 || mpScoreVoid >= 100) {
            const winTeam = mpScoreNova >= 100 ? 'nova' : 'void';
            const playerWon = myTeam === winTeam;
            end(
              playerWon ? 'VICTORY!' : 'DEFEAT',
              `VOID ${mpScoreVoid} - ${mpScoreNova} NOVA · ${kills} Kills`,
              playerWon
            );
          }
        }
      }

      if (hurtT > 0) {
        hurtT -= dt;
        if (hurtT <= 0) $('dm').style.opacity = '0';
      }
      if (mode === 'story' && chap === 1 && state === 'play') tutUpdate(dt);
      if (mode === 'story' && enemies.length === 0 && state === 'play') {
        nextChap();
      }
      if (mode === 'waves' && enemies.length === 0) {
        if (wave >= 5) {
          end('VICTORY!', 'Boss defeated · ' + fmtTime(runTimeSec) + ' · ' + kills + ' kills · Score ' + score, true);
        } else {
          waveT += dt;
          if (waveT > 2) {
            waveT = 0;
            wave++;
            hp = Math.min(mhp(), hp + 20);
            gain(5);
            spawnWave();
          }
        }
      }
      if (hp <= 0) {
        if (mode === 'ffa' || mode === 'hunt' || mode === 'dom4' || mode === 'dom5') respawn();
        else
          end(
            'YOU DIED',
            (mode === 'waves' ? fmtTime(runTimeSec) + ' · ' + kills + ' kills · ' : '') + 'Score ' + score,
            false
          );
      }
    }

    recoil = Math.max(0, recoil - dt * 8);
    const spd = Math.hypot(vx, vz);
    const bobAmp = state === 'play' && cam.position.y <= eh + 0.15 ? Math.min(1, spd / 6.2) : 0;
    gun.position.set(
      0.25 + Math.cos(walkBob * 0.5) * 0.014 * bobAmp,
      -0.22 + Math.abs(Math.sin(walkBob)) * 0.016 * bobAmp - landDip * 0.25,
      -0.5 + recoil * 0.08
    );
    mf.intensity = Math.max(0, mf.intensity - dt * 60);
    if (hitT > 0) {
      hitT -= dt;
      if (hitT <= 0) $('hm').style.opacity = '0';
    }
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].t -= dt;
      if (tracers[i].t <= 0) {
        scene.remove(tracers[i].ln);
        disposeObj(tracers[i].ln);
        tracers.splice(i, 1);
      }
    }

    cam.rotation.y = yaw;
    cam.rotation.x = pitch;
    cam.rotation.z = state === 'play' ? camRoll : 0;
    const dynSpread =
      recoil * 9 +
      Math.min(8, spd * 0.65) +
      (cam.position.y > eh + 0.25 ? 4 : 0) +
      (activeWeaponProfile().sp || 0) * 60;
    updateHudCrosshair(state === 'play' ? dynSpread : 0);

    $('hp').textContent = 'HP ' + Math.max(0, Math.ceil(hp || 0));
    $('hp').style.setProperty('--p', Math.max(0, Math.min(100, ((hp || 0) / mhp()) * 100)) + '%');
    $('am').textContent = mode === 'train' ? '∞' : reloadT > 0 ? 'RELOADING' : ammo + ' / ' + MAG;
    const kbNow = getKb();
    const s1Txt = abCd > 0 ? Math.ceil(abCd) + 's' : keyLabel(kbNow.skill);
    const s2Txt = skill2Cd > 0 ? Math.ceil(skill2Cd) + 's' : keyLabel(kbNow.skill2);
    const uTxt = ultCd > 0 ? Math.ceil(ultCd) + 's' : keyLabel(kbNow.ult);
    $('ab').textContent =
      `${hero.n} · ${hero.kit.skill1Name}[${s1Txt}] · ${hero.kit.skill2Name}[${s2Txt}] · ULT[${uTxt}]` +
      (antiAfkBotActive ? ' · 🤖 AI' : '');
    $('sc').textContent =
      (mode === 'train'
        ? 'Training · Acc ' + (shots ? Math.round((hits / shots) * 100) : 0) + '%'
        : mode === 'story'
          ? (chap === 1 ? 'Tutorial' : 'Chapter ' + (chap - 1)) + ' · Enemies ' + enemies.length
          : mode === 'ffa'
            ? `FFA · ${remoteAvatars.size} Live · K ${kills}`
            : mode === 'hunt'
              ? `Artifact Hunt · Crystals ${mpScoreVoid}/10 · K ${kills}`
              : mode === 'dom4' || mode === 'dom5'
                ? `${mode === 'dom5' ? '5v5' : '4v4'} · VOID ${mpScoreVoid} - ${mpScoreNova} NOVA`
                : 'Wave ' + (wave || 0) + (wave === 5 ? ' · BOSS' : '') + ' · ' + fmtTime(runTimeSec) + ' · K ' + kills) +
      ' · Score ' +
      (score || 0);

    if (me) {
      me.position.set(cam.position.x, Math.max(0, cam.position.y - 1.7), cam.position.z);
      const aimN = performance.now() - shotAt < 700 || view === 1;
      let dy = (spd > 1 && !aimN ? Math.atan2(-vx, -vz) : yaw) - fy;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      fy += dy * Math.min(1, dt * 12);
      me.rotation.y = fy;
      const mu = me.userData;
      mu.spr = sprintForward && spd > 3;
      mu.sl = sld > 0;
      mu.air = cam.position.y > eh + 0.3;
      animAv(me, dt, 1);
      me.scale.y = (mu.bs || 1) * Math.min(1, 0.7 + (0.3 * (eh - 1.1)) / 0.6);
      me.visible = view === 3 && !scoped && stealthT <= 0;
    }
    gun.visible = view === 1 && !scoped;
    fxUpdate(dt, sprintForward);

    // 3rd-person camera with wall/obstacle pullback raycast so camera never clips inside solids
    const sv = cam.position.clone();
    const cl = (v: number) => Math.max(-38.5, Math.min(38.5, v));
    if (view === 3 && !scoped) {
      const cp = Math.cos(pitch);
      const desired = new THREE.Vector3(
        cl(sv.x + Math.sin(yaw) * cp * 3.4 + Math.cos(yaw) * 0.7),
        Math.max(0.55, sv.y - Math.sin(pitch) * 3.4 + 0.5),
        cl(sv.z + Math.cos(yaw) * cp * 3.4 - Math.sin(yaw) * 0.7)
      );
      const camDir = desired.clone().sub(sv);
      const maxD = camDir.length();
      if (maxD > 0.05) {
        camRc.set(sv, camDir.clone().normalize());
        camRc.near = 0.1;
        camRc.far = maxD;
        const cHit = camRc.intersectObjects(solids, true)[0];
        if (cHit && cHit.distance < maxD) {
          const safeD = Math.max(0.35, cHit.distance - 0.25);
          desired.copy(sv).add(camDir.normalize().multiplyScalar(safeD));
        }
      }
      cam.position.copy(desired);
    } else if (state === 'play' && landDip > 0) {
      cam.position.y -= landDip;
    }

    ren.render(scene, cam);
    cam.position.copy(sv);
  }

  rafId = requestAnimationFrame(loop);

  return () => {
    disposed = true;
    mp.disconnect();
    save();
    cancelAnimationFrame(rafId);
    clearInterval(tipTimer);
    clearInterval(saveTooltipTimer);
    if (autoSaveBadgeTimer !== null) window.clearTimeout(autoSaveBadgeTimer);
    if (dtm) clearInterval(dtm);
    fadeTimers.forEach(tid => window.clearTimeout(tid));
    fadeTimers.clear();
    qcTimers.forEach(tid => window.clearTimeout(tid));
    qcTimers.clear();
    document.removeEventListener('pointerlockchange', onPointerLockChange);
    document.removeEventListener('pointerlockerror', onPointerLockError);
    removeEventListener('resize', onResize);
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('mousedown', onMouseDown);
    removeEventListener('mouseup', onMouseUp);
    removeEventListener('wheel', onWheel);
    removeEventListener('mousemove', onMouseMove);
    removeEventListener('contextmenu', onContextMenu);
    removeEventListener('blur', onWindowBlur);
    removeEventListener('beforeunload', onBeforeUnload);
    removeEventListener('gamepadconnected', onGamepadChange);
    removeEventListener('gamepaddisconnected', onGamepadChange);
    ren.domElement.removeEventListener('webglcontextlost', onContextLost);
    jz.removeEventListener('touchstart', onJzStart);
    jz.removeEventListener('touchmove', onJzMove);
    jz.removeEventListener('touchend', onJzEnd);
    jz.removeEventListener('touchcancel', onJzEnd);
    lz.removeEventListener('touchstart', onLzStart);
    lz.removeEventListener('touchmove', onLzMove);
    lz.removeEventListener('touchend', onLzEnd);
    lz.removeEventListener('touchcancel', onLzEnd);
    touchBtnCleanups.forEach(fn => fn());
    disposeShopSkinPreview();
    if (document.pointerLockElement) document.exitPointerLock();
    clearAllEntities();
    solids.forEach(o => disposeObj(o));
    crystalNodes.forEach(n => disposeObj(n.group));
    bridgeNodes.forEach(b => disposeObj(b.mesh));
    disposeObj(me);
    disposeObj(fl);
    disposeObj(bub);
    disposeObj(gun);
    envTex.dispose();
    pmremGen.dispose();
    ren.dispose();
    if (ren.domElement.parentNode) ren.domElement.parentNode.removeChild(ren.domElement);
  };
}
