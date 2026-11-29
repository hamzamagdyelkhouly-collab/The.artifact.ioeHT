export type BuildingKind = 'tower' | 'arch' | 'pavilion';

export interface BuildingDef {
  kind: BuildingKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY?: number;
  trim?: number;
}

export interface CrystalPointDef {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  x: number;
  z: number;
  zone: 'void' | 'center' | 'nova';
}

export interface BridgeDef {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
}

export interface MapDef {
  id: string;
  n: string;
  tag: string;
  bg: number;
  fl: number;
  wl: number;
  ob: number;
  trim: number;
  L: [number, number, number, number, number][];
  buildings?: BuildingDef[];
  crystals: CrystalPointDef[];
  bridges: BridgeDef[];
}

export const MAPS: MapDef[] = [
  {
    id: 'mazean_nexus',
    n: 'Mazean Nexus',
    tag: 'CYBER MAZE',
    bg: 0x090d16,
    fl: 0x111726,
    wl: 0x1c2842,
    ob: 0x243454,
    trim: 0x3be8ff,
    L: [
      // Outer quadrant maze dividers creating classic Mazean corridor lanes & flank cuts
      [-24, -18, 14, 3.6, 2],
      [24, 18, 14, 3.6, 2],
      [-24, 18, 2, 3.6, 14],
      [24, -18, 2, 3.6, 14],
      // Inner corridor L-walls surrounding center crystal chamber (leaving 4 wide gates)
      [-11, -11, 8, 3.6, 2],
      [11, -11, 8, 3.6, 2],
      [-11, 11, 8, 3.6, 2],
      [11, 11, 8, 3.6, 2],
      [-14, -4, 2, 3.6, 6],
      [14, 4, 2, 3.6, 6],
      // Long sniper sightlines & corner cover blocks
      [0, -26, 16, 3.2, 2],
      [0, 26, 16, 3.2, 2],
      [-28, 0, 2, 3.2, 16],
      [28, 0, 2, 3.2, 16],
      [-7, 0, 2, 2.2, 2],
      [7, 0, 2, 2.2, 2],
    ],
    buildings: [
      // Multi-story corner cyber towers with lit roofs
      {kind: 'tower', x: -33, z: -33, w: 6, d: 6, h: 13},
      {kind: 'tower', x: 33, z: 33, w: 6, d: 6, h: 13},
      {kind: 'tower', x: -33, z: 33, w: 5.5, d: 5.5, h: 10.5},
      {kind: 'tower', x: 33, z: -33, w: 5.5, d: 5.5, h: 10.5},
      // Walk-through cyber lane arches
      {kind: 'arch', x: 0, z: -18, w: 12, d: 3.2, h: 6.6, rotY: 0},
      {kind: 'arch', x: 0, z: 18, w: 12, d: 3.2, h: 6.6, rotY: 0},
      {kind: 'arch', x: -18, z: 0, w: 10, d: 3.0, h: 6.2, rotY: Math.PI / 2},
      {kind: 'arch', x: 18, z: 0, w: 10, d: 3.0, h: 6.2, rotY: Math.PI / 2},
      // Lit roof flank pavilions
      {kind: 'pavilion', x: -33, z: -8, w: 4.5, d: 4.5, h: 6.8},
      {kind: 'pavilion', x: 33, z: 8, w: 4.5, d: 4.5, h: 6.8},
    ],
    crystals: [
      {id: 'A', x: -24, z: -26, zone: 'void'},
      {id: 'B', x: 18, z: -22, zone: 'void'},
      {id: 'C', x: 0, z: 0, zone: 'center'},
      {id: 'D', x: -18, z: 22, zone: 'nova'},
      {id: 'E', x: 24, z: 26, zone: 'nova'},
    ],
    bridges: [
      {x: 0, z: -11, w: 6, d: 10, y: 0.14},
      {x: 0, z: 11, w: 6, d: 10, y: 0.14},
    ],
  },
  {
    id: 'mazean_labyrinth',
    n: 'Mazean Labyrinth',
    tag: 'TACTICAL GRID',
    bg: 0x0b0816,
    fl: 0x151126,
    wl: 0x2c1f4d,
    ob: 0x3b2a66,
    trim: 0xb47bff,
    L: [
      [-18, -22, 16, 3.8, 2],
      [18, -14, 16, 3.8, 2],
      [-18, 14, 16, 3.8, 2],
      [18, 22, 16, 3.8, 2],
      [-8, -12, 2, 3.8, 12],
      [8, 12, 2, 3.8, 12],
      [-26, 0, 10, 3.8, 2],
      [26, 0, 10, 3.8, 2],
      [0, -18, 2, 3.2, 10],
      [0, 18, 2, 3.2, 10],
      [-24, 24, 5, 2.6, 5],
      [24, -24, 5, 2.6, 5],
    ],
    buildings: [
      {kind: 'tower', x: -33, z: -32, w: 6, d: 6, h: 13.5},
      {kind: 'tower', x: 33, z: 32, w: 6, d: 6, h: 13.5},
      {kind: 'tower', x: -33, z: 32, w: 5.2, d: 5.2, h: 10.5},
      {kind: 'tower', x: 33, z: -32, w: 5.2, d: 5.2, h: 10.5},
      {kind: 'arch', x: -19, z: 0, w: 9.5, d: 3.0, h: 6.4, rotY: Math.PI / 2},
      {kind: 'arch', x: 19, z: 0, w: 9.5, d: 3.0, h: 6.4, rotY: Math.PI / 2},
      {kind: 'arch', x: 0, z: -26, w: 11, d: 3.0, h: 6.2, rotY: 0},
      {kind: 'arch', x: 0, z: 26, w: 11, d: 3.0, h: 6.2, rotY: 0},
      {kind: 'pavilion', x: -15, z: -9, w: 4.2, d: 4.2, h: 6.4},
      {kind: 'pavilion', x: 15, z: 9, w: 4.2, d: 4.2, h: 6.4},
    ],
    crystals: [
      {id: 'A', x: -28, z: -18, zone: 'void'},
      {id: 'B', x: 12, z: -26, zone: 'void'},
      {id: 'C', x: 0, z: 0, zone: 'center'},
      {id: 'D', x: -12, z: 26, zone: 'nova'},
      {id: 'E', x: 28, z: 18, zone: 'nova'},
    ],
    bridges: [
      {x: -11, z: 0, w: 10, d: 5, y: 0.14},
      {x: 11, z: 0, w: 10, d: 5, y: 0.14},
    ],
  },
  {
    id: 'mazean_citadel',
    n: 'Mazean Citadel',
    tag: 'ARTIFACT SIEGE',
    bg: 0x081316,
    fl: 0x102226,
    wl: 0x1e4047,
    ob: 0x275760,
    trim: 0x4dffb8,
    L: [
      // Twin base fortress gates
      [-16, -24, 20, 4, 2],
      [16, -24, 20, 4, 2],
      [-16, 24, 20, 4, 2],
      [16, 24, 20, 4, 2],
      // Mid lane zig-zag cover
      [-20, -6, 12, 3.4, 2],
      [20, -6, 12, 3.4, 2],
      [-20, 6, 12, 3.4, 2],
      [20, 6, 12, 3.4, 2],
      // Center sanctum pillars
      [-8, -8, 3, 4.2, 3],
      [8, -8, 3, 4.2, 3],
      [-8, 8, 3, 4.2, 3],
      [8, 8, 3, 4.2, 3],
    ],
    buildings: [
      // Bastion corner towers
      {kind: 'tower', x: -33, z: -33, w: 6.4, d: 6.4, h: 14},
      {kind: 'tower', x: 33, z: -33, w: 6.4, d: 6.4, h: 14},
      {kind: 'tower', x: -33, z: 33, w: 6.4, d: 6.4, h: 14},
      {kind: 'tower', x: 33, z: 33, w: 6.4, d: 6.4, h: 14},
      // Citadel grand gate arches
      {kind: 'arch', x: 0, z: -24, w: 12.4, d: 3.4, h: 7.2, rotY: 0},
      {kind: 'arch', x: 0, z: 24, w: 12.4, d: 3.4, h: 7.2, rotY: 0},
      {kind: 'arch', x: -27, z: 0, w: 10, d: 3.2, h: 6.6, rotY: Math.PI / 2},
      {kind: 'arch', x: 27, z: 0, w: 10, d: 3.2, h: 6.6, rotY: Math.PI / 2},
      // Inner sanctum watchtowers
      {kind: 'pavilion', x: -13, z: 0, w: 4.2, d: 4.2, h: 8.4},
      {kind: 'pavilion', x: 13, z: 0, w: 4.2, d: 4.2, h: 8.4},
    ],
    crystals: [
      {id: 'A', x: -22, z: -31, zone: 'void'},
      {id: 'B', x: 22, z: -31, zone: 'void'},
      {id: 'C', x: 0, z: 0, zone: 'center'},
      {id: 'D', x: -22, z: 31, zone: 'nova'},
      {id: 'E', x: 22, z: 31, zone: 'nova'},
    ],
    bridges: [
      {x: 0, z: -15, w: 8, d: 12, y: 0.15},
      {x: 0, z: 15, w: 8, d: 12, y: 0.15},
    ],
  },
  {
    id: 'arena',
    n: 'Arena',
    tag: 'CLASSIC',
    bg: 0x10141c,
    fl: 0x1d232e,
    wl: 0x2a3140,
    ob: 0x3b4a63,
    trim: 0x6af0ff,
    L: [
      [-10, -8, 6, 3, 2],
      [12, 6, 2, 3, 8],
      [0, 14, 8, 2.5, 2],
      [-18, 12, 3, 3, 3],
      [18, -14, 5, 3, 5],
      [-6, -22, 2, 3, 10],
      [26, 22, 6, 2.5, 2],
    ],
    buildings: [
      {kind: 'tower', x: -33, z: -33, w: 5.5, d: 5.5, h: 11},
      {kind: 'tower', x: 33, z: 33, w: 5.5, d: 5.5, h: 11},
    ],
    crystals: [
      {id: 'A', x: -24, z: -22, zone: 'void'},
      {id: 'B', x: 24, z: -22, zone: 'void'},
      {id: 'C', x: 0, z: 0, zone: 'center'},
      {id: 'D', x: -24, z: 22, zone: 'nova'},
      {id: 'E', x: 24, z: 22, zone: 'nova'},
    ],
    bridges: [
      {x: 0, z: -10, w: 6, d: 9, y: 0.12},
      {x: 0, z: 10, w: 6, d: 9, y: 0.12},
    ],
  },
  {
    id: 'neon_foundry',
    n: 'Neon Foundry',
    tag: 'CYBER FORGE',
    bg: 0x0c0a18,
    fl: 0x161226,
    wl: 0x2a1f4d,
    ob: 0x7a3fd0,
    trim: 0xff5a9e,
    L: [
      [0, 0, 6, 4, 6],
      [-20, -10, 2, 3, 16],
      [20, 10, 2, 3, 16],
      [-12, 20, 10, 2.5, 2],
      [12, -20, 10, 2.5, 2],
      [28, -24, 4, 3, 4],
      [-28, 24, 4, 3, 4],
    ],
    buildings: [
      {kind: 'tower', x: -33, z: -32, w: 5.6, d: 5.6, h: 12},
      {kind: 'tower', x: 33, z: 32, w: 5.6, d: 5.6, h: 12},
      {kind: 'arch', x: 0, z: -20, w: 11, d: 3.0, h: 6.2, rotY: 0},
      {kind: 'arch', x: 0, z: 20, w: 11, d: 3.0, h: 6.2, rotY: 0},
    ],
    crystals: [
      {id: 'A', x: -24, z: -24, zone: 'void'},
      {id: 'B', x: 20, z: -24, zone: 'void'},
      {id: 'C', x: 0, z: -9, zone: 'center'},
      {id: 'D', x: -20, z: 24, zone: 'nova'},
      {id: 'E', x: 24, z: 24, zone: 'nova'},
    ],
    bridges: [
      {x: -10, z: 0, w: 9, d: 5, y: 0.12},
      {x: 10, z: 0, w: 9, d: 5, y: 0.12},
    ],
  },
  {
    id: 'dust_ridge',
    n: 'Dust Ridge',
    tag: 'OUTLANDS',
    bg: 0x2a1c12,
    fl: 0x5a4630,
    wl: 0x6a5030,
    ob: 0x8a6a40,
    trim: 0xffb84d,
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
    crystals: [
      {id: 'A', x: -26, z: -24, zone: 'void'},
      {id: 'B', x: 22, z: -22, zone: 'void'},
      {id: 'C', x: 0, z: 0, zone: 'center'},
      {id: 'D', x: -20, z: 20, zone: 'nova'},
      {id: 'E', x: 26, z: 24, zone: 'nova'},
    ],
    bridges: [
      {x: 0, z: -12, w: 6, d: 10, y: 0.12},
      {x: 0, z: 12, w: 6, d: 10, y: 0.12},
    ],
  },
];
