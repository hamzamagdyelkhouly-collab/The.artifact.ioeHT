import {ART} from './art';

export type HeroRole = 'starter' | 'duelist' | 'tank' | 'support';

export interface HeroSkinDef {
  id: string;
  n: string;
  c: number;
  ac: number;
  gl?: number;
  hair?: number;
  pn?: number;
  sk?: number;
  sl?: number;
  costCoins: number;
  tier: 'base' | 'epic' | 'golden';
}

export interface HeroChromaDef {
  id: string;
  label: string;
  hex: string;
  ac: number;
  gl: number;
  costCoins: number;
}

export interface HeroKitDef {
  weaponName: string;
  weaponType: 'blades' | 'staff' | 'cannon' | 'rivet' | 'tonfas' | 'hammer' | 'orb' | 'gauntlet' | 'bow' | 'prism' | 'halberd';
  weaponDesc: string;
  weaponDmg: number;
  weaponRate: number;
  weaponRange: number;
  passiveName: string;
  passiveDesc: string;
  skill1Name: string;
  skill1Desc: string;
  skill1Cd: number;
  skill2Name: string;
  skill2Desc: string;
  skill2Cd: number;
  ultName: string;
  ultDesc: string;
  ultMasteredName: string;
  ultMasteredDesc: string;
  ultCd: number;
}

export interface HeroFullDef {
  id: string;
  n: string;
  g: 'M' | 'F';
  x: string;
  v?: number;
  title: string;
  role: HeroRole;
  roleLabel: string;
  isStarter: boolean;
  creditCost: number;
  ac: number;
  sk?: number;
  sl?: number;
  pn?: number;
  c: number;
  hair: number;
  hp: number;
  spd: number;
  jmp: number;
  lore: string;
  kit: HeroKitDef;
  skins: HeroSkinDef[];
  affinityLines: [string, string, string];
  trials: [string, string, string];
  rivalry: {rival: string; title: string; goal: string};
}

export interface WipHeroDef {
  id: string;
  n: string;
  title: string;
  ac: string;
}

export const CHROMA_PALETTES: HeroChromaDef[] = [
  {id: 'cyan', label: 'Aether Pulse', hex: '#3be8ff', ac: 0x3be8ff, gl: 0x3be8ff, costCoins: 120},
  {id: 'crimson', label: 'Crimson Core', hex: '#ff3b5c', ac: 0xff3b5c, gl: 0xff3b5c, costCoins: 150},
  {id: 'auric', label: 'Solar Gold', hex: '#ffd24a', ac: 0xffd24a, gl: 0xffd24a, costCoins: 200},
];

