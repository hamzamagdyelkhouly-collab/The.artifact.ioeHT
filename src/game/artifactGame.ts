import * as THREE from 'three';
import {ART} from './art';
import {
  CROSSHAIR_COLORS,
  CROSSHAIR_STYLES,
  CrosshairConfig,
  CrosshairSize,
  DEFAULT_CROSSHAIR,
  renderCrosshairSVG,
  renderHitmarkerSVG,
} from './crosshair';

type DeviceMode = 'p' | 'm' | 'g' | null;
type GameState = 'menu' | 'play' | 'pause' | 'card' | 'over';
type GpSensKey = 'low' | 'med' | 'high';
type BindAction =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'crouch'
  | 'fire'
  | 'reload'
  | 'skill'
  | 'view';
type KeyBinds = Record<BindAction, string>;

const DEFAULT_BINDS: KeyBinds = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  fire: 'Mouse0',
  reload: 'KeyR',
  skill: 'KeyQ',
  view: 'KeyV',
};

const BIND_ACTIONS: {id: BindAction; label: string}[] = [
  {id: 'forward', label: 'Move Forward'},
  {id: 'back', label: 'Move Backward'},
  {id: 'left', label: 'Move Left'},
  {id: 'right', label: 'Move Right'},
  {id: 'fire', label: 'Fire'},
  {id: 'reload', label: 'Reload'},
  {id: 'sprint', label: 'Sprint'},
  {id: 'jump', label: 'Jump'},
  {id: 'crouch', label: 'Crouch / Slide'},
  {id: 'skill', label: 'Hero Skill'},
  {id: 'view', label: 'Toggle 1st / 3rd'},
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

interface AccState {
  h: number;
  b: number;
  l: number;
  s?: number;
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
  a: string;
  cd: number;
  f: () => void;
  d: string;
}

interface WeaponDef {
  n: string;
  p: number;
  d: number;
  r: number;
  m: number;
  l: number;
  sp?: number;
  pl?: number;
  s: string;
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
}

interface BotObj {
  m: THREE.Group;
  hp: number;
  k: number;
  cd: number;
  bot: number;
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

  const cam = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  const ren = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  ren.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  ren.setSize(innerWidth, innerHeight);
  ren.domElement.style.position = 'fixed';
  ren.domElement.style.inset = '0';
  ren.domElement.style.zIndex = '1';
  mountEl.prepend(ren.domElement);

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

  scene.add(new THREE.HemisphereLight(0xaabbff, 0x223344, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(10, 20, 5);
  scene.add(sun);

  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({color: 0x1d232e})
  );
  fl.rotation.x = -Math.PI / 2;
  scene.add(fl);
  scene.add(new THREE.GridHelper(80, 40, 0x2c3647, 0x232b38));

  const solids: THREE.Mesh[] = [];
  const obs: ObsBox[] = [];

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
          // Center is inside the box AABB — push out via nearest edge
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
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const n = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = t;
      o.frequency.setValueAtTime(f, n);
      o.frequency.exponentialRampToValueAtTime(40, n + d);
      g.gain.setValueAtTime(v, n);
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

  let mode: 'story' | 'train' | 'waves' | 'ffa' = 'waves';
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

  // Gamepad state
  const GP_SENS: Record<GpSensKey, number> = {low: 1.8, med: 2.8, high: 4.1};
  let gpSens: GpSensKey = 'med';
  let gpSprintToggle = false;
  let gpZoom = false;
  let prevGpBtns: boolean[] = [];
  let gpLastText = '';
  let gpNavGuard = 0;

  let ch = 0;
  let abCd = 0;
  let shield = 0;
  let rapid = 0;
  let slow = 0;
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
  let sht = 0;
  let qk: keyof typeof QS = 'med';
  let chap = 1;
  let inStory = false;
  let tutUsedSkill = false;
  let storyFinished = false;

  const acc: AccState = {h: 0, b: 0, l: 0, s: 0};
  const heads = ['None', 'Cap', 'Wizard hat', 'Crown', 'Halo', 'Spike crown', 'Ribbon'];
  const backs = ['None', 'Backpack', 'Cape', 'Wings', 'Jetpack', 'Shield', 'Katana'];
  const legsA = ['None', 'Boots', 'Armor', 'Neon', 'Trail'];
  const shs = ['None', 'Spikes', 'Pauldrons', 'Scarf'];

  const LORE: Record<string, string> = {
    Vex: 'Gilded duelist of the Sunken Court. Her heart-sigil bends light into shockwaves.',
    Luna: 'Time-thief from the Hollow Gate. Her pendant slows the world.',
    Nova: 'Android runner built for sport. Chrome joints, faster trigger.',
    Milo: 'Wolf spirit bonded to a street medic. Blue flame mends wounds.',
    Rex: 'Ex-shinobi turned iron guardian. His helm burns pink.',
    Kai: 'Imp courier of the back alleys. He never stops running.',
    'The Void': 'The shadow the Artifact cast away. Hunger given shape.',
  };

  let dia = 0;
  let ew = 0;
  const own: {w: Record<number, number>; s: Record<string, number>} = {w: {0: 1}, s: {}};
  let eqS: Record<string, number> = {};
  let xhCfg: CrosshairConfig = {...DEFAULT_CROSSHAIR};
  let kb: KeyBinds = {...DEFAULT_BINDS};
  let listeningBind: BindAction | null = null;
  let touchJump = false;
  let touchSprint = false;
  let touchCrouch = false;
  let playerName = 'Survivor';
  let lbSort: 'time' | 'kills' = 'time';
  let shopT: 'w' | 's' = 'w';
  let dl: [string, string][] = [];
  let di = 0;
  let dfull = '';
  let dpos = 0;
  let dtm: ReturnType<typeof setInterval> | null = null;
  let dstT = 0;
  let mapI = 0;

  try {
    const sv = JSON.parse(localStorage.getItem('artifact_v1') || '{}');
    dia = sv.d || 0;
    own.w = sv.w || own.w;
    own.s = sv.s || {};
    eqS = sv.q || {};
    ew = sv.e || 0;
    if (sv.xh) xhCfg = Object.assign({}, DEFAULT_CROSSHAIR, sv.xh);
    if (sv.kb && typeof sv.kb === 'object') {
      for (const act of BIND_ACTIONS) {
        const val = sv.kb[act.id];
        if (typeof val === 'string' && val.length > 0 && val !== 'Escape') {
          kb[act.id] = val;
        }
      }
    }
    if (sv.gs && GP_SENS[sv.gs as GpSensKey]) gpSens = sv.gs;
    if (typeof sv.name === 'string' && sv.name.trim()) playerName = sv.name.trim().slice(0, 16);
  } catch {
    // ignore storage read error
  }

  function save() {
    try {
      localStorage.setItem(
        'artifact_v1',
        JSON.stringify({
          d: dia,
          w: own.w,
          s: own.s,
          q: eqS,
          e: ew,
          xh: xhCfg,
          kb,
          gs: gpSens,
          name: playerName,
        })
      );
    } catch {
      // ignore storage write error
    }
  }

  function isBindDown(action: BindAction): boolean {
    return !!keys[kb[action]];
  }

  function gain(n: number) {
    dia += n;
    $('dia').textContent = '\u25c6 ' + dia;
    save();
  }
  $('dia').textContent = '\u25c6 ' + dia;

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

  async function submitWavesRun(victory: boolean) {
    if (mode !== 'waves') return;
    const payload = {
      playerName,
      character: chars[ch].n,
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
    lbNameEl.value = playerName;
    lbNameEl.onclick = e => e.stopPropagation();
    lbNameEl.oninput = () => {
      playerName = lbNameEl.value.trim().slice(0, 16) || 'Survivor';
      save();
    };
  }
  const lbPanelEl = document.getElementById('lbPanel');
  if (lbPanelEl) {
    lbPanelEl.onclick = e => e.stopPropagation();
  }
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
  fetchLeaderboards();

  const chars: CharDef[] = [
    {
      n: 'Rex',
      g: 'M',
      x: 'rex',
      ac: 0xff2d9b,
      sk: 0x8c8f96,
      pn: 0x8c8f96,
      c: 0x15151a,
      hair: 0x777b84,
      hp: 150,
      a: 'Shield',
      cd: 15,
      f: () => {
        shield = 3;
        sfx(200, 0.3, 'triangle', 0.12);
      },
      d: 'Tank, +50 HP, shield blocks all damage 3s',
    },
    {
      n: 'Kai',
      g: 'M',
      x: 'kai',
      ac: 0x4aa8e0,
      sk: 0x4aa8e0,
      sl: 0x4aa8e0,
      pn: 0x1d1d22,
      c: 0xeeeeee,
      hair: 0x15151a,
      spd: 1.2,
      a: 'Dash',
      cd: 6,
      f: () => dash(),
      d: 'Runner, +20% speed, dash forward',
    },
    {
      n: 'Milo',
      g: 'M',
      x: 'milo',
      ac: 0x7ab8ff,
      sk: 0xdfe6f2,
      sl: 0x7ab8ff,
      pn: 0x8aa8ff,
      c: 0x2b2a3d,
      hair: 0xdfe4ee,
      a: 'Heal',
      cd: 20,
      f: () => {
        hp = Math.min(mhp(), hp + 40);
        sfx(700, 0.3, 'triangle', 0.1);
      },
      d: 'Medic, heals 40 HP',
    },
    {
      n: 'Nova',
      g: 'F',
      x: 'nova',
      ac: 0x1ad1c0,
      sk: 0xcdb7a6,
      sl: 0xcdb7a6,
      pn: 0x15181d,
      c: 0x15181d,
      hair: 0xf2f2f5,
      a: 'Rapid Fire',
      cd: 15,
      f: () => {
        rapid = 4;
      },
      d: 'Gunner, double fire rate for 4s',
    },
    {
      n: 'Luna',
      g: 'F',
      x: 'luna',
      ac: 0x2fb5d6,
      sk: 0xf3d3bc,
      sl: 0xf3d3bc,
      pn: 0x15151a,
      c: 0x15151a,
      hair: 0x4a3426,
      jmp: 1.4,
      a: 'Slow Time',
      cd: 20,
      f: () => {
        slow = 3;
        sfx(120, 0.4, 'sine', 0.12);
      },
      d: 'Agile, high jump, slows enemies 3s',
    },
    {
      n: 'Vex',
      g: 'F',
      x: 'vex',
      ac: 0xd4a53a,
      sk: 0x9a6a4c,
      pn: 0x9a6a4c,
      c: 0xf4f1ea,
      hair: 0xf2f0ee,
      a: 'Shockwave',
      cd: 14,
      f: () => shock(),
      d: 'Blaster, area damage around you',
    },
    {
      n: 'The Void',
      g: 'M',
      v: 1,
      ac: 0xc9ced6,
      c: 0x16161c,
      hair: 0x16161c,
      hp: 130,
      a: 'Annihilate',
      cd: 30,
      f: () => annihilate(),
      d: 'Monster, +30 HP, kills everything in front of him',
    },
  ];

  const SKV: Record<string, Partial<CharDef & {n: string}>[]> = {
    Vex: [
      {n: 'Gilded'},
      {n: 'Obsidian Queen', c: 0x1c1a24, hair: 0xd4a53a, ac: 0xb07cff, gl: 0xb07cff},
      {n: 'Crimson Dawn', c: 0x8a1b2b, hair: 0xffe9c2, ac: 0xff5a6a, gl: 0xff7a5a},
    ],
    Luna: [
      {n: 'Shadow'},
      {n: 'Frostbite', c: 0x16324a, hair: 0xd8f0ff, ac: 0x8fe0ff, gl: 0x8fe0ff},
      {n: 'Ember', c: 0x3a1410, hair: 0x2a0f0a, ac: 0xff8a3d, gl: 0xff6a1a},
    ],
    Nova: [
      {n: 'Cyber'},
      {n: 'Sunset', c: 0x2a1033, hair: 0xffd1f0, ac: 0xff6ad8, gl: 0xff6ad8},
      {n: 'Mint', c: 0x103324, hair: 0xd0ffe8, ac: 0x6affc0, gl: 0x6affc0},
    ],
    Milo: [
      {n: 'Spirit'},
      {n: 'Ember Spirit', c: 0x3a1f1a, sl: 0xff9a4a, pn: 0xff8a3a, ac: 0xff9a4a, gl: 0xff7a2a},
      {n: 'Verdant', c: 0x1f3a2a, sl: 0x7affb0, pn: 0x6adf9a, ac: 0x7affb0, gl: 0x4aff9a},
    ],
    Rex: [
      {n: 'Shinobi'},
      {n: 'Crimson', c: 0x2a0f12, hair: 0x8a2a2a, ac: 0xff3b3b, gl: 0xff3b3b},
      {n: 'Azure Ronin', c: 0x0f1c2a, hair: 0x5a7a9a, ac: 0x3bb8ff, gl: 0x3bb8ff},
    ],
    Kai: [
      {n: 'Imp'},
      {n: 'Street Punk', c: 0x2a1f3d, pn: 0x2a2a40, hair: 0xff4a8a, ac: 0xff4aa0, gl: 0xff4aa0},
      {n: 'Toxic', c: 0x1f3a1a, pn: 0x1a2a14, hair: 0xb8ff3a, ac: 0xb8ff3a, gl: 0xb8ff3a},
    ],
    'The Void': [
      {n: 'Obsidian'},
      {n: 'Eclipse', c: 0x2a1034, ac: 0xb06aff, gl: 0xb06aff},
      {n: 'Ivory Wraith', c: 0x2a2a30, ac: 0xffffff, gl: 0xffffff},
    ],
  };
  const SP = [0, 60, 120];

  const WPN: WeaponDef[] = [
    {n: 'Pulse Rifle', p: 0, d: 1, r: 0.11, m: 30, l: 1, s: 'DMG 1 / FAST / MAG 30'},
    {n: 'Plasma Pistol', p: 60, d: 1.8, r: 0.28, m: 12, l: 0.6, s: 'DMG 1.8 / MED / MAG 12'},
    {n: 'SMG', p: 100, d: 0.7, r: 0.065, m: 40, l: 0.75, sp: 0.02, s: 'DMG .7 / V.FAST / MAG 40'},
    {n: 'Shotgun', p: 160, d: 0.7, r: 0.75, m: 8, l: 1.1, pl: 6, sp: 0.09, s: '6 PELLETS / CLOSE / MAG 8'},
    {n: 'Sniper', p: 220, d: 5, r: 0.95, m: 5, l: 1.6, s: 'DMG 5 / SLOW / MAG 5'},
  ];

  function WP(): WeaponDef {
    return WPN[ew] || WPN[0];
  }
  MAG = WP().m;
  gun.scale.set(1, 1, WP().l);

  function equip(i: number) {
    ew = i;
    MAG = WPN[i].m;
    ammo = MAG;
    gun.scale.set(1, 1, WPN[i].l);
    save();
  }

  function mhp() {
    return chars[ch].hp || 100;
  }

  function curC(): CharDef {
    const c = chars[ch];
    return Object.assign({}, c, SKV[c.n][eqS[c.n] || 0]);
  }

  // Crosshair UI & HUD sync
  let lastRenderedSpread = -999;
  let previewSpreadPulse = 0;

  function updateHudCrosshair(spreadPx: number, force = false) {
    const qSpread = Math.round(spreadPx * 2) / 2;
    if (!force && Math.abs(qSpread - lastRenderedSpread) < 0.5) return;
    lastRenderedSpread = qSpread;
    $('cross').innerHTML = renderCrosshairSVG(xhCfg, qSpread, 64);
  }

  function updatePreviewCrosshair(spreadPx = 0) {
    $('xhPreviewCross').innerHTML = renderCrosshairSVG(xhCfg, spreadPx, 64);
    $('xhPreviewHm').innerHTML = renderHitmarkerSVG('#ff5a4d');
  }

  function refreshCrosshairModalUI() {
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
    xhCfg.dot = !xhCfg.dot;
    save();
    refreshCrosshairModalUI();
    updateHudCrosshair(0, true);
  };
  $('xhDynBtn').onclick = e => {
    e.stopPropagation();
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
    refreshCrosshairModalUI();
    $('xhModal').style.display = 'block';
  };
  $('pauseXhBtn').onclick = e => {
    e.stopPropagation();
    refreshCrosshairModalUI();
    $('xhModal').style.display = 'block';
  };
  $('xhClose').onclick = e => {
    e.stopPropagation();
    $('xhModal').style.display = 'none';
  };
  $('xhModal').onclick = e => {
    e.stopPropagation();
    if (e.target === $('xhModal')) $('xhModal').style.display = 'none';
  };

  $('hm').innerHTML = renderHitmarkerSVG('#ff5a4d');
  updateHudCrosshair(0, true);

  // Key Remapping UI & Live PC Controls Sync
  function renderPcControlsGrid() {
    const gpcEl = document.getElementById('gpc');
    if (!gpcEl) return;
    const rows: [string, string][] = [
      ['Fire', (kb.fire === 'Mouse0' ? 'Left Click' : keyLabel(kb.fire)) + ' (hold = auto)'],
      ['Reload', keyLabel(kb.reload)],
      ['Sprint', 'Hold ' + keyLabel(kb.sprint)],
      ['Move', keyLabel(kb.forward) + ' ' + keyLabel(kb.left) + ' ' + keyLabel(kb.back) + ' ' + keyLabel(kb.right)],
      ['Aim', 'Mouse'],
      ['Jump', keyLabel(kb.jump)],
      ['View', keyLabel(kb.view) + ' (1st/3rd)'],
      ['Crouch', keyLabel(kb.crouch) + ' (slide while sprinting)'],
      ['Skill', keyLabel(kb.skill) + ' (ability)'],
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

  function refreshKeybindsModal(notice?: string) {
    const listEl = document.getElementById('kbList');
    const statusEl = document.getElementById('kbStatus');
    if (!listEl || !statusEl) return;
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
    listeningBind = null;
    refreshKeybindsModal();
    $('kbModal').style.display = 'block';
  }

  function closeKeybindsModal() {
    listeningBind = null;
    $('kbModal').style.display = 'none';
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
      kb = {...DEFAULT_BINDS};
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

  // Effects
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
  }

  function dash() {
    const p = cam.position;
    const cl = (v: number) => Math.max(-38, Math.min(38, v));
    p.x = cl(p.x - Math.sin(yaw) * 7);
    p.z = cl(p.z - Math.cos(yaw) * 7);
    resolve(p, 0.5);
    sfx(250, 0.15, 'triangle', 0.1);
  }

  function shock() {
    const p = cam.position;
    for (const e of enemies.slice()) {
      if (Math.hypot(e.m.position.x - p.x, e.m.position.z - p.z) < 10) {
        e.hp -= 3;
        if (mode === 'story' && chap === 1 && ti < TS.length - 1 && e.hp < 1) e.hp = 1;
        if (e.hp <= 0) {
          removeEnemy(e);
          kills++;
          score += e.boss ? 200 : 10 * wave;
          gain(e.boss ? 25 : e.kind === 'gun' ? 2 : 1);
        }
      }
    }
    for (const b of bots) {
      if (Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z) < 12) {
        b.hp -= 50;
        if (b.hp <= 0) {
          score++;
          b.hp = 100;
          place(b);
        }
      }
    }
    sfx(80, 0.4, 'sawtooth', 0.2);
  }

  function annihilate() {
    const p = cam.position;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const hit = (x: number, z: number) => {
      const dx = x - p.x;
      const dz = z - p.z;
      const d = Math.hypot(dx, dz);
      return d > 0 && d < 20 && (dx * fx + dz * fz) / d > Math.cos(0.6);
    };
    for (const e of enemies.slice()) {
      if (hit(e.m.position.x, e.m.position.z)) {
        if (mode === 'story' && chap === 1 && ti < TS.length - 1) {
          e.hp = Math.max(1, e.hp - 5);
        } else {
          removeEnemy(e);
          kills++;
          score += e.boss ? 200 : 10 * wave;
          gain(e.boss ? 25 : e.kind === 'gun' ? 2 : 1);
        }
      }
    }
    for (const b of bots) {
      if (hit(b.m.position.x, b.m.position.z)) {
        score++;
        b.hp = 100;
        place(b);
      }
    }
    for (const t of targets) {
      if (hit(t.m.position.x, t.m.position.z)) {
        hits++;
        score++;
        tele(t);
      }
    }
    sfx(60, 0.6, 'sawtooth', 0.25);
  }

  function skillFx() {
    const a = chars[ch].a;
    if (a === 'Shield') {
      flash('#44aaff', 0.35);
      ring(0x44aaff, 2.5, 0.5);
    } else if (a === 'Dash') {
      flash('#ffffff', 0.3);
      kick = 1;
      ring(0xffffff, 2, 0.35);
    } else if (a === 'Heal') {
      flash('#3dff88', 0.35);
      ring(0x3dff88, 2, 0.6);
      ring(0x3dff88, 1.2, 0.9, 1.2);
    } else if (a === 'Rapid Fire') {
      flash('#ff9a2e', 0.3);
    } else if (a === 'Slow Time') {
      flash('#6a5cff', 0.4);
      ring(0x9a8cff, 14, 1.2);
    } else if (a === 'Annihilate') {
      flash('#1a0033', 0.6);
      kick = 1;
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(3.4, 24, yaw + Math.PI / 2 - 0.6, 1.2),
        new THREE.MeshBasicMaterial({color: 0x7a2bff, transparent: true, opacity: 0.8, side: THREE.DoubleSide})
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(cam.position.x, 0.15, cam.position.z);
      scene.add(m);
      fxs.push({m, t: 0, dur: 0.55, max: 6});
    } else {
      flash('#ffb020', 0.4);
      kick = 1;
      ring(0xffb020, 12, 0.6);
      ring(0xff5a2e, 9, 0.45);
    }
  }

  function useAb() {
    if (state !== 'play' || abCd > 0) return;
    tutUsedSkill = true;
    abCd = chars[ch].cd;
    chars[ch].f();
    skillFx();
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

  function avatar2(c: CharDef, a: AccState): THREE.Group {
    const g = new THREE.Group();
    const V = THREE.Vector3;
    const f = c.g === 'F';
    const M = (x: number, e?: number) =>
      new THREE.MeshStandardMaterial({color: x, emissive: e || 0, roughness: 0.65});
    const S = (
      r: number,
      x: number,
      y: number,
      z: number,
      col: number,
      qx?: number,
      qy?: number,
      qz?: number,
      e?: number
    ) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M(col, e));
      m.position.set(x, y, z);
      m.scale.set(qx || 1, qy || 1, qz || 1);
      g.add(m);
      return m;
    };
    const L = (
      p: [number, number, number],
      q: [number, number, number],
      r1: number,
      r2: number,
      col: number,
      e?: number
    ) => {
      const P = new V(...p);
      const Q = new V(...q);
      const d = Q.clone().sub(P);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), 10), M(col, e));
      m.position.copy(P.clone().add(Q).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
      g.add(m);
      return m;
    };
    const T = (r: number, t: number, x: number, y: number, col: number, e?: number) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 20), M(col, e));
      m.rotation.x = Math.PI / 2;
      m.position.set(x, y, 0);
      g.add(m);
    };
    const tone =
      c.sk ||
      (c.v
        ? 0x16161c
        : [0xf1c9a5, 0xc68642, 0x8d5524, 0xe0b090, 0xffdbac, 0xa86b3f][
            Math.max(0, chars.indexOf(c)) % 6
          ]);
    const pn = c.pn || (c.v ? 0x101015 : 0x2d3340);
    const sh = f ? 0.19 : 0.23;

    [-1, 1].forEach(s => {
      const x = s * 0.1;
      L([x, 0.93, 0], [x, 0.5, 0], f ? 0.095 : 0.09, 0.07, pn);
      S(0.07, x, 0.5, 0, pn);
      L([x, 0.5, 0], [x, 0.09, 0], 0.07, 0.05, pn);
      S(0.075, x, 0.06, -0.04, 0x1b1b1b, 1, 0.6, 1.7);
    });
    S(f ? 0.2 : 0.17, 0, 0.95, 0, pn, 1, 0.65, 0.8);

    const pr = (
      f
        ? [
            [0.15, 0],
            [0.12, 0.14],
            [0.11, 0.24],
            [0.15, 0.36],
            [0.17, 0.46],
            [0.15, 0.53],
            [0.07, 0.6],
          ]
        : [
            [0.16, 0],
            [0.15, 0.14],
            [0.15, 0.26],
            [0.19, 0.4],
            [0.21, 0.5],
            [0.17, 0.56],
            [0.07, 0.62],
          ]
    ).map(pt => new THREE.Vector2(pt[0], pt[1]));
    const tr = new THREE.Mesh(
      new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(24), 20),
      M(c.c)
    );
    tr.position.y = 0.92;
    tr.scale.z = 0.65;
    g.add(tr);

    S(f ? 0.17 : 0.21, 0, 1.46, 0, c.c, 1, 0.5, 0.65);
    L([0, 1.5, 0], [0, 1.6, 0], 0.055, 0.05, tone);
    S(0.12, 0, 1.72, 0, tone, 1, 1.15, 1.05);
    if (!c.v && !c.mon) {
      [-1, 1].forEach(s => {
        S(0.022, s * 0.045, 1.74, -0.105, 0xffffff);
        S(0.012, s * 0.045, 1.74, -0.123, 0x111111);
      });
      S(0.018, 0, 1.7, -0.12, tone);
    }
    const hr = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      M(c.hair)
    );
    hr.position.set(0, 1.73, 0.015);
    hr.scale.set(1, 1.15, 1.05);
    g.add(hr);
    if (f) S(0.12, 0, 1.58, 0.1, c.hair, 1, 1.9, 0.75);

    L([sh, 1.46, 0], [0.27, 1.2, -0.1], 0.055, 0.045, c.sl || c.c);
    L([0.27, 1.2, -0.1], [0.1, 1.28, -0.3], 0.045, 0.035, tone);
    S(0.04, 0.1, 1.28, -0.3, tone);
    L([-sh, 1.46, 0], [-0.2, 1.22, -0.2], 0.055, 0.045, c.sl || c.c);
    L([-0.2, 1.22, -0.2], [0.1, 1.3, -0.5], 0.045, 0.035, tone);
    S(0.04, 0.1, 1.3, -0.5, tone);
    S(0.05, sh, 1.46, 0, c.sl || c.c);
    S(0.05, -sh, 1.46, 0, c.sl || c.c);

    const gn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.6), M(0x444a55));
    gn.position.set(0.1, 1.32, -0.42);
    if (!c.mon || c.armed) g.add(gn);

    const K = (
      r: number,
      h: number,
      col: number,
      x: number,
      y: number,
      z: number,
      rx?: number,
      rz?: number,
      e?: number
    ) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), M(col, e));
      m.position.set(x, y, z);
      m.rotation.set(rx || 0, 0, rz || 0);
      g.add(m);
      return m;
    };
    const P = (t: number, b: number, r1: number, r2: number, col: number) =>
      [-1, 1].forEach(s => L([s * 0.1, t, 0], [s * 0.1, b, 0], r1, r2, col));
    const SH = (col: number) =>
      [-1, 1].forEach(s => S(0.08, s * 0.1, 0.065, -0.04, col, 1, 0.62, 1.75));
    const BW = () => {
      L([0.22, 1.22, -0.15], [0.12, 1.27, -0.27], 0.058, 0.052, 0xeeeeee);
      L([-0.12, 1.24, -0.28], [0.05, 1.29, -0.44], 0.058, 0.052, 0xeeeeee);
    };
    const xs = c.x;

    if (xs === 'nova') {
      P(0.92, 0.12, 0.15, 0.13, 0x15181d);
      [0.3, 0.55].forEach(y => [-1, 1].forEach(s => T(0.14, 0.014, s * 0.1, y, 0xcfe9f0, 0x2a6a70)));
      const rg = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 20), M(0x1ad1c0, 0x0a7a70));
      rg.rotation.x = Math.PI / 2;
      rg.position.y = 1.3;
      rg.scale.y = 0.65;
      g.add(rg);
      S(0.07, 0.14, 0.95, -0.12, 0xcfd8e0, 1.3, 0.6, 0.7);
      S(0.03, -0.08, 1.8, -0.1, 0xa070ff, 1, 2.5, 0.5);
      SH(0x1ad1c0);
      S(0.045, 0.27, 1.2, -0.1, 0xb8a395);
      S(0.045, -0.2, 1.22, -0.2, 0xb8a395);
      [-1, 1].forEach(s => S(0.012, s * 0.12, 1.68, 0, 0x1ad1c0, 1, 1.6, 1, 0x1ad1c0));
      S(0.13, 0, 1.78, -0.06, 0xf2f2f5, 1, 0.5, 0.6);
      S(0.02, -0.07, 1.8, -0.12, 0xa070ff, 0.6, 3, 0.3, 0x6a3fd0);
      S(0.07, 0.2, 0.7, 0.02, 0x15181d, 0.7, 1.3, 0.9);
      S(0.012, 0.2, 0.72, -0.06, 0xa070ff, 2, 0.5, 0.3);
    }
    if (xs === 'luna') {
      P(0.92, 0.12, 0.15, 0.12, 0x15151a);
      [-1, 1].forEach(s => T(0.12, 0.02, s * 0.1, 0.18, 0x2fb5d6, 0x105a70));
      const ht = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.2, 24), M(0x15151a));
      ht.position.y = 1.96;
      g.add(ht);
      T(0.42, 0.014, 0, 1.86, 0xc9a24a, 0x5a4010);
      S(0.03, 0, 2.08, 0, 0x15151a);
      S(0.125, 0, 1.67, -0.015, 0x15151a, 1, 0.55, 1.05);
      S(0.1, 0.12, 1.6, 0.14, 0xe9eef2, 0.8, 1.7, 0.5);
      K(0.09, 0.7, 0x2fa3e0, 0.2, 0.85, 0.32, 2.2, 0, 0x0a4a70);
      S(0.05, 0.24, 0.95, -0.02, 0x3ad0ff, 1, 1, 0.4, 0x2090c0);
      SH(0xb08a3a);
      const md = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.17, 16), M(tone));
      md.position.y = 1.12;
      md.scale.z = 0.65;
      g.add(md);
      const rp = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), M(0xc9a24a, 0x5a4010));
      rp.rotation.x = Math.PI / 2;
      rp.position.y = 1;
      rp.scale.y = 0.7;
      g.add(rp);
      K(0.01, 0.3, 0xc9a24a, 0.05, 2.18, 0, 0, -0.3);
      K(0.01, 0.3, 0xc9a24a, -0.05, 2.18, 0, 0, 0.3);
      const og = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), M(0xc9a24a, 0x5a4010));
      og.position.set(0.4, 1.78, -0.05);
      og.scale.y = 1.5;
      g.add(og);
      [-1, 1].forEach(s =>
        [-1, 0, 1].forEach(i => S(0.022, s * 0.1 + i * 0.045, 0.1, -0.075, 0x7ad7ff, 1, 1, 1, 0x2090c0))
      );
    }
    if (xs === 'vex') {
      const mk = (r1: number, r2: number, h: number, col: number) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24, 1, true), M(col));
        m.material.side = THREE.DoubleSide;
        m.position.y = 0.74;
        g.add(m);
      };
      mk(0.15, 0.3, 0.42, 0xf4f1ea);
      mk(0.14, 0.27, 0.4, 0xd4a53a);
      S(0.14, 0, 1.36, -0.05, 0xd4a53a, 1, 1.1, 0.55);
      L([0.2, 1.52, -0.1], [-0.12, 1.1, -0.13], 0.02, 0.02, 0xd4a53a);
      S(0.03, 0.17, 1.56, -0.1, 0xe02030, 1, 1, 0.6, 0x801010);
      S(0.03, 0.23, 1.56, -0.1, 0xe02030, 1, 1, 0.6, 0x801010);
      T(0.14, 0.012, 0, 1.84, 0xd4a53a, 0x6a4a00);
      SH(0xd8ac40);
      [-1, 1].forEach(s => T(0.075, 0.012, s * 0.1, 0.2, 0xd4a53a, 0x6a4a00));
      [-1, 1].forEach(s => S(0.075, s * 0.1, 1.66, 0.02, c.hair, 0.8, 1.4, 1));
      K(0.07, 0.4, 0xd4a53a, 0.2, 1.7, -0.02, 0, -0.5);
      K(0.05, 0.28, 0xd4a53a, 0.28, 1.62, -0.02, 0, -0.9);
      K(0.05, 0.25, 0xd4a53a, 0.12, 1.74, -0.02, 0, -0.2);
      const bt = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 20), M(0x15151a));
      bt.rotation.x = Math.PI / 2;
      bt.position.y = 0.99;
      bt.scale.y = 0.7;
      g.add(bt);
      L([0.12, 0.99, -0.1], [0.14, 0.62, -0.12], 0.012, 0.012, 0x15151a);
      L([0.17, 0.99, -0.06], [0.2, 0.66, -0.08], 0.012, 0.012, 0x15151a);
      K(0.02, 0.06, 0xd4a53a, 0.14, 0.6, -0.12, Math.PI, 0);
      K(0.02, 0.06, 0xd4a53a, 0.2, 0.64, -0.08, Math.PI, 0);
    }
    if (xs === 'kai') {
      P(0.93, 0.14, 0.15, 0.15, 0x1d1d22);
      K(0.035, 0.22, 0xeeeeee, -0.09, 1.95, -0.02, 0, 0.5);
      K(0.035, 0.2, 0xe3c35a, 0.08, 1.95, -0.02, 0, -0.5);
      [
        [-0.09, -0.05, 0.7],
        [-0.03, 0.05, 0.2],
        [0.04, -0.02, -0.2],
        [0.09, 0.03, -0.7],
        [0, 0.1, 0.05],
      ].forEach(h => K(0.045, 0.18, 0x15151a, h[0], 1.9, h[1], 0, h[2]));
      [-1, 1].forEach(s => K(0.03, 0.12, 0x4aa8e0, s * 0.13, 1.75, 0, 0, -s * 1.4));
      L([0, 0.95, 0.08], [0, 0.82, 0.33], 0.035, 0.025, 0x4aa8e0);
      L([0, 0.82, 0.33], [0.1, 1.05, 0.5], 0.025, 0.015, 0x4aa8e0);
      K(0.05, 0.14, 0x4aa8e0, 0.12, 1.12, 0.52, 0, -0.3);
      BW();
      SH(0xc0392b);
      [-0.03, -0.01, 0.01, 0.03].forEach(x => K(0.008, 0.035, 0xffffff, x, 1.665, -0.118, Math.PI, 0));
      S(0.035, 0, 1.38, -0.15, 0xc0392b, 1, 1, 0.4, 0x601010);
      const kb = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 20), M(0x15151a));
      kb.rotation.x = Math.PI / 2;
      kb.position.y = 0.97;
      kb.scale.y = 0.7;
      g.add(kb);
      L([0.1, 0.98, -0.12], [-0.18, 0.9, -0.08], 0.02, 0.02, 0xc0392b);
      S(0.06, 0.2, 0.95, -0.04, 0x8a8d93, 1, 1, 0.5);
    }
    if (xs === 'milo') {
      P(0.93, 0.6, 0.15, 0.14, 0x2b2a3d);
      S(0.135, 0, 1.73, 0, 0xe8ecf4, 1, 1.15, 1.08);
      [-1, 1].forEach(s => S(0.02, s * 0.045, 1.74, -0.14, 0x4aa8ff, 1, 1, 0.5, 0x3388ff));
      K(0.035, 0.2, 0xe8ecf4, 0, 1.97, -0.04);
      [
        [-0.14, 0, 0.9],
        [0.14, 0, -0.9],
        [-0.1, 0.1, 0.6],
        [0.1, 0.1, -0.6],
        [0, 0.14, 0],
      ].forEach(h => K(0.05, 0.2, 0xdfe4ee, h[0], 1.82, h[1], 0, h[2]));
      L([0.27, 1.2, -0.1], [0.1, 1.28, -0.3], 0.065, 0.05, 0x7ab8ff, 0x2d6fe0);
      L([-0.2, 1.22, -0.2], [0.1, 1.3, -0.5], 0.065, 0.05, 0x7ab8ff, 0x2d6fe0);
      S(0.06, 0.1, 1.28, -0.3, 0x7ab8ff, 1, 1, 1, 0x2d6fe0);
      S(0.06, 0.1, 1.3, -0.5, 0x7ab8ff, 1, 1, 1, 0x2d6fe0);
      S(0.09, -0.3, 1.62, -0.02, 0xeef2fa, 1, 0.9, 1.3);
      K(0.04, 0.14, 0xeef2fa, -0.3, 1.62, -0.14, -Math.PI / 2);
      K(0.03, 0.14, 0x3a8fe0, -0.34, 1.74, -0.02, 0, 0.2, 0x2d6fe0);
      [1.3, 1.4, 1.5].forEach(y => K(0.02, 0.07, 0xc9ced6, 0.12, y, -0.1, -Math.PI / 2));
      [-1, 1].forEach(s => {
        S(0.085, s * 0.1, 0.07, -0.04, 0x2b2a3d, 1, 0.7, 1.8);
        K(0.03, 0.12, 0xc9ced6, s * 0.15, 0.2, 0, 0, -s * 1.2);
      });
      L([0.2, 0.98, -0.1], [0.22, 0.75, -0.1], 0.006, 0.006, 0xc9ced6);
    }
    if (xs === 'rex') {
      P(0.93, 0.6, 0.15, 0.14, 0x15151a);
      S(0.14, 0, 1.73, 0, 0x777b84, 1, 1.15, 1.08);
      S(0.03, 0, 1.72, -0.15, 0xff2d9b, 2.2, 0.6, 0.4, 0xff2d9b);
      K(0.05, 0.12, 0x777b84, 0, 1.68, -0.15, -Math.PI / 2);
      [-0.06, 0, 0.06].forEach((x, i) =>
        K(0.05, 0.28, 0xff2d9b, x, 2 + (i % 2) * 0.05, 0, 0, x * 3, 0xff2d9b)
      );
      T(0.09, 0.045, 0, 1.52, 0x15151a);
      S(0.13, 0.27, 1.56, 0, 0x777b84, 1, 0.8, 1.1);
      K(0.03, 0.15, 0x777b84, 0.3, 1.7, 0, 0, -0.3);
      K(0.03, 0.15, 0x777b84, 0.38, 1.63, 0, 0, -1);
      K(0.03, 0.15, 0x777b84, 0.37, 1.52, 0, 0, -1.5);
      S(0.04, 0, 1.4, -0.14, 0xff2d9b, 1.3, 1, 0.4, 0xff2d9b);
      L([-0.2, 1, 0.05], [0.12, 0.92, -0.75], 0.018, 0.018, 0x2a2a2f);
      BW();
      SH(0xd01e78);
      L([0.08, 0.98, -0.12], [0.3, 0.88, -0.02], 0.03, 0.03, 0xff2d9b);
      const rb = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), M(0x777b84));
      rb.rotation.x = Math.PI / 2;
      rb.position.y = 0.99;
      rb.scale.y = 0.7;
      g.add(rb);
      S(0.05, 0, 0.99, -0.12, 0xc9ced6, 1.4, 1, 0.4);
    }
    if (xs === 'mon') {
      const tn = c.tint || 0xb44bff;
      [-1, 1].forEach(s => {
        S(0.026, s * 0.05, 1.74, -0.115, tn, 1, 0.6, 0.5, tn);
        K(0.04, 0.24, 0x1a1a22, s * 0.09, 1.93, -0.02, 0, -s * 0.45);
        K(0.05, 0.2, 0x1a1a22, s * 0.25, 1.58, 0, 0, -s * 0.8);
      });
      S(0.03, 0, 1.36, -0.15, tn, 1.5, 2, 0.4, tn);
      K(0.015, 0.08, tn, 0.1, 1.28, -0.37, -Math.PI / 2, 0, tn);
      K(0.015, 0.08, tn, 0.1, 1.3, -0.57, -Math.PI / 2, 0, tn);
      T(0.13, 0.01, 0, 1.5, tn, tn);
    }
    if (c.gl) {
      const gr2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 20), M(c.gl, c.gl));
      gr2.rotation.x = Math.PI / 2;
      gr2.position.y = 1.28;
      gr2.scale.y = 0.65;
      g.add(gr2);
      [-1, 1].forEach(s => S(0.025, s * 0.2, 1.5, -0.03, c.gl!, 1, 1, 1, c.gl));
    }
    if (a.h === 5)
      [-0.1, -0.05, 0, 0.05, 0.1].forEach((x, i) =>
        K(0.03, 0.12 + (i % 2 ? 0 : 0.08), 0xffd24a, x, 1.95, -0.02, 0, -x * 3, 0x553300)
      );
    if (a.h === 6) {
      const rb = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 6, 20), M(0xff4a8a, 0x701030));
      rb.rotation.x = Math.PI / 2;
      rb.position.y = 1.83;
      g.add(rb);
      K(0.04, 0.14, 0xff4a8a, 0.14, 1.86, 0, 0, -1.1, 0x701030);
    }
    if (a.b === 5) {
      const sd = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12),
        M(0x4a8aff, 0x102a5a)
      );
      sd.rotation.x = Math.PI / 2;
      sd.position.set(0, 1.1, 0.2);
      g.add(sd);
      S(0.05, 0, 1.1, 0.23, 0xffd24a, 1, 1, 0.5, 0x553300);
    }
    if (a.b === 6) {
      L([0.1, 1.4, 0.2], [-0.2, 0.5, 0.25], 0.015, 0.015, 0xcfd8e0);
      L([0.1, 1.4, 0.2], [0.14, 1.5, 0.2], 0.03, 0.03, 0x222222);
    }
    if (a.l === 4)
      [-1, 1].forEach(s => {
        for (let i = 0; i < 3; i++)
          S(0.04 - i * 0.008, s * 0.1, 0.1, 0.18 + i * 0.12, 0x6af0ff, 1, 1, 2, 0x2090c0);
      });
    if (a.s === 1)
      [-1, 1].forEach(s => {
        K(0.05, 0.2, 0xc9ced6, s * 0.27, 1.62, 0, 0, -s * 0.8);
        K(0.04, 0.16, 0xc9ced6, s * 0.3, 1.5, 0, 0, -s * 1.2);
      });
    if (a.s === 2) [-1, 1].forEach(s => S(0.1, s * 0.26, 1.54, 0, 0x777b84, 1, 0.6, 1.2));
    if (a.s === 3) {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 8, 16), M(0xff4a8a));
      sc.rotation.x = Math.PI / 2;
      sc.position.y = 1.52;
      g.add(sc);
      L([0.08, 1.5, -0.05], [0.15, 1.1, 0.18], 0.03, 0.01, 0xff4a8a);
    }
    if (c.v) {
      const sv = 0xc9ced6;
      const gr = 0x8a8f98;
      const dm = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), M(sv));
      dm.position.set(0, 1.82, -0.1);
      dm.scale.set(1, 1.2, 0.45);
      g.add(dm);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.4, 4), M(sv));
      sp.position.set(0, 2.15, -0.06);
      g.add(sp);
      [-1, 1].forEach(s => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 4), M(sv));
        h.position.set(s * 0.22, 2, -0.04);
        h.rotation.z = -s * 1.15;
        g.add(h);
        const sd = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), M(sv));
        sd.position.set(s * 0.26, 1.55, 0);
        sd.rotation.z = -s * 0.9;
        g.add(sd);
        const ck = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 4), M(sv));
        ck.position.set(s * 0.1, 1.63, -0.1);
        ck.rotation.z = -s * 2.6;
        g.add(ck);
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), M(gr));
        t.rotation.x = -Math.PI / 2;
        t.position.set(s * 0.1, 0.05, -0.22);
        g.add(t);
      });
      S(0.035, 0, 1.82, -0.135, 0xffffff, 1, 1, 0.5, 0xffffff);
      const em = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 3), M(sv));
      em.rotation.x = Math.PI / 2;
      em.position.set(0, 1.36, -0.16);
      g.add(em);
      L([-0.16, 1.5, -0.12], [0.12, 1.24, -0.15], 0.012, 0.012, sv);
      L([0.16, 1.5, -0.12], [-0.12, 1.24, -0.15], 0.012, 0.012, sv);
      L([0.22, 1.22, -0.15], [0.12, 1.27, -0.27], 0.055, 0.05, gr);
      L([-0.12, 1.24, -0.28], [0.05, 1.29, -0.44], 0.055, 0.05, gr);
    }
    if (a.h === 1) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        M(0x111111)
      );
      m.position.set(0, 1.76, 0.01);
      m.scale.y = 1.1;
      g.add(m);
      S(0.1, 0, 1.79, -0.14, 0x111111, 1.5, 0.12, 1.3);
    }
    if (a.h === 2) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 12), M(c.c));
      m.position.y = 2.08;
      g.add(m);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 16), M(c.c));
      b.position.y = 1.85;
      g.add(b);
    }
    if (a.h === 3) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.1, 8), M(0xffd700, 0x332200));
      m.position.y = 1.9;
      g.add(m);
    }
    if (a.h === 4) T(0.16, 0.015, 0, 2.05, 0xffee88, 0xaa9900);
    if (a.b === 1) S(0.2, 0, 1.28, 0.17, 0x4b5320, 1, 1.3, 0.6);
    if (a.b === 2) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.95), M(0x7b1fa2));
      m.material.side = THREE.DoubleSide;
      m.position.set(0, 1.05, 0.17);
      m.rotation.x = 0.08;
      g.add(m);
    }
    if (a.b === 3)
      [-1, 1].forEach(s => {
        const m = S(0.3, s * 0.35, 1.35, 0.2, 0xffffff, 0.1, 1.1, 0.55);
        m.rotation.z = -s * 0.35;
      });
    if (a.b === 4)
      [-1, 1].forEach(s => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 10), M(0x888c94));
        m.position.set(s * 0.1, 1.28, 0.17);
        g.add(m);
        S(0.05, s * 0.1, 1.05, 0.17, 0xff7a2f, 1, 1, 1, 0xaa3300);
      });
    [-1, 1].forEach(s => {
      const x = s * 0.1;
      if (a.l === 1) L([x, 0.02, 0], [x, 0.24, 0], 0.09, 0.085, 0x5b3a1e);
      if (a.l === 2) L([x, 0.12, 0], [x, 0.45, 0], 0.085, 0.075, 0x9aa5b1);
      if (a.l === 3) {
        T(0.065, 0.013, x, 0.15, 0x00e5ff, 0x00a5bf);
        T(0.075, 0.013, x, 0.38, 0x00e5ff, 0x00a5bf);
      }
    });

    const kids = g.children.slice();
    const lp: Record<number, THREE.Group> = {};
    [-1, 1].forEach(s => {
      const p = new THREE.Group();
      p.position.set(s * 0.1, 0.93, 0);
      g.add(p);
      lp[s] = p;
    });
    kids.forEach(m => {
      if (m.position.y < 0.94 && Math.abs(m.position.x) > 0.05) {
        const p = lp[Math.sign(m.position.x)];
        m.position.x -= p.position.x;
        m.position.y -= 0.93;
        p.add(m);
      }
    });
    g.userData.legs = [lp[-1], lp[1]];
    if (c.v) g.scale.set(1, 1.12, 1);
    g.userData.bs = c.v ? 1.12 : 1;
    return g;
  }

  function setSkin() {
    if (me) {
      scene.remove(me);
      disposeObj(me);
    }
    const c = curC();
    me = avatar2(c, acc);
    scene.add(me);
    (gun.material as THREE.MeshStandardMaterial).color.setHex(c.ac || c.c);
    if (ART[c.n]) {
      ($('art') as HTMLImageElement).src = ART[c.n];
      $('art').style.display = 'block';
      ($('pt') as HTMLImageElement).src = ART[c.n];
      $('pt').style.display = 'block';
    }
    $('cd').textContent =
      c.n +
      ' (' +
      (c.v ? 'monster' : c.g === 'M' ? 'male' : 'female') +
      ') · ' +
      c.d +
      ' · Skill: ' +
      c.a +
      ' (' +
      c.cd +
      's)\n' +
      (LORE[c.n] || '');
  }

  // Maps
  const MAPS = [
    {
      n: 'Arena',
      bg: 0x10141c,
      fl: 0x1d232e,
      wl: 0x2a3140,
      ob: 0x3b4a63,
      L: [
        [-10, -8, 6, 3, 2],
        [12, 6, 2, 3, 8],
        [0, 14, 8, 2.5, 2],
        [-18, 12, 3, 3, 3],
        [18, -14, 5, 3, 5],
        [-6, -22, 2, 3, 10],
        [26, 22, 6, 2.5, 2],
      ],
    },
    {
      n: 'Neon Foundry',
      bg: 0x0c0a18,
      fl: 0x161226,
      wl: 0x2a1f4d,
      ob: 0x7a3fd0,
      L: [
        [0, 0, 6, 4, 6],
        [-20, -10, 2, 3, 16],
        [20, 10, 2, 3, 16],
        [-12, 20, 10, 2.5, 2],
        [12, -20, 10, 2.5, 2],
        [28, -24, 4, 3, 4],
        [-28, 24, 4, 3, 4],
      ],
    },
    {
      n: 'Dust Ridge',
      bg: 0x2a1c12,
      fl: 0x5a4630,
      wl: 0x6a5030,
      ob: 0x8a6a40,
      L: [
        [-14, 6, 5, 2, 5],
        [10, -6, 7, 2.5, 4],
        [0, -26, 12, 2, 2],
        [22, 18, 4, 3, 4],
        [-26, -14, 6, 2.5, 3],
        [-4, 18, 3, 2, 3],
        [16, 2, 3, 2, 6],
        [-22, 26, 5, 2, 2],
      ],
    },
  ];

  function buildMap(i: number) {
    mapI = i;
    const q = MAPS[i];
    solids.forEach(o => {
      scene.remove(o);
      disposeObj(o);
    });
    solids.length = 0;
    obs.length = 0;
    scene.background = new THREE.Color(q.bg);
    (scene.fog as THREE.Fog).color.setHex(q.bg);
    (fl.material as THREE.MeshStandardMaterial).color.setHex(q.fl);
    box(0, -40, 80, 6, 1, q.wl);
    box(0, 40, 80, 6, 1, q.wl);
    box(-40, 0, 1, 6, 80, q.wl);
    box(40, 0, 1, 6, 80, q.wl);
    q.L.forEach(a => box(a[0], a[1], a[2], a[3], a[4], q.ob));
  }
  buildMap(0);

  function mapCards() {
    const el = $('maps');
    const hx = (n: number) => '#' + n.toString(16).padStart(6, '0');
    el.innerHTML = '';
    MAPS.forEach((q, i) => {
      const d = document.createElement('div');
      d.className = 'mc' + (i === mapI ? ' on' : '');
      d.innerHTML =
        '<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="' +
        hx(q.bg) +
        '"/><rect x="1" y="1" width="78" height="78" fill="' +
        hx(q.fl) +
        '" stroke="' +
        hx(q.wl) +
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
        '</g></svg><b>' +
        q.n +
        '</b>';
      d.onclick = e => {
        e.stopPropagation();
        buildMap(i);
        mapCards();
        $('mapb').textContent = '🗺️ Map: ' + q.n;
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
    ren.toneMapping = k === 'legacy' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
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

  grp('[data-q]', b => setQ(b.dataset.q as keyof typeof QS));
  setQ('med');

  // Shop
  function pxAv(cv: HTMLCanvasElement, c: CharDef) {
    const x = cv.getContext('2d');
    if (!x) return;
    const h = (n: number) => '#' + (n >>> 0).toString(16).padStart(6, '0');
    const R = (col: number, a: number, b: number, w: number, hh: number) => {
      x.fillStyle = h(col);
      x.fillRect(a, b, w, hh);
    };
    const sk = c.sk || 0xe0b090;
    x.clearRect(0, 0, 16, 24);
    R(c.hair, 5, 1, 6, 3);
    R(sk, 5, 4, 6, 4);
    R(0x111111, 6, 5, 1, 1);
    R(0x111111, 9, 5, 1, 1);
    R(c.c, 4, 8, 8, 7);
    R(c.sl || sk, 2, 8, 2, 6);
    R(c.sl || sk, 12, 8, 2, 6);
    R(c.pn || 0x2d3340, 5, 15, 3, 7);
    R(c.pn || 0x2d3340, 8, 15, 3, 7);
    R(0x111111, 5, 22, 3, 2);
    R(0x111111, 8, 22, 3, 2);
    if (c.gl) R(c.gl, 4, 11, 8, 1);
    if (c.ac) R(c.ac, 6, 9, 4, 1);
  }

  function shopR() {
    let h = '';
    if (shopT === 'w') {
      WPN.forEach((w, i) => {
        const o = own.w[i];
        const q = ew === i;
        h +=
          '<div class="sc"><b>' +
          w.n +
          '</b><span>' +
          w.s +
          '</span><button class="cb sm' +
          (q ? ' on' : '') +
          '" data-w="' +
          i +
          '">' +
          (q ? 'EQUIPPED' : o ? 'EQUIP' : 'BUY \u25c6' + w.p) +
          '</button></div>';
      });
    } else {
      chars.forEach((c, ci) => {
        h += '<div class="sr"><b>' + c.n + '</b>';
        SKV[c.n].forEach((s, si) => {
          const o = si === 0 || own.s[c.n + si];
          const q = (eqS[c.n] || 0) === si;
          h +=
            '<div class="sc"><canvas data-px="' +
            ci +
            ',' +
            si +
            '" width="16" height="24"></canvas><span>' +
            s.n +
            '</span><button class="cb sm' +
            (q ? ' on' : '') +
            '" data-s="' +
            ci +
            ',' +
            si +
            '">' +
            (q ? 'EQUIPPED' : o ? 'EQUIP' : 'BUY \u25c6' + SP[si]) +
            '</button></div>';
        });
        h += '</div>';
      });
    }
    $('shc').innerHTML = h;
    $('shc')
      .querySelectorAll<HTMLCanvasElement>('canvas[data-px]')
      .forEach(cv => {
        const a = cv.dataset.px!.split(',');
        const ci = +a[0];
        const si = +a[1];
        pxAv(cv, Object.assign({}, chars[ci], SKV[chars[ci].n][si]));
      });
    $('sd').textContent = '\u25c6 ' + dia;
  }

  $('shw').onclick = e => {
    e.stopPropagation();
    shopT = 'w';
    $('shop').style.display = 'block';
    shopR();
  };
  $('shs').onclick = e => {
    e.stopPropagation();
    shopT = 's';
    $('shop').style.display = 'block';
    shopR();
  };
  $('shop').onclick = e => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.id === 'sx') {
      $('shop').style.display = 'none';
      return;
    }
    if (b.dataset.t) shopT = b.dataset.t as 'w' | 's';
    else if (b.dataset.w !== undefined) {
      const i = +b.dataset.w;
      if (own.w[i]) equip(i);
      else if (dia >= WPN[i].p) {
        dia -= WPN[i].p;
        own.w[i] = 1;
        equip(i);
        gain(0);
      }
    } else if (b.dataset.s) {
      const a = b.dataset.s.split(',');
      const n = chars[+a[0]].n;
      const si = +a[1];
      if (si === 0 || own.s[n + si]) {
        eqS[n] = si;
        save();
      } else if (dia >= SP[si]) {
        dia -= SP[si];
        own.s[n + si] = 1;
        eqS[n] = si;
        gain(0);
      }
      if (chars[+a[0]] === chars[ch]) setSkin();
    }
    shopR();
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
    return t
      .replace(/\{n\}/g, chars[ch].n)
      .replace(/\{a\}/g, chars[(ch + 1) % 6].n)
      .replace(/\{b\}/g, chars[(ch + 2) % 6].n);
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
    const A = ART[who];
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
    if (document.pointerLockElement) document.exitPointerLock();
    dl = lines;
    di = 0;
    $('t').textContent = title;
    $('st').style.display = 'none';
    $('cfg').style.display = 'none';
    $('pauseBar').style.display = 'none';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'none';
    $('s').style.display = 'block';
    $('dlg').style.display = 'block';
    drawScene($('dcv') as HTMLCanvasElement, sc);
    dShow();
    $('ov').style.display = 'flex';
    if (touch) {
      $('tc').style.display = 'none';
      down = false;
      mv.x = mv.y = 0;
    }
  }

  function startStory() {
    inStory = true;
    storyFinished = false;
    chap = 1;
    clearAllEntities();
    score = 0;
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
    hp = mhp();
    abCd = 0;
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
    gpSprintToggle = false;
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
      showDlg(
        [
          ['Narrator', EPI],
          ['{a}', 'We carried the shard out. Others will come for it.'],
        ],
        'THE END',
        6
      );
    } else {
      chap++;
      showDlg((a ? ([['Narrator', a]] as [string, string][]) : []).concat(CH[chap - 1].dl), CH[chap - 1].t, CH[chap - 1].sc);
    }
  }

  const EN: CharDef[] = [
    {n: 'Shadebound', mon: 1, g: 'M', x: 'mon', c: 0x2a1b3d, hair: 0x14091f, sk: 0x4a3a6a, pn: 0x1d1230, tint: 0xb44bff, a: '', cd: 0, f: () => {}, d: ''},
    {n: 'Emberhound', mon: 1, g: 'M', x: 'mon', c: 0x3d1b1b, hair: 0x1f0909, sk: 0x6a3a3a, pn: 0x2a1212, tint: 0xff6a3a, a: '', cd: 0, f: () => {}, d: ''},
    {n: 'Frostgunner', mon: 1, g: 'F', x: 'mon', c: 0x1b2f3d, hair: 0x09161f, sk: 0x3a5a6a, pn: 0x122230, tint: 0x3ad0ff, a: '', cd: 0, f: () => {}, d: ''},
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
    const m = avatar2(Object.assign({}, T3, {gl: T3.tint, armed: k % 3 === 2}), {h: k % 3 === 1 ? 5 : 0, b: 0, l: 0});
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
    const chDef: CharDef = {
      n: b.nm || 'BOSS',
      mon: 1,
      g: 'M',
      x: 'mon',
      c: b.c || 0x2a1b3d,
      hair: 0x14091f,
      sk: b.sk || 0x4a3a6a,
      pn: 0x1d1230,
      tint: b.t || 0xff3a6a,
      a: '',
      cd: 0,
      f: () => {},
      d: '',
    };
    const m = b.v
      ? avatar2(Object.assign({}, chars[chars.length - 1], {gl: 0xb06aff}), {h: 4, b: 0, l: 0})
      : avatar2(chDef, {h: 3, b: 2, l: 0});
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
    return losRc.intersectObjects(solids, false).length === 0;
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
    const sl = slow > 0 ? 0.35 : 1;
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
    const v = Math.min(1, d / (dt || 0.016) / 5.5);
    const q = (n: number) => Math.min(1, dt * n);
    u.ph = (u.ph || 0) + Math.min(d, 0.5) * 7;
    u.amp = (u.amp || 0) + (v - (u.amp || 0)) * q(10);
    const w = Math.sin(u.ph) * 0.9 * u.amp;
    let l0 = w;
    let l1 = -w;
    let lean = -0.2 * u.amp * (u.spr ? 1.5 : 0.6);
    let bob =
      Math.abs(Math.sin(u.ph)) * 0.07 * u.amp +
      Math.sin(performance.now() / 600) * 0.01 * (1 - u.amp);
    if (u.air) {
      l0 = 0.75;
      l1 = -0.4;
      lean = -0.1;
    }
    if (u.sl) {
      l0 = 1.25;
      l1 = 1.05;
      lean = 0.8;
      bob = -0.2;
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
  }

  // Tutorial prompts dynamically matching active device
  let ti = 0;
  let tm = 0;
  let ty = 0;
  let lyaw = 0;
  const TS: [() => string, () => boolean][] = [
    [
      () =>
        dev === 'g'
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
              keyLabel(kb.right),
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
      () =>
        dev === 'g'
          ? 'Shoot the Golem: Hold RT'
          : dev === 'm'
            ? 'Shoot the Golem: Tap/hold FIRE'
            : 'Shoot the Golem: ' + (kb.fire === 'Mouse0' ? 'Click' : 'Press ' + keyLabel(kb.fire)),
      () => shots >= 3,
    ],
    [
      () =>
        dev === 'g'
          ? 'Reload: Press X'
          : dev === 'm'
            ? 'Reload: Tap RELOAD'
            : 'Reload: Press ' + keyLabel(kb.reload),
      () => reloadT > 0,
    ],
    [
      () =>
        dev === 'g'
          ? 'Sprint: Hold LB or press L3, then move'
          : dev === 'm'
            ? 'Sprint: Hold SPRINT + move'
            : 'Sprint: Hold ' + keyLabel(kb.sprint) + ' + ' + keyLabel(kb.forward),
      () => Math.hypot(vx, vz) > 7.5,
    ],
    [
      () =>
        dev === 'g'
          ? 'Use skill: Press RB'
          : dev === 'm'
            ? 'Use skill: Tap SKILL'
            : 'Use skill: Press ' + keyLabel(kb.skill),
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
    () => 'Sprint, then press ' + keyLabel(kb.crouch) + ' (or B on Controller) to slide under fire.',
    () => 'Press ' + keyLabel(kb.skill) + ' (or RB on Controller) to use your skill. Cooldowns matter.',
    () => 'Press ' + keyLabel(kb.view) + ' (or Y on Controller) to swap between first and third person.',
    () => 'Customize your reticle anytime with the 🎯 CROSSHAIR studio.',
    () => 'Remap PC controls anytime in ⌨️ KEYBINDS.',
    () => 'Training mode is the best way to warm up your aim.',
    () => 'In Free for all, let the bots shoot each other.',
    () => 'Feeling lag? Drop the graphics to Low or Potato.',
    () => 'Rex shield blocks everything. Use it on the boss.',
  ];
  function tip() {
    $('tip').textContent = '💡 ' + TIPS[(Math.random() * TIPS.length) | 0]();
  }
  tip();
  const tipTimer = setInterval(tip, 5000);

  // Character buttons & accessory buttons
  const chr = $('chr');
  chr.innerHTML = '';
  chars.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'cb sm' + (i ? '' : ' on');
    b.textContent = (c.v ? '\u2620 ' : c.g === 'M' ? '\u2642 ' : '\u2640 ') + c.n;
    b.style.borderColor = '#' + (c.ac || c.c).toString(16).padStart(6, '0');
    b.onclick = e => {
      e.stopPropagation();
      ch = i;
      [...chr.children].forEach(x => x.classList.toggle('on', x === b));
      setSkin();
    };
    chr.appendChild(b);
  });

  function lab() {
    document.querySelectorAll<HTMLElement>('[data-a]').forEach(b => {
      const k = b.dataset.a as keyof AccState;
      const L: Record<keyof AccState, [string, string[]]> = {
        h: ['Head', heads],
        b: ['Back', backs],
        l: ['Legs', legsA],
        s: ['Shoulders', shs],
      };
      b.textContent = L[k][0] + ': ' + L[k][1][acc[k]];
    });
  }
  document.querySelectorAll<HTMLElement>('[data-a]').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const k = b.dataset.a as keyof AccState;
      const len = {h: heads, b: backs, l: legsA, s: shs}[k].length;
      acc[k] = (acc[k] + 1) % len;
      lab();
      setSkin();
    };
  });
  lab();
  setSkin();

  grp('[data-m]', b => {
    mode = b.dataset.m as typeof mode;
  });
  grp('[data-v]', b => {
    view = +b.dataset.v as 1 | 3;
  });
  grp('[data-gs]', b => {
    gpSens = b.dataset.gs as GpSensKey;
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
    for (let i = 0; i < 5; i++) {
      const s = chars[(ch + 1 + i) % chars.length];
      const b: BotObj = {
        m: avatar2(s, {h: i % 5, b: (i * 2) % 5, l: i % 4}),
        hp: 100,
        k: 0,
        cd: 1 + i * 0.3,
        bot: 1,
      };
      b.m.traverse(o => {
        o.userData.e = b;
      });
      place(b);
      scene.add(b.m);
      bots.push(b);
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
    const r = rp();
    cam.position.set(r.x, 1.7, r.z);
    resolve(cam.position, 0.5);
  }

  function start() {
    ensureAudio();
    clearAllEntities();
    inStory = false;
    storyFinished = false;
    $('st').style.display = 'none';
    $('dlg').style.display = 'none';
    $('pauseBar').style.display = 'none';
    $('t').textContent = 'THE ARTIFACT';
    hp = mhp();
    abCd = 0;
    shield = 0;
    rapid = 0;
    slow = 0;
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
    cam.position.set(0, 1.7, 30);
    resolve(cam.position, 0.5);
    vx = vz = 0;
    sld = 0;
    yaw = 0;
    pitch = 0;
    vy = 0;
    if (mode === 'train') {
      for (let i = 0; i < 3; i++) addTarget();
    } else if (mode === 'ffa') {
      spawnBots();
    } else {
      spawnWave();
    }
    state = 'play';
  }

  function end(t: string, s: string, victory = false) {
    state = 'over';
    down = false;
    gpSprintToggle = false;
    if (document.pointerLockElement) document.exitPointerLock();
    if (touch) {
      $('tc').style.display = 'none';
      mv.x = mv.y = 0;
    }
    $('ov').style.display = 'flex';
    $('pauseBar').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'block';
    $('t').textContent = t;
    $('s').style.display = 'block';
    $('s').textContent =
      s + (inStory && !storyFinished ? ' — click PLAY to retry chapter' : ' — click PLAY to play again');
    $('cfg').style.display = 'flex';
    if (mode === 'waves' && !inStory) {
      submitWavesRun(victory);
    }
  }

  function pauseGame() {
    if (state !== 'play') return;
    state = 'pause';
    down = false;
    gpZoom = false;
    gpNavGuard = performance.now() + 260;
    if (document.pointerLockElement) document.exitPointerLock();
    if (touch) {
      $('tc').style.display = 'none';
      mv.x = mv.y = 0;
    }
    $('cfg').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
    const lbP = document.getElementById('lbPanel');
    if (lbP) lbP.style.display = 'none';
    $('pauseBar').style.display = 'flex';
    $('t').textContent = 'PAUSED';
    $('s').style.display = 'block';
    $('s').textContent =
      dev === 'g' ? 'Press A / Start or click RESUME' : 'Click RESUME to continue';
    $('ov').style.display = 'flex';
  }

  function resumeGame() {
    if (state !== 'pause') return;
    ensureAudio();
    $('pauseBar').style.display = 'none';
    if (dev === 'p') {
      ren.domElement.requestPointerLock();
    } else if (touch) {
      $('ov').style.display = 'none';
      $('tc').style.display = 'block';
    } else {
      $('ov').style.display = 'none';
    }
    state = 'play';
  }

  function goMainMenu() {
    state = 'menu';
    down = false;
    gpZoom = false;
    gpSprintToggle = false;
    clearAllEntities();
    if (document.pointerLockElement) document.exitPointerLock();
    $('pauseBar').style.display = 'none';
    $('dlg').style.display = 'none';
    $('st').style.display = 'none';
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
    $('ov').style.display = 'flex';
    fetchLeaderboards();
  }

  function launchPlay() {
    if (!dev) return;
    ensureAudio();
    if (state === 'card' && dlgNext()) return;
    if (state === 'card' && storyFinished) {
      storyFinished = false;
      inStory = false;
      end('VICTORY!', 'Story Complete · Score ' + score);
      return;
    }
    if (mode === 'story' && state !== 'pause' && state !== 'card' && !(state === 'over' && inStory)) {
      startStory();
      return;
    }
    if (dev === 'p') {
      ren.domElement.requestPointerLock();
    } else if (touch) {
      $('ov').style.display = 'none';
      $('tc').style.display = 'block';
    } else {
      $('ov').style.display = 'none';
    }
    if (state === 'card' || (state === 'over' && inStory && mode === 'story')) {
      beginChap();
    } else if (state === 'pause') {
      resumeGame();
    } else {
      start();
    }
    state = 'play';
  }

  function reload() {
    if (reloadT <= 0 && ammo < MAG) reloadT = 1.2;
  }

  function shootRay() {
    const sp = WP().sp || 0;
    rc.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp), cam);
    const shootables: THREE.Object3D[] = [];
    enemies.forEach(e => shootables.push(e.m));
    targets.forEach(t => shootables.push(t.m));
    bots.forEach(b => shootables.push(b.m));
    solids.forEach(s => shootables.push(s));

    const hitsList = rc.intersectObjects(shootables, true);
    let h = hitsList[0];
    if (view === 3 && me && hitsList.length > 0) {
      const playerHead = new THREE.Vector3(me.position.x, cam.position.y, me.position.z);
      const minDist = Math.max(0, cam.position.distanceTo(playerHead) - 0.35);
      h = hitsList.find(it => it.distance >= minDist) || hitsList[0];
    }

    const from =
      view === 3 && me
        ? new THREE.Vector3(me.position.x, 1.2, me.position.z)
        : new THREE.Vector3(0.25, -0.2, -0.9).applyMatrix4(cam.matrixWorld);
    const to = h ? h.point : new THREE.Vector3(0, 0, -60).applyMatrix4(cam.matrixWorld);
    addTr(from, to, 0xffdd88);

    if (h && h.object.userData.e) {
      const e = h.object.userData.e as EnemyObj & TargetObj & BotObj;
      $('hm').style.opacity = '1';
      hitT = 0.12;
      sfx(600, 0.06, 'square', 0.06);
      if (e.tg) {
        hits++;
        score++;
        if (hits % 10 === 0) gain(1);
        tele(e);
      } else if (e.bot) {
        hits++;
        e.hp -= 25 * WP().d;
        if (e.hp <= 0) {
          score++;
          gain(2);
          e.hp = 100;
          place(e);
          sfx(300, 0.2, 'triangle', 0.12);
        }
      } else {
        hits++;
        e.hp -= WP().d;
        // Keep Training Golem alive until final tutorial step
        if (mode === 'story' && chap === 1 && ti < TS.length - 1 && e.hp < 1) {
          e.hp = 1;
        }
        flashE(e.m, 1);
        e.f = 0.06;
        if (e.hp <= 0) {
          removeEnemy(e);
          kills++;
          score += e.boss ? 200 : 10 * wave;
          gain(e.boss ? 25 : e.kind === 'gun' ? 2 : 1);
          sfx(300, 0.2, 'triangle', 0.12);
        }
      }
    }
    if (ammo <= 0 && mode !== 'train') reload();
  }

  function shoot() {
    if (fireT > 0) return;
    if (mode !== 'train') {
      if (ammo <= 0 || reloadT > 0) return;
      ammo--;
    }
    shots++;
    shotAt = performance.now();
    fireT = (rapid > 0 ? 0.5 : 1) * WP().r;
    recoil = 1;
    pitch = Math.min(1.5, pitch + 0.012);
    yaw += (Math.random() - 0.5) * 0.008;
    mf.intensity = 3;
    sfx(180, 0.12, 'sawtooth', 0.15);
    const np = WP().pl || 1;
    for (let pi = 0; pi < np; pi++) shootRay();
    if (ammo <= 0 && mode !== 'train') reload();
  }

  function trySlide() {
    if (Math.hypot(vx, vz) > 6 && sld <= 0) {
      sld = 0.8;
      slx = vx * 1.3;
      slz = vz * 1.3;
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
      target.closest('#lbPanel')
    ) {
      if (state !== 'card') return;
    }
    launchPlay();
  };

  const onPointerLockChange = () => {
    if (dev !== 'p') return;
    const L = !!document.pointerLockElement;
    if (L) {
      $('ov').style.display = 'none';
    } else if (state === 'play') {
      pauseGame();
    }
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);

  const triggerBindPress = (code: string) => {
    if (state !== 'play') return;
    if (code === kb.fire) down = true;
    if (code === kb.reload) reload();
    if (code === kb.view) view = view === 1 ? 3 : 1;
    if (code === kb.skill) useAb();
    if (code === kb.crouch && Math.hypot(vx, vz) > 6 && sld <= 0) {
      sld = 0.7;
      slx = vx * 1.25;
      slz = vz * 1.25;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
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
      if ($('kbModal').style.display === 'block') {
        closeKeybindsModal();
        return;
      }
      if ($('xhModal').style.display === 'block') {
        $('xhModal').style.display = 'none';
        return;
      }
      if ($('shop').style.display === 'block') {
        $('shop').style.display = 'none';
        return;
      }
    }
    const firstPress = !keys[e.code];
    keys[e.code] = 1;
    if (state === 'play' && firstPress) {
      triggerBindPress(e.code);
    }
    if (e.code === 'Space' || (state === 'play' && Object.values(kb).includes(e.code))) {
      e.preventDefault();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = 0;
    if (e.code === kb.fire && dev === 'p') down = false;
  };
  const onMouseDown = (e: MouseEvent) => {
    const mCode = 'Mouse' + e.button;
    if (listeningBind) {
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('#kbClose') || target.closest('#kbReset'))) return;
      e.preventDefault();
      e.stopPropagation();
      applyKeyBind(listeningBind, mCode);
      return;
    }
    keys[mCode] = 1;
    if (dev === 'p' && state === 'play') {
      triggerBindPress(mCode);
    }
  };
  const onMouseUp = (e: MouseEvent) => {
    const mCode = 'Mouse' + e.button;
    keys[mCode] = 0;
    if (mCode === kb.fire) down = false;
  };
  const onContextMenu = (e: MouseEvent) => {
    if (listeningBind || state === 'play') e.preventDefault();
  };
  const onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement) {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * 0.0022));
    }
  };
  const onWindowBlur = () => {
    for (const k of Object.keys(keys)) keys[k] = 0;
    down = false;
  };

  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('mousedown', onMouseDown);
  addEventListener('mouseup', onMouseUp);
  addEventListener('mousemove', onMouseMove);
  addEventListener('contextmenu', onContextMenu);
  addEventListener('blur', onWindowBlur);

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
    const t = e.changedTouches[0];
    jid = t.identifier;
    jo = {x: t.clientX, y: t.clientY};
    jr.style.display = 'block';
    jr.style.left = jo.x - 50 + 'px';
    jr.style.top = jo.y - 50 + 'px';
  };
  const onJzMove = (e: TouchEvent) => {
    e.preventDefault();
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
    const t = e.changedTouches[0];
    lid = t.identifier;
    lx = t.clientX;
    ly = t.clientY;
  };
  const onLzMove = (e: TouchEvent) => {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === lid) {
        yaw -= (t.clientX - lx) * 0.006;
        pitch = Math.max(-1.5, Math.min(1.5, pitch - (t.clientY - ly) * 0.006));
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
    const b = $(id);
    const onStart = (e: TouchEvent) => {
      e.preventDefault();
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

  function pollGamepad(dt: number): {mx: number; my: number; sprint: boolean; jump: boolean; crouch: boolean} {
    updateGamepadUI();
    const gp = getActiveGamepad();
    if (!gp) {
      gpZoom = false;
      return {mx: 0, my: 0, sprint: false, jump: false, crouch: false};
    }
    const btns = gp.buttons.map(b => b.pressed || b.value > 0.5);
    const justPressed = (idx: number) => !!btns[idx] && !prevGpBtns[idx];
    const now = performance.now();

    if (dev === 'g' && now > gpNavGuard) {
      if (state === 'play') {
        // Right stick aim with smooth curve
        const rx = deadzone(gp.axes[2] || 0);
        const ry = deadzone(gp.axes[3] || 0);
        const sens = GP_SENS[gpSens] * (gpZoom ? 0.55 : 1);
        const cx = Math.sign(rx) * (0.4 * Math.abs(rx) + 0.6 * rx * rx);
        const cy = Math.sign(ry) * (0.4 * Math.abs(ry) + 0.6 * ry * ry);
        yaw -= cx * sens * dt;
        pitch = Math.max(-1.5, Math.min(1.5, pitch - cy * sens * 0.78 * dt));

        // RT Fire & LT Zoom
        const rtVal = gp.buttons[7] ? gp.buttons[7].value : 0;
        down = rtVal > 0.25 || !!btns[7];
        const ltVal = gp.buttons[6] ? gp.buttons[6].value : 0;
        gpZoom = ltVal > 0.25 || !!btns[6];

        if (justPressed(1)) trySlide();
        if (justPressed(2)) reload();
        if (justPressed(3)) view = view === 1 ? 3 : 1;
        if (justPressed(5)) useAb();
        if (justPressed(10)) gpSprintToggle = !gpSprintToggle;
        if (justPressed(9)) {
          prevGpBtns = btns;
          pauseGame();
          return {mx: 0, my: 0, sprint: false, jump: false, crouch: false};
        }
      } else if (
        $('shop').style.display !== 'block' &&
        $('xhModal').style.display !== 'block' &&
        $('kbModal').style.display !== 'block'
      ) {
        if (justPressed(0) || justPressed(9)) {
          gpNavGuard = now + 260;
          prevGpBtns = btns;
          launchPlay();
          return {mx: 0, my: 0, sprint: false, jump: false, crouch: false};
        }
      }
    }

    const ax = deadzone(gp.axes[0] || 0);
    const ay = deadzone(gp.axes[1] || 0);
    if (Math.hypot(ax, ay) < 0.25) gpSprintToggle = false;
    prevGpBtns = btns;

    return {
      mx: ax,
      my: ay,
      sprint: !!btns[4] || gpSprintToggle,
      jump: !!btns[0],
      crouch: !!btns[1],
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

    const sp2 = isSprintingForward ? 7 : 0;
    sprK += (sp2 - sprK) * Math.min(1, 6 * dt);
    const zoomOff = gpZoom && state === 'play' ? -13 : 0;
    const fv = 75 + kick * 18 + sprK + zoomOff;
    if (Math.abs(cam.fov - fv) > 0.05) {
      cam.fov = fv;
      cam.updateProjectionMatrix();
    }
    (gun.material as THREE.MeshStandardMaterial).emissive.setHex(rapid > 0 ? 0xff6a00 : 0);
    const tc = slow > 0 ? '#6a5cff' : rapid > 0 ? '#ff9a2e' : shield > 0 ? '#44aaff' : '';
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

    if (state === 'play') {
      if (touch && innerHeight > innerWidth) {
        ren.render(scene, cam);
        return;
      }

      const wantSprint =
        (isBindDown('sprint') || touchSprint || gpIn.sprint) &&
        !(isBindDown('crouch') || touchCrouch || gpIn.crouch);
      const wantCrouch = !!(isBindDown('crouch') || touchCrouch || gpIn.crouch);
      const sp = (wantSprint ? 9 : 5.5) * (chars[ch].spd || 1) * (wantCrouch && sld <= 0 ? 0.6 : 1);

      let f = (isBindDown('forward') ? 1 : 0) - (isBindDown('back') ? 1 : 0) - mv.y - gpIn.my;
      let s = (isBindDown('right') ? 1 : 0) - (isBindDown('left') ? 1 : 0) + mv.x + gpIn.mx;
      const l = Math.max(1, Math.hypot(f, s));
      f /= l;
      s /= l;
      sprintForward = wantSprint && f > 0.25;

      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const p = cam.position;
      const tx = (-sn * f + cs * s) * sp;
      const tz = (-cs * f - sn * s) * sp;
      const accel = p.y > eh + 0.1 ? 3 : f || s ? 14 : 9;
      vx += (tx - vx) * Math.min(1, accel * dt);
      vz += (tz - vz) * Math.min(1, accel * dt);
      if (sld > 0) {
        sld -= dt;
        vx = slx * (0.6 + sld);
        vz = slz * (0.6 + sld);
      }
      p.x += vx * dt;
      p.z += vz * dt;
      resolve(p, 0.5);
      p.x = Math.max(-38, Math.min(38, p.x));
      p.z = Math.max(-38, Math.min(38, p.z));

      eh += ((wantCrouch || sld > 0 ? 1.1 : 1.7) - eh) * Math.min(1, 12 * dt);
      if ((isBindDown('jump') || touchJump || gpIn.jump) && p.y <= eh + 0.06 && vy <= 0) {
        vy = 8 * (chars[ch].jmp || 1);
      }
      p.y += vy * dt;
      vy -= 25 * dt;
      if (p.y <= eh + 0.05 && vy <= 0) {
        p.y = eh;
        vy = 0;
      }

      runTimeSec += dt;
      fireT -= dt;
      abCd -= dt;
      shield -= dt;
      rapid -= dt;
      slow -= dt;
      if (down) shoot();
      if (reloadT > 0) {
        reloadT -= dt;
        if (reloadT <= 0) ammo = MAG;
      }

      for (const e of enemies) {
        if (enemyAI(e, dt, p)) continue;
      }

      if (mode === 'ffa') {
        for (const b of bots) {
          const bp = b.m.position;
          let td = Math.hypot(p.x - bp.x, p.z - bp.z);
          let tg: {x: number; z: number; pl?: number; o?: BotObj} = {x: p.x, z: p.z, pl: 1};
          for (const o of bots) {
            if (o !== b) {
              const d = Math.hypot(o.m.position.x - bp.x, o.m.position.z - bp.z);
              if (d < td) {
                td = d;
                tg = {x: o.m.position.x, z: o.m.position.z, o};
              }
            }
          }
          const dx = tg.x - bp.x;
          const dz = tg.z - bp.z;
          if (td > 6) {
            bp.x += (dx / td) * 3.2 * dt * (slow > 0 ? 0.35 : 1);
            bp.z += (dz / td) * 3.2 * dt * (slow > 0 ? 0.35 : 1);
            resolve(bp, 0.6);
          }
          b.m.rotation.y = Math.atan2(-dx, -dz);
          animAv(b.m, dt);
          b.cd -= dt;
          if (b.cd <= 0 && td < 22) {
            const A = new THREE.Vector3(bp.x, 1.2, bp.z);
            const B = new THREE.Vector3(tg.x, 1.2, tg.z);
            if (hasLOS(A, B)) {
              b.cd = 0.7 + Math.random() * 0.6;
              addTr(A, B, 0xff6655);
              if (Math.random() < 0.55) {
                if (tg.pl) {
                  if (shield <= 0) hp -= 9;
                  lastK = b;
                  hurtT = 0.25;
                  $('dm').style.opacity = '0.8';
                  sfx(100, 0.15, 'sawtooth', 0.1);
                } else if (tg.o) {
                  tg.o.hp -= 9;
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
        if (score >= 10) end('YOU WIN!', '10 kills');
        else if (bots.some(b => b.k >= 10)) end('YOU LOST', 'A bot reached 10 kills');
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
        if (mode === 'ffa') respawn();
        else
          end(
            'YOU DIED',
            (mode === 'waves' ? fmtTime(runTimeSec) + ' · ' + kills + ' kills · ' : '') + 'Score ' + score,
            false
          );
      }
    }

    recoil = Math.max(0, recoil - dt * 8);
    gun.position.z = -0.5 + recoil * 0.08;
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

    const spd = Math.hypot(vx, vz);
    const dynSpread =
      recoil * 9 +
      Math.min(8, spd * 0.65) +
      (cam.position.y > eh + 0.25 ? 4 : 0) +
      (WP().sp || 0) * 60;
    updateHudCrosshair(state === 'play' ? dynSpread : 0);

    $('hp').textContent = 'HP ' + Math.max(0, Math.ceil(hp || 0));
    $('hp').style.setProperty('--p', Math.max(0, Math.min(100, ((hp || 0) / mhp()) * 100)) + '%');
    $('am').textContent = mode === 'train' ? '∞' : reloadT > 0 ? 'RELOADING' : ammo + ' / ' + MAG;
    const skillTag = dev === 'g' ? ' · [RB] READY' : touch ? ' · READY' : ' · [' + keyLabel(kb.skill) + '] READY';
    $('ab').textContent =
      chars[ch].n +
      ' · ' +
      chars[ch].a +
      (shield > 0 || rapid > 0 || slow > 0
        ? ' · ACTIVE'
        : abCd > 0
          ? ' · ' + Math.ceil(abCd) + 's'
          : skillTag);
    $('sc').textContent =
      (mode === 'train'
        ? 'Training · Acc ' + (shots ? Math.round((hits / shots) * 100) : 0) + '%'
        : mode === 'story'
          ? (chap === 1 ? 'Tutorial' : 'Chapter ' + (chap - 1)) + ' · Enemies ' + enemies.length
          : mode === 'ffa'
            ? 'Free for all · Top bot ' + (bots.length ? Math.max(...bots.map(b => b.k)) : 0)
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
      me.visible = view === 3;
    }
    gun.visible = view === 1;
    fxUpdate(dt, sprintForward);

    // 3rd-person camera with wall/obstacle pullback raycast so camera never clips inside solids
    const sv = cam.position.clone();
    const cl = (v: number) => Math.max(-38.5, Math.min(38.5, v));
    if (view === 3) {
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
        const cHit = camRc.intersectObjects(solids, false)[0];
        if (cHit && cHit.distance < maxD) {
          const safeD = Math.max(0.35, cHit.distance - 0.25);
          desired.copy(sv).add(camDir.normalize().multiplyScalar(safeD));
        }
      }
      cam.position.copy(desired);
    }

    ren.render(scene, cam);
    cam.position.copy(sv);
  }

  rafId = requestAnimationFrame(loop);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    clearInterval(tipTimer);
    if (dtm) clearInterval(dtm);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
    removeEventListener('resize', onResize);
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('mousedown', onMouseDown);
    removeEventListener('mouseup', onMouseUp);
    removeEventListener('mousemove', onMouseMove);
    removeEventListener('contextmenu', onContextMenu);
    removeEventListener('blur', onWindowBlur);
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
    if (document.pointerLockElement) document.exitPointerLock();
    clearAllEntities();
    solids.forEach(o => disposeObj(o));
    disposeObj(me);
    disposeObj(fl);
    disposeObj(bub);
    disposeObj(gun);
    ren.dispose();
    if (ren.domElement.parentNode) ren.domElement.parentNode.removeChild(ren.domElement);
  };
}