function makeSvgPortrait(
  bg1: string,
  bg2: string,
  accent: string,
  hairCol: string,
  skinCol: string,
  silhouette: 'atlas' | 'zephyr' | 'lyra' | 'freya' | 'wip',
  symbol: string
): string {
  const visor =
    silhouette === 'atlas'
      ? `<polygon points="36,42 84,42 78,58 42,58" fill="${accent}" opacity="0.9"/><rect x="46" y="47" width="28" height="4" fill="#fff"/>`
      : silhouette === 'zephyr'
        ? `<polygon points="38,44 60,52 82,44 76,56 44,56" fill="${accent}"/><circle cx="50" cy="49" r="3" fill="#fff"/><circle cx="70" cy="49" r="3" fill="#fff"/>`
        : silhouette === 'lyra'
          ? `<polygon points="60,28 74,48 60,64 46,48" fill="${accent}" opacity="0.75"/><circle cx="51" cy="50" r="3.5" fill="#fff"/><circle cx="69" cy="50" r="3.5" fill="#fff"/>`
          : silhouette === 'freya'
            ? `<polygon points="34,26 46,42 36,46" fill="#e6f7ff"/><polygon points="86,26 74,42 84,46" fill="#e6f7ff"/><circle cx="50" cy="49" r="3.5" fill="${accent}"/><circle cx="70" cy="49" r="3.5" fill="${accent}"/>`
            : `<rect x="40" y="45" width="40" height="8" rx="4" fill="${accent}" opacity="0.45"/><text x="60" y="54" font-size="14" font-family="monospace" font-weight="bold" fill="#fff" text-anchor="middle">?</text>`;

  const shoulders =
    silhouette === 'wip'
      ? `<path d="M24,116 C28,84 42,76 60,76 C78,76 92,84 96,116 Z" fill="#0d1018" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>`
      : `<path d="M18,118 C22,82 38,72 60,72 C82,72 98,82 102,118 Z" fill="${bg2}" stroke="${accent}" stroke-width="2.5"/><path d="M40,76 L60,96 L80,76" fill="none" stroke="${accent}" stroke-width="3"/>`;

  const head =
    silhouette === 'wip'
      ? `<circle cx="60" cy="48" r="22" fill="#0a0c14" stroke="${accent}" stroke-width="2"/>`
      : `<circle cx="60" cy="48" r="22" fill="${skinCol}" stroke="#0b0d12" stroke-width="2"/><path d="M36,46 C36,22 84,22 84,46 C78,34 42,34 36,46 Z" fill="${hairCol}"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="#0a0d16"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#g)"/>
    <circle cx="60" cy="52" r="46" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.45"/>
    ${shoulders}
    ${head}
    ${visor}
    <text x="104" y="18" font-size="12" font-family="monospace" fill="${accent}" text-anchor="end">${symbol}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const PROCEDURAL_PORTRAITS: Record<string, string> = {
  Atlas: makeSvgPortrait('#3b2814', '#2c221a', '#ff9d2e', '#d6d2cc', '#9c7860', 'atlas', '⛰'),
  Zephyr: makeSvgPortrait('#0f3830', '#163d35', '#4dffb8', '#e8fff7', '#f0cfb8', 'zephyr', '➤'),
  Lyra: makeSvgPortrait('#2a1548', '#251a40', '#d87aff', '#f4dcff', '#ecc8bc', 'lyra', '❖'),
  Freya: makeSvgPortrait('#102e4a', '#163552', '#70e0ff', '#eef9ff', '#f5d9cb', 'freya', '❄'),
};

export function getHeroPortrait(name: string): string {
  return ART[name] || PROCEDURAL_PORTRAITS[name] || '';
}

function make7Skins(
  heroId: string,
  base: {n: string; c: number; ac: number; hair?: number; pn?: number; sk?: number; sl?: number},
  variants: Array<{n: string; c: number; ac: number; gl?: number; hair?: number; pn?: number; cost: number}>
): HeroSkinDef[] {
  const list: HeroSkinDef[] = [
    {
      id: `${heroId}_0`,
      n: base.n,
      c: base.c,
      ac: base.ac,
      hair: base.hair,
      pn: base.pn,
      sk: base.sk,
      sl: base.sl,
      costCoins: 0,
      tier: 'base',
    },
  ];
  variants.forEach((v, idx) => {
    list.push({
      id: `${heroId}_${idx + 1}`,
      n: v.n,
      c: v.c,
      ac: v.ac,
      gl: v.gl ?? v.ac,
      hair: v.hair,
      pn: v.pn,
      costCoins: v.cost,
      tier: idx >= 4 ? 'golden' : idx >= 2 ? 'epic' : 'base',
    });
  });
  return list;
}

export const HEROES: HeroFullDef[] = [
  {
    id: 'vex',
    n: 'Vex',
    g: 'F',
    x: 'vex',
    title: 'Shadow Assassin',
    role: 'duelist',
    roleLabel: 'Starter · Shadow Assassin',
    isStarter: true,
    creditCost: 3200,
    ac: 0xd8a83c,
    sk: 0x9c684a,
    pn: 0x9c684a,
    c: 0xf4f1ea,
    hair: 0xf2f0ee,
    hp: 105,
    spd: 1.12,
    jmp: 1.15,
    lore: 'Gilded duelist of the Sunken Court. Her heart-sigil bends light into shockwaves and shadow-blades.',
    kit: {
      weaponName: 'Nightfall Twin-Blades',
      weaponType: 'blades',
      weaponDesc: 'Rapid dual-slash energy blades with close-range cleave.',
      weaponDmg: 2.2,
      weaponRate: 0.24,
      weaponRange: 6.5,
      passiveName: 'Phantom Step',
      passiveDesc: '+15% speed after kills & silent footsteps.',
      skill1Name: 'Shadow Dash',
      skill1Desc: 'Lunge forward 8m dealing slash damage to targets passed.',
      skill1Cd: 3,
      skill2Name: 'Umbral Kunai',
      skill2Desc: 'Throw 3 piercing shadow kunai that mark enemies.',
      skill2Cd: 3,
      ultName: 'Eclipse Veil',
      ultDesc: 'Shockwave burst + brief stealth cloak (3.5s) & +35% speed.',
      ultMasteredName: 'Abyssal Eclipse',
      ultMasteredDesc: 'Massive shadow nova + 5s stealth + guaranteed crit strikes.',
      ultCd: 20,
    },
    skins: make7Skins(
      'vex',
      {n: 'Gilded Court', c: 0xf4f1ea, ac: 0xd8a83c, hair: 0xf2f0ee, pn: 0x9c684a},
      [
        {n: 'Obsidian Queen', c: 0x1c1a24, ac: 0xb07cff, hair: 0xd4a53a, cost: 160},
        {n: 'Crimson Dawn', c: 0x8a1b2b, ac: 0xff5a6a, hair: 0xffe9c2, cost: 220},
        {n: 'Neon Ronin', c: 0x12192c, ac: 0x3be8ff, hair: 0xe6f8ff, cost: 300},
        {n: 'Velvet Viper', c: 0x143326, ac: 0x4dff88, hair: 0xd9ffe8, cost: 360},
        {n: 'Royal Sovereign', c: 0x422a08, ac: 0xffd24a, hair: 0xfff6d0, cost: 480},
        {n: 'Auric Eclipse', c: 0x201809, ac: 0xffe26a, hair: 0xffffff, cost: 600},
      ]
    ),
    affinityLines: [
      'A blade is honest. It never pretends to be anything except sharp.',
      'Between the Sunken Court and the Arena, only the swift keep their crown.',
      'Stay beside me when the Eclipse falls—not a shadow will touch you.',
    ],
    trials: ['Score 15 eliminations with Shadow Dash', 'Land 25 Umbral Kunai hits', 'Win 3 matches as Vex'],
    rivalry: {rival: 'The Void', title: 'Light vs Shadow', goal: 'Defeat The Void 5 times'},
  },
  {
    id: 'nova',
    n: 'Nova',
    g: 'F',
    x: 'nova',
    title: 'Solar Blaster',
    role: 'duelist',
    roleLabel: 'Starter · Solar Blaster',
    isStarter: true,
    creditCost: 3200,
    ac: 0x22e6d8,
    sk: 0xc7b4a6,
    sl: 0xc7b4a6,
    pn: 0x171920,
    c: 0x16181f,
    hair: 0xf3f3f7,
    hp: 100,
    spd: 1.08,
    jmp: 1.05,
    lore: 'Android runner built for sport. Chrome joints, faster trigger, and a solar plasma reactor core.',
    kit: {
      weaponName: 'Helios Plasma Cannon',
      weaponType: 'cannon',
      weaponDesc: 'High-impact plasma bolts with slight splash radius.',
      weaponDmg: 2.1,
      weaponRate: 0.28,
      weaponRange: 48,
      passiveName: 'Thermal Overdrive',
      passiveDesc: 'Consecutive hits build +25% fire rate heat bonus.',
      skill1Name: 'Solar Flare',
      skill1Desc: 'Blast a blinding solar orb that deals AoE burn.',
      skill1Cd: 3,
      skill2Name: 'Ignition Surge',
      skill2Desc: 'Gain double fire rate & +25% move speed for 3s.',
      skill2Cd: 3,
      ultName: 'Supernova Beam',
      ultDesc: 'Channel a piercing solar beam obliterating everything in line.',
      ultMasteredName: 'Hypernova Cataclysm',
      ultMasteredDesc: 'Wider hyper-beam + detonates targets in fiery shockwaves.',
      ultCd: 20,
    },
    skins: make7Skins(
      'nova',
      {n: 'Cyber Runner', c: 0x16181f, ac: 0x22e6d8, hair: 0xf3f3f7, pn: 0x171920},
      [
        {n: 'Sunset Circuit', c: 0x2a1033, ac: 0xff6ad8, hair: 0xffd1f0, cost: 160},
        {n: 'Mint Protocol', c: 0x103324, ac: 0x6affc0, hair: 0xd0ffe8, cost: 220},
        {n: 'Solar Flare', c: 0x3b1808, ac: 0xff8c2b, hair: 0xffe4b8, cost: 300},
        {n: 'Arctic Chassis', c: 0xdbe6f2, ac: 0x3bb8ff, hair: 0xffffff, cost: 360},
        {n: 'Hyper Gold', c: 0x2c2208, ac: 0xffd24a, hair: 0xfff5cc, cost: 480},
        {n: 'Gilded Core', c: 0x14120a, ac: 0xffe066, hair: 0xffffff, cost: 600},
      ]
    ),
    affinityLines: [
      'Telemetry calibrated. Reactor at 98%. Ready to sprint.',
      'My synthetic frame was built for laps—turns out arenas are just faster tracks.',
      'Together our output doubles. Keep targeting locked, Partner.',
    ],
    trials: ['Fire 300 rounds in Ignition Surge', 'Hit 20 enemies with Solar Flare', 'Win 3 matches as Nova'],
    rivalry: {rival: 'Milo', title: 'Chrome vs Scrap', goal: 'Outscore Milo in 3 FFA matches'},
  },
  {
    id: 'kai',
    n: 'Kai',
    g: 'M',
    x: 'kai',
    title: 'Storm Striker',
    role: 'duelist',
    roleLabel: 'Starter · Storm Striker',
    isStarter: true,
    creditCost: 3200,
    ac: 0x3ba4e0,
    sk: 0x3ba4e0,
    sl: 0x3ba4e0,
    pn: 0x1b1c22,
    c: 0xefefef,
    hair: 0x16161b,
    hp: 100,
    spd: 1.22,
    jmp: 1.15,
    lore: 'Imp courier of the back alleys. He never stops running and crackles with street-storm momentum.',
    kit: {
      weaponName: 'Thunderbolt Tonfas',
      weaponType: 'tonfas',
      weaponDesc: 'Arc-charged strike tonfas firing rapid lightning arcs.',
      weaponDmg: 1.6,
      weaponRate: 0.19,
      weaponRange: 18,
      passiveName: 'Static Momentum',
      passiveDesc: '+22% base move speed; sprinting charges bonus damage.',
      skill1Name: 'Thunder Leap',
      skill1Desc: 'Dash 7m forward with an electric trail shock.',
      skill1Cd: 3,
      skill2Name: 'Volt Gauntlets',
      skill2Desc: 'Electrify attacks with +45% chain lightning burst for 3s.',
      skill2Cd: 3,
      ultName: 'Tempest Judgment',
      ultDesc: 'Call a storm dome striking nearby enemies with bolts.',
      ultMasteredName: 'Stormlord Ascension',
      ultMasteredDesc: 'Overcharged lightning tempest + reset Dash on every kill.',
      ultCd: 20,
    },
    skins: make7Skins(
      'kai',
      {n: 'Alley Imp', c: 0xefefef, ac: 0x3ba4e0, hair: 0x16161b, pn: 0x1b1c22},
      [
        {n: 'Street Punk', c: 0x2a1f3d, ac: 0xff4aa0, hair: 0xff4a8a, cost: 160},
        {n: 'Toxic Spark', c: 0x1f3a1a, ac: 0xb8ff3a, hair: 0xb8ff3a, cost: 220},
        {n: 'Cobalt Flash', c: 0x0f2244, ac: 0x4de2ff, hair: 0xd8f8ff, cost: 300},
        {n: 'Crimson Bolt', c: 0x3d1118, ac: 0xff5a4d, hair: 0xffd0c8, cost: 360},
        {n: 'Golden Courier', c: 0x382808, ac: 0xffd24a, hair: 0xfff0b0, cost: 480},
        {n: 'Storm Sovereign', c: 0x18150c, ac: 0xffe066, hair: 0xffffff, cost: 600},
      ]
    ),
    affinityLines: [
      'If you blink, you miss the shortcut—and me.',
      'Nobody catches an alley imp once the rain starts charging up.',
      'First round of street noodles is on me after we sweep this lobby!',
    ],
    trials: ['Travel 800m while sprinting', 'Trigger 15 Volt Gauntlets hits', 'Eliminate 20 targets mid-air or dashing'],
    rivalry: {rival: 'Zephyr', title: 'Velocity Crown', goal: 'Win 3 matches against Zephyr'},
  },
  {
    id: 'rex',
    n: 'Rex',
    g: 'M',
    x: 'rex',
    title: 'Juggernaut',
    role: 'tank',
    roleLabel: 'Starter · Juggernaut',
    isStarter: true,
    creditCost: 3200,
    ac: 0xff2a95,
    sk: 0x6f7580,
    pn: 0x15151a,
    c: 0x15151a,
    hair: 0x6f7580,
    hp: 150,
    spd: 0.96,
    jmp: 0.95,
    lore: 'Ex-shinobi turned iron guardian. His cyber-wolf helm burns hot pink as he holds the front line.',
    kit: {
      weaponName: 'Seismic Breaker Hammer',
      weaponType: 'hammer',
      weaponDesc: 'Heavy kinetic hammer shock-slugs with knockback.',
      weaponDmg: 3.1,
      weaponRate: 0.48,
      weaponRange: 14,
      passiveName: 'Ironclad Resolve',
      passiveDesc: '+50 Max HP and 20% incoming damage reduction.',
      skill1Name: 'Seismic Slam',
      skill1Desc: 'Ground slam damaging & knocking back all enemies in 8m.',
      skill1Cd: 3,
      skill2Name: 'Titan Bulwark',
      skill2Desc: 'Raise an invulnerable energy barrier blocking hits for 3s.',
      skill2Cd: 3,
      ultName: 'Colossal Rampage',
      ultDesc: 'Enter unstoppable armored rage: +50 HP & shockwaves on hit.',
      ultMasteredName: 'Earthshaker Titan',
      ultMasteredDesc: 'Full HP restore + massive quake waves shattering shields.',
      ultCd: 20,
    },
    skins: make7Skins(
      'rex',
      {n: 'Neon Shinobi', c: 0x15151a, ac: 0xff2a95, hair: 0x6f7580, pn: 0x15151a},
      [
        {n: 'Crimson Guard', c: 0x2a0f12, ac: 0xff3b3b, hair: 0x8a2a2a, cost: 160},
        {n: 'Azure Ronin', c: 0x0f1c2a, ac: 0x3bb8ff, hair: 0x5a7a9a, cost: 220},
        {n: 'Obsidian Fang', c: 0x1b1926, ac: 0xb06aff, hair: 0x8d88a8, cost: 300},
        {n: 'Jade Oni', c: 0x112b1f, ac: 0x3dff9a, hair: 0x6ba88a, cost: 360},
        {n: 'Gilded Shogun', c: 0x2e2108, ac: 0xffd24a, hair: 0xd4b254, cost: 480},
        {n: 'Imperial Gold', c: 0x1c1507, ac: 0xffe680, hair: 0xffd24a, cost: 600},
      ]
    ),
    affinityLines: [
      'Hold the choke point. Let them break against our iron.',
      'I forged this armor after failing to guard the old gate. Never again.',
      'Stand behind my bulwark, comrade. Today nobody falls on my watch.',
    ],
    trials: ['Block damage with Titan Bulwark 20 times', 'Hit 25 enemies with Seismic Slam', 'Survive Wave 5 Boss as Rex'],
    rivalry: {rival: 'Atlas', title: 'Unstoppable Force', goal: 'Outlast Atlas in 3 matches'},
  },
  {
    id: 'luna',
    n: 'Luna',
    g: 'F',
    x: 'luna',
    title: 'Astral Support',
    role: 'support',
    roleLabel: 'Astral Support',
    isStarter: false,
    creditCost: 3200,
    ac: 0x32c5e8,
    sk: 0xf2d1bc,
    sl: 0xf2d1bc,
    pn: 0x15151a,
    c: 0x15151a,
    hair: 0x2c201b,
    hp: 105,
    spd: 1.05,
    jmp: 1.38,
    lore: 'Time-thief from the Hollow Gate. Her astral pendant slows enemies and mends allies under moonlight.',
    kit: {
      weaponName: 'Astral Crescent Staff',
      weaponType: 'staff',
      weaponDesc: 'Fires homing-arc lunar bolts that chill foes.',
      weaponDmg: 1.85,
      weaponRate: 0.25,
      weaponRange: 42,
      passiveName: 'Moonlight Resonance',
      passiveDesc: '+38% jump height & passive 2 HP/s moonlight regen.',
      skill1Name: 'Starlight Mend',
      skill1Desc: 'Restore +35 HP immediately and cleanse burn/slow.',
      skill1Cd: 3,
      skill2Name: 'Lunar Bind',
      skill2Desc: 'Chrono-pulse slowing enemies by 65% for 3s.',
      skill2Cd: 3,
      ultName: 'Celestial Sanctuary',
      ultDesc: 'Create a moonlit field healing rapidly and slowing nearby foes.',
      ultMasteredName: 'Astral Super-Sanctuary',
      ultMasteredDesc: 'Full healing burst + total 80% enemy stasis inside the ring.',
      ultCd: 20,
    },
    skins: make7Skins(
      'luna',
      {n: 'Shadow Kasa', c: 0x15151a, ac: 0x32c5e8, hair: 0x2c201b, pn: 0x15151a},
      [
        {n: 'Frostbite Moon', c: 0x16324a, ac: 0x8fe0ff, hair: 0xd8f0ff, cost: 160},
        {n: 'Ember Eclipse', c: 0x3a1410, ac: 0xff8a3d, hair: 0x2a0f0a, cost: 220},
        {n: 'Twilight Witch', c: 0x26123b, ac: 0xc27aff, hair: 0xebd4ff, cost: 300},
        {n: 'Jade Blossom', c: 0x133029, ac: 0x5effc4, hair: 0x1d2b24, cost: 360},
        {n: 'Starlight Gold', c: 0x29200a, ac: 0xffd24a, hair: 0xfff2c2, cost: 480},
        {n: 'Celestial Crown', c: 0x14120b, ac: 0xffe57f, hair: 0xffffff, cost: 600},
      ]
    ),
    affinityLines: [
      'Time bends softly for those who listen to the pendant.',
      'I stole one second from the Hollow Gate. It was enough to escape.',
      'If the clock ever runs dry, I will borrow another dawn for us.',
    ],
    trials: ['Heal 500 HP with Starlight Mend', 'Slow 25 enemies with Lunar Bind', 'Capture 10 Crystal Artifacts as Luna'],
    rivalry: {rival: 'Lyra', title: 'Astral Prism', goal: 'Capture more crystals than Lyra'},
  },
  {
    id: 'milo',
    n: 'Milo',
    g: 'M',
    x: 'milo',
    title: 'Gadgeteer',
    role: 'support',
    roleLabel: 'Gadgeteer',
    isStarter: false,
    creditCost: 3200,
    ac: 0x78c8ff,
    sk: 0xedf1fa,
    sl: 0x78c8ff,
    pn: 0x78c8ff,
    c: 0x28263d,
    hair: 0xe5eaf4,
    hp: 110,
    spd: 1.04,
    jmp: 1.05,
    lore: 'Wolf-spirit engineer bonded to a street medic rig. Deploys static arc turrets and gravity mines (never pets).',
    kit: {
      weaponName: 'Scrap-Tech Rivet SMG',
      weaponType: 'rivet',
      weaponDesc: 'High-RPM magnetized rivet carbine with steady spread.',
      weaponDmg: 1.25,
      weaponRate: 0.1,
      weaponRange: 34,
      passiveName: 'Scrap Scavenger',
      passiveDesc: 'Kills restore +15 HP and auto-refill 30% ammo.',
      skill1Name: 'Arc Turret',
      skill1Desc: 'Deploy a stationary ground zapper turret firing at foes.',
      skill1Cd: 3,
      skill2Name: 'Gravity Mine',
      skill2Desc: 'Drop a kinetic trap mine that blasts & slows nearby enemies.',
      skill2Cd: 3,
      ultName: 'Mecha Overclock',
      ultDesc: 'Supercharge health (+45 HP), speed, and weapon fire rate.',
      ultMasteredName: 'Omega Overclock',
      ultMasteredDesc: 'Overcharge turret + instant heal + double rivet barrage.',
      ultCd: 20,
    },
    skins: make7Skins(
      'milo',
      {n: 'Wolf Spirit', c: 0x28263d, ac: 0x78c8ff, hair: 0xe5eaf4, pn: 0x78c8ff},
      [
        {n: 'Ember Spirit', c: 0x3a1f1a, ac: 0xff9a4a, hair: 0xffe4d0, cost: 160},
        {n: 'Verdant Tech', c: 0x1f3a2a, ac: 0x7affb0, hair: 0xd8ffea, cost: 220},
        {n: 'Cobalt Forge', c: 0x162442, ac: 0x52c7ff, hair: 0xeaf6ff, cost: 300},
        {n: 'Phantom Wolf', c: 0x241736, ac: 0xb678ff, hair: 0xf2e6ff, cost: 360},
        {n: 'Brass Tinker', c: 0x36280d, ac: 0xffd24a, hair: 0xfff5d6, cost: 480},
        {n: 'Omega Gold', c: 0x1d180a, ac: 0xffe26a, hair: 0xffffff, cost: 600},
      ]
    ),
    affinityLines: [
      'Wrench tight, rivets loaded. No floating gimmicks—just solid hardware.',
      'The wolf mask chose me in the wreckage; blue flame keeps the forge running.',
      'Whenever you need repairs or cover fire, my turrets have your flank.',
    ],
    trials: ['Deploy 20 Arc Turrets', 'Trigger 15 Gravity Mines', 'Scavenge 25 eliminations'],
    rivalry: {rival: 'Nova', title: 'Hardware Showdown', goal: 'Defeat Nova 5 times'},
  },
  {
    id: 'atlas',
    n: 'Atlas',
    g: 'M',
    x: 'atlas',
    title: 'Gravity Warden',
    role: 'tank',
    roleLabel: 'Gravity Warden',
    isStarter: false,
    creditCost: 4600,
    ac: 0xff9d2e,
    sk: 0x9c7860,
    pn: 0x262320,
    c: 0x3a3228,
    hair: 0xd6d2cc,
    hp: 160,
    spd: 0.92,
    jmp: 0.9,
    lore: 'Monolith vanguard who harnesses tectonic gravity fields to pull foes off-balance and anchor capture zones.',
    kit: {
      weaponName: 'Monolith Gauntlet',
      weaponType: 'gauntlet',
      weaponDesc: 'Fires dense kinetic pulse orbs with heavy stagger.',
      weaponDmg: 2.9,
      weaponRate: 0.42,
      weaponRange: 28,
      passiveName: 'Gravitational Anchor',
      passiveDesc: '-50% knockback received & slows nearby foes by 20%.',
      skill1Name: 'Orbital Slam',
      skill1Desc: 'Pull nearby enemies inward and slam the ground for AoE dmg.',
      skill1Cd: 3,
      skill2Name: 'Aegis Horizon',
      skill2Desc: 'Project a rotating stone-and-energy shield barrier for 3s.',
      skill2Cd: 3,
      ultName: 'Worldbreaker Singularity',
      ultDesc: 'Suspend & drag enemies into a gravity well before crashing down.',
      ultMasteredName: 'Cataclysmic Orbit',
      ultMasteredDesc: 'Wider gravity well + shatters enemy shields on impact.',
      ultCd: 20,
    },
    skins: make7Skins(
      'atlas',
      {n: 'Monolith Prime', c: 0x3a3228, ac: 0xff9d2e, hair: 0xd6d2cc, pn: 0x262320},
      [
        {n: 'Basalt Core', c: 0x1d222b, ac: 0x4de2ff, hair: 0xc2d6e8, cost: 180},
        {n: 'Magma Titan', c: 0x3b1710, ac: 0xff5a2e, hair: 0xffb89a, cost: 240},
        {n: 'Obsidian Pillar', c: 0x1a1529, ac: 0xa66eff, hair: 0xd8c8f5, cost: 320},
        {n: 'Emerald Monolith', c: 0x163022, ac: 0x4dff98, hair: 0xc8f5dc, cost: 380},
        {n: 'Solar Atlas', c: 0x3b2c0c, ac: 0xffd24a, hair: 0xfff2c2, cost: 500},
        {n: 'Aurelian Colossus', c: 0x201809, ac: 0xffe478, hair: 0xffffff, cost: 640},
      ]
    ),
    affinityLines: [
      'Stone remembers every step. Gravity decides who stays standing.',
      'I held the obsidian ridge for six winters alone until the shard called.',
      'Plant your feet beside me—no storm or void will move us.',
    ],
    trials: ['Pull 20 foes with Orbital Slam', 'Absorb hits with Aegis Horizon', 'Hold a Crystal point for 60s total'],
    rivalry: {rival: 'Rex', title: 'Clash of Titans', goal: 'Outscore Rex in Domination'},
  },
  {
    id: 'zephyr',
    n: 'Zephyr',
    g: 'M',
    x: 'zephyr',
    title: 'Wind Blade / Recon',
    role: 'duelist',
    roleLabel: 'Wind Blade · Recon',
    isStarter: false,
    creditCost: 4600,
    ac: 0x4dffb8,
    sk: 0xf0cfb8,
    pn: 0x182624,
    c: 0x173b34,
    hair: 0xe8fff7,
    hp: 95,
    spd: 1.2,
    jmp: 1.25,
    lore: 'High-altitude recon marksman wielding a gale recurve bow whose wind arrows pierce entire corridors.',
    kit: {
      weaponName: 'Gale Recurve Bow',
      weaponType: 'bow',
      weaponDesc: 'High-velocity piercing wind arrows with crisp trajectory.',
      weaponDmg: 3.4,
      weaponRate: 0.44,
      weaponRange: 64,
      passiveName: 'Tailwind Stride',
      passiveDesc: 'Double-jump enabled & +20% mid-air strafe speed.',
      skill1Name: 'Cyclone Dash',
      skill1Desc: 'Dash ahead leaving a speed-boosting wind tunnel.',
      skill1Cd: 3,
      skill2Name: 'Tempest Volley',
      skill2Desc: 'Fire 5 piercing wind arrows in a forward fan arc.',
      skill2Cd: 3,
      ultName: 'Hurricane Sovereign',
      ultDesc: 'Summon a roaming tornado vortex damaging & pulling foes.',
      ultMasteredName: 'Eye of the Storm',
      ultMasteredDesc: 'Dual hurricane vortices + rapid draw speed for 5s.',
      ultCd: 20,
    },
    skins: make7Skins(
      'zephyr',
      {n: 'Gale Scout', c: 0x173b34, ac: 0x4dffb8, hair: 0xe8fff7, pn: 0x182624},
      [
        {n: 'Skyline Falcon', c: 0x162b44, ac: 0x5cd6ff, hair: 0xf0faff, cost: 180},
        {n: 'Autumn Tempest', c: 0x422114, ac: 0xff8c42, hair: 0xffe4cc, cost: 240},
        {n: 'Night Zephyr', c: 0x1c172e, ac: 0xb67aff, hair: 0xebddff, cost: 320},
        {n: 'Sakura Breeze', c: 0x3b1d2e, ac: 0xff7eb6, hair: 0xffe6f2, cost: 380},
        {n: 'Golden Hawk', c: 0x362a0b, ac: 0xffd24a, hair: 0xfff5d4, cost: 500},
        {n: 'Storm Sovereign', c: 0x181408, ac: 0xffe575, hair: 0xffffff, cost: 640},
      ]
    ),
    affinityLines: [
      'Up here, every Mazean corridor looks wide open.',
      'Count the crosswind before you loose the string—half a heartbeat early.',
      'Race you to the center altar? Winner buys upgrades!',
    ],
    trials: ['Land 20 mid-air eliminations', 'Hit 30 foes with Tempest Volley', 'Pull 15 foes into Hurricane Sovereign'],
    rivalry: {rival: 'Kai', title: 'Fastest Alive', goal: 'Win 3 FFA matches vs Kai'},
  },
  {
    id: 'lyra',
    n: 'Lyra',
    g: 'F',
    x: 'lyra',
    title: 'Crystal Weaver / Sentinel',
    role: 'support',
    roleLabel: 'Crystal Weaver · Sentinel',
    isStarter: false,
    creditCost: 4600,
    ac: 0xd87aff,
    sk: 0xecc8bc,
    pn: 0x201836,
    c: 0x2a1d47,
    hair: 0xf4dcff,
    hp: 115,
    spd: 1.0,
    jmp: 1.08,
    lore: 'Arcane sentinel who sculpts refractive crystal cover and ricochets prism beams off Mazean walls.',
    kit: {
      weaponName: 'Prism Shard Rifle',
      weaponType: 'prism',
      weaponDesc: 'Fires refractive crystal beams that bounce off walls.',
      weaponDmg: 2.3,
      weaponRate: 0.3,
      weaponRange: 52,
      passiveName: 'Crystalline Armor',
      passiveDesc: 'Regenerates crystal plating every 6s absorbing 1 heavy hit.',
      skill1Name: 'Crystal Spire',
      skill1Desc: 'Raise a solid crystal pillar in front of you for cover.',
      skill1Cd: 3,
      skill2Name: 'Shatter Nova',
      skill2Desc: 'Detonate nearby crystal shrapnel around you for AoE damage.',
      skill2Cd: 3,
      ultName: 'Prismatic Labyrinth',
      ultDesc: 'Deploy a reflective crystal ring amplifying beam damage by 50%.',
      ultMasteredName: 'Diamond Prison',
      ultMasteredDesc: 'Crystal ring stuns enemies on entry while beams refract inside.',
      ultCd: 20,
    },
    skins: make7Skins(
      'lyra',
      {n: 'Prism Sentinel', c: 0x2a1d47, ac: 0xd87aff, hair: 0xf4dcff, pn: 0x201836},
      [
        {n: 'Rose Quartz', c: 0x421932, ac: 0xff70b8, hair: 0xffe6f4, cost: 180},
        {n: 'Sapphire Facet', c: 0x15274a, ac: 0x4dc8ff, hair: 0xe3f6ff, cost: 240},
        {n: 'Emerald Spire', c: 0x143828, ac: 0x52ffaa, hair: 0xdfffee, cost: 320},
        {n: 'Onyx Prism', c: 0x181822, ac: 0xb8b8ff, hair: 0xffffff, cost: 380},
        {n: 'Topaz Halo', c: 0x3b2b0a, ac: 0xffd24a, hair: 0xfff5d4, cost: 500},
        {n: 'Imperial Diamond', c: 0x201a0c, ac: 0xffe680, hair: 0xffffff, cost: 640},
      ]
    ),
    affinityLines: [
      'Every wall is an angle waiting to reflect your brilliance.',
      'Crystals grow cleanest under immense pressure—just like defenders.',
      'Step inside the Prismatic Labyrinth. Nothing breaks through our light.',
    ],
    trials: ['Score 15 ricochet prism hits', 'Deploy 20 Crystal Spires', 'Win 3 Artifact Hunting matches as Lyra'],
    rivalry: {rival: 'Luna', title: 'Refraction vs Time', goal: 'Defeat Luna 5 times'},
  },
  {
    id: 'freya',
    n: 'Freya',
    g: 'F',
    x: 'freya',
    title: 'Frost Valkyrie / Skirmisher',
    role: 'tank',
    roleLabel: 'Frost Valkyrie · Skirmisher',
    isStarter: false,
    creditCost: 4600,
    ac: 0x70e0ff,
    sk: 0xf5d9cb,
    pn: 0x162436,
    c: 0x1d3b59,
    hair: 0xeef9ff,
    hp: 130,
    spd: 1.07,
    jmp: 1.12,
    lore: 'Winged frost skirmisher bearing a glacial halberd that chills foes and freezes contested altars.',
    kit: {
      weaponName: 'Glacial Halberd',
      weaponType: 'halberd',
      weaponDesc: 'Sweeping cryo-polearm arcs & frost lance blasts.',
      weaponDmg: 2.5,
      weaponRate: 0.34,
      weaponRange: 22,
      passiveName: 'Permafrost Aura',
      passiveDesc: 'Hits chill enemies, cutting their movement & fire speed by 25%.',
      skill1Name: 'Valkyrie Dive',
      skill1Desc: 'Aerial lunge forward that freezes & damages landing zone.',
      skill1Cd: 3,
      skill2Name: 'Frostbite Lance',
      skill2Desc: 'Hurl a high-speed pinning ice spear dealing bonus chilled dmg.',
      skill2Cd: 3,
      ultName: 'Ragnarok Blizzard',
      ultDesc: 'Summon a swirling ice storm freezing foes & granting +40% lifesteal.',
      ultMasteredName: 'Absolute Zero',
      ultMasteredDesc: 'Massive blizzard shatters frozen targets in chain ice bursts.',
      ultCd: 20,
    },
    skins: make7Skins(
      'freya',
      {n: 'Frost Valkyrie', c: 0x1d3b59, ac: 0x70e0ff, hair: 0xeef9ff, pn: 0x162436},
      [
        {n: 'Crimson Glacial', c: 0x421723, ac: 0xff6b8b, hair: 0xffeaf0, cost: 180},
        {n: 'Aurora Wing', c: 0x14383a, ac: 0x52ffc9, hair: 0xe3fff7, cost: 240},
        {n: 'Midnight Frost', c: 0x15182e, ac: 0x8ea6ff, hair: 0xeaf0ff, cost: 320},
        {n: 'Valkyrie Ivory', c: 0xdbe9f4, ac: 0x3bb8ff, hair: 0xffffff, cost: 380},
        {n: 'Gilded Shieldmaiden', c: 0x362a0b, ac: 0xffd24a, hair: 0xfff5d4, cost: 500},
        {n: 'Sovereign Blizzard', c: 0x1c170b, ac: 0xffe680, hair: 0xffffff, cost: 640},
      ]
    ),
    affinityLines: [
      'Even the hottest plasma slows beneath true permafrost.',
      'Wings are not just for gliding—they carry the storm directly to the enemy.',
      'Fly beside me into the Ragnarok Blizzard. Winter answers to us.',
    ],
    trials: ['Chill 30 foes with Permafrost Aura', 'Land 20 Frostbite Lances', 'Eliminate 15 foes inside Ragnarok Blizzard'],
    rivalry: {rival: 'Nova', title: 'Fire vs Ice', goal: 'Defeat Nova 5 times'},
  },
  {
    id: 'void',
    n: 'The Void',
    g: 'M',
    x: 'void',
    v: 1,
    title: 'Dimensional Mage',
    role: 'tank',
    roleLabel: 'Dimensional Mage',
    isStarter: false,
    creditCost: 9200,
    ac: 0xd8dde6,
    sk: 0x111218,
    pn: 0x111218,
    c: 0x111218,
    hair: 0xd8dde6,
    hp: 140,
    spd: 1.0,
    jmp: 1.05,
    lore: 'The shadow the Artifact cast away. Hunger given crowned obsidian shape and spatial annihilation.',
    kit: {
      weaponName: 'Abyssal Rift Orb',
      weaponType: 'orb',
      weaponDesc: 'Launches piercing dimensional void bolts with splash drain.',
      weaponDmg: 3.0,
      weaponRate: 0.38,
      weaponRange: 50,
      passiveName: 'Abyssal Siphon',
      passiveDesc: '+40 Max HP & siphon +12 HP on every elimination.',
      skill1Name: 'Void Rift',
      skill1Desc: 'Tear open a frontal shadow arc slashing all enemies ahead.',
      skill1Cd: 3,
      skill2Name: 'Phase Shift',
      skill2Desc: 'Blink 9m forward through space with brief 1s invulnerability.',
      skill2Cd: 3,
      ultName: 'Cataclysm Collapse',
      ultDesc: 'Obliterate enemies in a 22m dimensional cleave.',
      ultMasteredName: 'Singularity Annihilation',
      ultMasteredDesc: '28m reality-shattering cleave + instant cooldown reset on multikills.',
      ultCd: 20,
    },
    skins: make7Skins(
      'void',
      {n: 'Obsidian Crown', c: 0x111218, ac: 0xd8dde6, hair: 0xd8dde6, pn: 0x111218},
      [
        {n: 'Eclipse Monarch', c: 0x2a1034, ac: 0xb06aff, hair: 0xebd6ff, cost: 240},
        {n: 'Ivory Wraith', c: 0x2a2a30, ac: 0xffffff, hair: 0xffffff, cost: 320},
        {n: 'Crimson Abyss', c: 0x300a14, ac: 0xff3b5c, hair: 0xffcbd6, cost: 400},
        {n: 'Azure Singularity', c: 0x0a1c30, ac: 0x3bb8ff, hair: 0xcbeeff, cost: 480},
        {n: 'Gilded Hollow', c: 0x261d08, ac: 0xffd24a, hair: 0xfff0ba, cost: 640},
        {n: 'Ascended Void', c: 0x120f06, ac: 0xffe680, hair: 0xffffff, cost: 800},
      ]
    ),
    affinityLines: [
      'Mortals fear emptiness. They forget emptiness holds every possibility.',
      'Once I sought to unmake the Artifact. Now I test those worthy to wield it.',
      'Stare into the abyss with me, and the entire arena kneels.',
    ],
    trials: ['Eliminate 25 enemies with Cataclysm Collapse', 'Phase Shift 30 times', 'Reach 100% Mastery on The Void'],
    rivalry: {rival: 'Vex', title: 'Crown of Shadows', goal: 'Defeat Vex 5 times'},
  },
];

export const WIP_HEROES: WipHeroDef[] = [
  {id: 'orion', n: 'Orion', title: 'Starforged Vanguard', ac: '#58b8ff'},
  {id: 'nyxara', n: 'Nyxara', title: 'Blight Weaver', ac: '#b86aff'},
  {id: 'kaelen', n: 'Kaelen', title: 'Chrono Duelist', ac: '#ffd24a'},
  {id: 'solis', n: 'Solis', title: 'Radiant Paladin', ac: '#ff9640'},
  {id: 'vesper', n: 'Vesper', title: 'Phantom Marksman', ac: '#ff5277'},
];

export const WIP_PORTRAITS: Record<string, string> = Object.fromEntries(
  WIP_HEROES.map(w => [w.id, makeSvgPortrait('#10131e', '#0a0d16', w.ac, '#222', '#222', 'wip', '🔒')])
);

export const ROSTER_MILESTONES = [
  {count: 5, id: 'm5', label: '5/11 Heroes Unlocked', credits: 750, coins: 300, gold: 25, reward: '+750 Credits · +300 Coins · +25 Gold'},
  {count: 8, id: 'm8', label: '8/11 Heroes Unlocked', credits: 1400, coins: 600, gold: 50, reward: '+1,400 Credits · +600 Coins · +50 Gold'},
  {count: 11, id: 'm11', label: '11/11 Original Eleven', credits: 2500, coins: 1200, gold: 120, banner: 'Original Eleven', reward: '+2,500 Credits · +1,200 Coins · +120 Gold · Animated Banner'},
];

export function getWeekendFreeRotation(now = new Date()): {active: boolean; heroIds: string[]; label: string} {
  const day = now.getUTCDay(); // 0=Sun, 6=Sat
  const active = day === 0 || day === 6;
  const nonStarters = HEROES.filter(h => !h.isStarter).map(h => h.id);
  const weekIdx = Math.floor(now.getTime() / (7 * 86400 * 1000));
  const idA = nonStarters[weekIdx % nonStarters.length];
  const idB = nonStarters[(weekIdx + 3) % nonStarters.length];
  const nameA = HEROES.find(h => h.id === idA)?.n || 'Luna';
  const nameB = HEROES.find(h => h.id === idB)?.n || 'Zephyr';
  return {
    active,
    heroIds: [idA, idB],
    label: active ? `WEEKEND FREE TRIAL ACTIVE: ${nameA} & ${nameB}` : `NEXT WEEKEND TRIAL: ${nameA} & ${nameB}`,
  };
}

export function getBiWeeklyGoldenRotation(now = new Date()): {periodKey: string; heroIds: [string, string]; daysLeft: number} {
  const twoWeeksMs = 14 * 86400 * 1000;
  const period = Math.floor(now.getTime() / twoWeeksMs);
  const msIntoPeriod = now.getTime() % twoWeeksMs;
  const daysLeft = Math.max(1, Math.ceil((twoWeeksMs - msIntoPeriod) / 86400000));
  const a = HEROES[(period * 2) % HEROES.length].id;
  const b = HEROES[(period * 2 + 5) % HEROES.length].id;
  return {periodKey: `bw_${period}`, heroIds: [a, b], daysLeft};
}
