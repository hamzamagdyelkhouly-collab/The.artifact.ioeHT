import * as THREE from 'three';

export interface AccState {
  h: number;
  b: number;
  l: number;
  s?: number;
}

export interface AvatarCharSpec {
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
  mastered?: boolean;
  skinTier?: 'base' | 'epic' | 'golden';
  skinId?: string;
  chromaId?: string;
}

export function createNameplateSprite(name: string, team: 'void' | 'nova' | 'ffa' | 'bot', hpFrac = 1): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  const bg = 'rgba(8, 12, 22, 0.78)';
  const col = team === 'void' ? '#b47bff' : team === 'nova' ? '#22e6d8' : team === 'bot' ? '#ff9a4a' : '#ffd24a';
  ctx.fillStyle = bg;
  ctx.fillRect(16, 8, 224, 44);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 8, 224, 44);

  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(name.slice(0, 14), 128, 30);

  ctx.fillStyle = '#141824';
  ctx.fillRect(28, 38, 200, 8);
  ctx.fillStyle = hpFrac > 0.4 ? '#4dff88' : '#ff4a4a';
  ctx.fillRect(28, 38, Math.max(0, Math.min(1, hpFrac)) * 200, 8);

  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false});
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.9, 0.48, 1);
  sp.position.set(0, 2.38, 0);
  sp.userData.canvas = cv;
  sp.userData.tex = tex;
  sp.userData.team = team;
  sp.userData.label = name;
  return sp;
}

export function updateNameplateSprite(sp: THREE.Sprite, name: string, hpFrac: number) {
  const cv = sp.userData.canvas as HTMLCanvasElement | undefined;
  const tex = sp.userData.tex as THREE.CanvasTexture | undefined;
  if (!cv || !tex) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const team = (sp.userData.team as string) || 'ffa';
  const col = team === 'void' ? '#b47bff' : team === 'nova' ? '#22e6d8' : team === 'bot' ? '#ff9a4a' : '#ffd24a';
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(8, 12, 22, 0.78)';
  ctx.fillRect(16, 8, 224, 44);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 8, 224, 44);
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(name.slice(0, 14), 128, 30);
  ctx.fillStyle = '#141824';
  ctx.fillRect(28, 38, 200, 8);
  ctx.fillStyle = hpFrac > 0.4 ? '#4dff88' : '#ff4a4a';
  ctx.fillRect(28, 38, Math.max(0, Math.min(1, hpFrac)) * 200, 8);
  tex.needsUpdate = true;
}

interface MatOpts {
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  clearcoat?: number;
  clearcoatRoughness?: number;
  emissiveIntensity?: number;
  flatShading?: boolean;
}

export function buildHeroAvatar(c: AvatarCharSpec, a: AccState, colorOrderIdx = 0): THREE.Group {
  const g = new THREE.Group();
  const V = THREE.Vector3;
  const f = c.g === 'F';
  const tier = c.skinTier || 'base';
  const isGoldTier = tier === 'golden';
  const isEpicTier = tier === 'epic';

  const M = (x: number, e?: number, opts?: MatOpts) => {
    const rough = opts?.roughness ?? (isGoldTier ? 0.24 : isEpicTier ? 0.36 : 0.64);
    const metal = opts?.metalness ?? (isGoldTier ? 0.62 : isEpicTier ? 0.35 : 0.1);
    const cc = opts?.clearcoat ?? (isGoldTier ? 0.85 : isEpicTier ? 0.55 : 0);
    if (cc > 0.05) {
      return new THREE.MeshPhysicalMaterial({
        color: x,
        emissive: e || 0,
        emissiveIntensity: opts?.emissiveIntensity ?? (e ? 0.85 : 0),
        roughness: rough,
        metalness: metal,
        clearcoat: cc,
        clearcoatRoughness: opts?.clearcoatRoughness ?? 0.14,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        side: opts?.side ?? THREE.FrontSide,
        flatShading: opts?.flatShading ?? false,
      });
    }
    return new THREE.MeshStandardMaterial({
      color: x,
      emissive: e || 0,
      emissiveIntensity: opts?.emissiveIntensity ?? (e ? 0.9 : 0),
      roughness: rough,
      metalness: metal,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
      side: opts?.side ?? THREE.FrontSide,
      flatShading: opts?.flatShading ?? false,
    });
  };

  const addSphere = (
    parent: THREE.Object3D,
    r: number,
    x: number,
    y: number,
    z: number,
    col: number,
    qx?: number,
    qy?: number,
    qz?: number,
    e?: number,
    opts?: MatOpts
  ) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), M(col, e, opts));
    m.position.set(x, y, z);
    m.scale.set(qx || 1, qy || 1, qz || 1);
    parent.add(m);
    return m;
  };

  const addLimb = (
    parent: THREE.Object3D,
    p: [number, number, number],
    q: [number, number, number],
    r1: number,
    r2: number,
    col: number,
    e?: number,
    opts?: MatOpts
  ) => {
    const P = new V(...p);
    const Q = new V(...q);
    const d = Q.clone().sub(P);
    const len = Math.max(0.001, d.length());
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r2, r1, len, 12),
      M(col, e, opts)
    );
    m.position.copy(P.clone().add(Q).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
    parent.add(m);
    return m;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    col: number,
    e?: number,
    rx = 0,
    ry = 0,
    rz = 0,
    opts?: MatOpts
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col, e, opts));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };

  const addTorus = (
    parent: THREE.Object3D,
    r: number,
    t: number,
    x: number,
    y: number,
    z: number,
    col: number,
    e?: number,
    rx = Math.PI / 2,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    opts?: MatOpts
  ) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 26), M(col, e, opts));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };

  const addCone = (
    parent: THREE.Object3D,
    r: number,
    h: number,
    col: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    e?: number,
    seg = 8,
    opts?: MatOpts
  ) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(col, e, opts));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };

  const S = (r: number, x: number, y: number, z: number, col: number, qx?: number, qy?: number, qz?: number, e?: number, opts?: MatOpts) =>
    addSphere(g, r, x, y, z, col, qx, qy, qz, e, opts);
  const L = (p: [number, number, number], q: [number, number, number], r1: number, r2: number, col: number, e?: number, opts?: MatOpts) =>
    addLimb(g, p, q, r1, r2, col, e, opts);
  const T = (r: number, t: number, x: number, y: number, col: number, e?: number, opts?: MatOpts) =>
    addTorus(g, r, t, x, y, 0, col, e, Math.PI / 2, 0, 0, 1, 1, 1, opts);
  const K = (r: number, h: number, col: number, x: number, y: number, z: number, rx?: number, rz?: number, e?: number, opts?: MatOpts) =>
    addCone(g, r, h, col, x, y, z, rx || 0, 0, rz || 0, e, 8, opts);

  const tone =
    c.sk ||
    (c.v
      ? 0x111218
      : [0xf1c9a5, 0xc68642, 0x8d5524, 0xe0b090, 0xffdbac, 0xa86b3f][Math.max(0, colorOrderIdx) % 6]);
  const pn = c.pn || (c.v ? 0x111218 : 0x262c3a);
  const ac = c.ac ?? 0x6af0ff;
  const gl = c.gl ?? ac;
  const xs = c.x;
  const sh = xs === 'atlas' ? 0.285 : f ? 0.19 : 0.23;

  // Material presets for crisp contrast
  const armorMat: MatOpts = isGoldTier
    ? {metalness: 0.92, roughness: 0.18, clearcoat: 0.88}
    : isEpicTier
      ? {metalness: 0.72, roughness: 0.24, clearcoat: 0.75}
      : {metalness: 0.62, roughness: 0.34, clearcoat: 0.35};
  const clothMat: MatOpts = {metalness: 0.06, roughness: 0.78};
  const visorMat: MatOpts = {metalness: 0.15, roughness: 0.08, clearcoat: 1.0, emissiveIntensity: 0.95};
  const trimCol = isGoldTier ? 0xffd24a : ac;

  const legL = new THREE.Group();
  legL.position.set(-0.105, 0.93, 0);
  g.add(legL);
  const legR = new THREE.Group();
  legR.position.set(0.105, 0.93, 0);
  g.add(legR);

  const armL = new THREE.Group();
  armL.position.set(-sh, 1.47, 0);
  g.add(armL);
  const armR = new THREE.Group();
  armR.position.set(sh, 1.47, 0);
  g.add(armR);

  const addKneeAndShin = (leg: THREE.Group, plateCol: number, trim: number, rKnee: number) => {
    addBox(leg, rKnee * 1.32, 0.095, rKnee * 0.95, 0, -0.42, -rKnee * 0.75, plateCol, 0, 0.12, 0, 0, armorMat);
    addBox(leg, rKnee * 0.85, 0.025, 0.03, 0, -0.42, -rKnee * 1.24, trim, trim, 0, 0, 0, visorMat);
    addBox(leg, rKnee * 1.05, 0.24, 0.045, 0, -0.62, -rKnee * 0.78, plateCol, 0, -0.06, 0, 0, armorMat);
  };

  const buildStandardLeg = (
    leg: THREE.Group,
    topCol: number,
    botCol: number,
    shoeCol: number,
    rHip: number,
    rKnee: number,
    rAnk: number,
    topOpts?: MatOpts & {e?: number},
    botOpts?: MatOpts & {e?: number}
  ) => {
    addLimb(leg, [0, 0, 0], [0, -0.43, 0], rHip, rKnee, topCol, topOpts?.e, topOpts ?? clothMat);
    addSphere(leg, rKnee * 1.03, 0, -0.43, 0, botCol, 1, 1, 1, botOpts?.e, botOpts ?? clothMat);
    addLimb(leg, [0, -0.43, 0], [0, -0.84, 0], rKnee, rAnk, botCol, botOpts?.e, botOpts ?? clothMat);
    addSphere(leg, 0.078, 0, -0.87, -0.04, shoeCol, 1, 0.62, 1.72, 0, armorMat);
  };

  const buildArm = (
    arm: THREE.Group,
    upperCol: number,
    foreCol: number,
    handCol: number,
    elbowPos: [number, number, number],
    handPos: [number, number, number],
    uOpts?: MatOpts & {e?: number},
    fOpts?: MatOpts & {e?: number},
    hOpts?: MatOpts & {e?: number}
  ) => {
    addSphere(arm, 0.056, 0, 0, 0, upperCol, 1, 1, 1, uOpts?.e, uOpts ?? armorMat);
    addLimb(arm, [0, 0, 0], elbowPos, 0.054, 0.045, upperCol, uOpts?.e, uOpts);
    addSphere(arm, 0.046, elbowPos[0], elbowPos[1], elbowPos[2], foreCol, 1, 1, 1, fOpts?.e, fOpts ?? armorMat);
    addLimb(arm, elbowPos, handPos, 0.046, 0.037, foreCol, fOpts?.e, fOpts);
    addSphere(arm, 0.043, handPos[0], handPos[1], handPos[2], handCol, 1, 0.9, 1.18, hOpts?.e, hOpts);
  };

  const addSneaker = (
    leg: THREE.Group,
    baseCol: number,
    soleCol: number,
    accentCol: number,
    laceCol: number,
    accentEmissive = 0
  ) => {
    addBox(leg, 0.12, 0.038, 0.225, 0, -0.908, -0.045, soleCol, 0, 0, 0, 0, {roughness: 0.72});
    addBox(leg, 0.11, 0.074, 0.19, 0, -0.865, -0.035, baseCol, 0, 0, 0, 0, armorMat);
    addSphere(leg, 0.06, 0, -0.855, -0.105, baseCol, 0.95, 0.74, 1.32, 0, armorMat);
    addBox(leg, 0.114, 0.024, 0.165, 0, -0.885, -0.035, accentCol, accentEmissive, 0, 0, 0, visorMat);
    addBox(leg, 0.058, 0.032, 0.085, 0, -0.823, -0.042, laceCol, accentEmissive);
  };

  const addPauldron = (arm: THREE.Group, sideSign: number, baseCol: number, trim: number) => {
    addBox(arm, 0.135, 0.075, 0.15, sideSign * 0.025, 0.03, 0, baseCol, 0, 0, 0, -sideSign * 0.28, armorMat);
    addBox(arm, 0.14, 0.022, 0.156, sideSign * 0.028, 0.05, 0, trim, trim, 0, 0, -sideSign * 0.28, visorMat);
  };

  const addUtilityBelt = (y: number, beltCol: number, buckleCol: number) => {
    addTorus(g, f ? 0.156 : 0.174, 0.024, 0, y, 0, beltCol, 0, Math.PI / 2, 0, 0, 1, 0.7, 1, armorMat);
    addBox(g, 0.072, 0.052, 0.032, 0, y, -(f ? 0.112 : 0.125), buckleCol, buckleCol, 0, 0, 0, armorMat);
    [-1, 1].forEach(s => {
      addBox(g, 0.055, 0.075, 0.085, s * (f ? 0.165 : 0.185), y - 0.02, 0.01, beltCol, 0, 0, 0, s * 0.08, clothMat);
    });
  };

  // Sculpted torso lathe
  const pr = (
    f
      ? [
          [0.145, 0],
          [0.115, 0.14],
          [0.105, 0.24],
          [0.148, 0.36],
          [0.168, 0.46],
          [0.145, 0.53],
          [0.068, 0.6],
        ]
      : [
          [0.155, 0],
          [0.145, 0.14],
          [0.148, 0.26],
          [0.19, 0.4],
          [0.212, 0.5],
          [0.168, 0.56],
          [0.068, 0.62],
        ]
  ).map(pt => new THREE.Vector2(pt[0], pt[1]));

  const torsoCol = xs === 'vex' ? ac : c.c;
  const tr = new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(26), 22),
    M(torsoCol, 0, xs === 'vex' || isGoldTier ? armorMat : clothMat)
  );
  tr.position.y = 0.92;
  tr.scale.z = 0.66;
  g.add(tr);

  // Chest tactical harness & glowing reactor sigil shared across skins
  S(f ? 0.196 : 0.172, 0, 0.95, 0, pn, 1, 0.66, 0.82, 0, clothMat);
  S(f ? 0.168 : 0.208, 0, 1.46, 0, torsoCol, 1, 0.48, 0.66, 0, armorMat);
  L([0, 1.5, 0], [0, 1.62, 0], 0.052, 0.048, tone, 0, {roughness: 0.65});
  // Layered sternum armor plate + dorsal spine pack
  addBox(g, f ? 0.19 : 0.24, 0.18, 0.048, 0, 1.34, -(f ? 0.102 : 0.125), pn, 0, -0.08, 0, 0, armorMat);
  addBox(g, 0.12, 0.22, 0.06, 0, 1.32, 0.12, pn, 0, 0.06, 0, 0, armorMat);
  addBox(g, 0.028, 0.15, 0.02, 0, 1.32, 0.152, gl, gl, 0, 0, 0, visorMat);

  // Head
  const headCol = xs === 'rex' ? 0x6f7580 : xs === 'milo' ? 0xedf1fa : tone;
  addSphere(
    g,
    0.122,
    0,
    1.725,
    0,
    headCol,
    1,
    1.15,
    1.05,
    0,
    xs === 'rex' ? armorMat : {roughness: 0.58}
  );

  // Facial eyes, brows & jaw accent for human/android/elfin heroes
  if (!c.v && !c.mon && xs !== 'rex' && xs !== 'milo' && xs !== 'atlas') {
    if (xs === 'luna') {
      S(0.022, 0.046, 1.74, -0.108, 0xffffff);
      addSphere(g, 0.015, 0.046, 1.74, -0.124, ac, 1, 1, 0.8, ac, visorMat);
      addBox(g, 0.036, 0.01, 0.014, 0.046, 1.772, -0.118, c.hair, 0, 0, 0, -0.14);
      // Scarf mask across lower face
      addLimb(g, [0, 1.56, 0], [0, 1.7, 0], 0.112, 0.124, 0x16171e, 0, clothMat);
    } else {
      [-1, 1].forEach(s => {
        S(0.022, s * 0.045, 1.742, -0.106, 0xffffff);
        S(0.012, s * 0.045, 1.742, -0.124, xs === 'nova' ? ac : 0x111111, 1, 1, 1, xs === 'nova' ? ac : 0);
        addBox(g, 0.034, 0.01, 0.014, s * 0.046, 1.772, -0.118, c.hair, 0, 0, 0, s * 0.15);
      });
    }
    S(0.015, 0, 1.695, -0.12, tone);
  }

  // Hair cap + stylized back lock for heroes without full helmet
  if (xs !== 'rex' && xs !== 'milo' && xs !== 'atlas' && !c.v) {
    const hr = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.57),
      M(c.hair, 0, clothMat)
    );
    hr.position.set(0, 1.732, 0.015);
    hr.scale.set(1, 1.16, 1.06);
    g.add(hr);
  }

  // Right-hand modular firearm silhouette
  const gn = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.1, 0.62),
    M(0x323946, 0, {metalness: 0.74, roughness: 0.28})
  );
  const railTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.026, 0.42),
    M(trimCol, 0, armorMat)
  );
  railTop.position.set(0, 0.06, -0.06);
  gn.add(railTop);
  const barrelTip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.04, 0.18), M(gl, gl, visorMat));
  barrelTip.position.set(0, 0.015, -0.35);
  gn.add(barrelTip);
  gn.position.set(0.02, -0.2, -0.34);
  if (!c.mon || c.armed) armR.add(gn);

  // Archetype-specific composite 3D geometry
  if (xs === 'nova') {
    [
      {leg: legL, s: -1},
      {leg: legR, s: 1},
    ].forEach(({leg, s}) => {
      buildStandardLeg(leg, pn, pn, pn, 0.148, 0.142, 0.122);
      addKneeAndShin(leg, 0x202534, ac, 0.14);
      [-0.35, -0.62].forEach((yy, idx) => {
        addTorus(leg, 0.148 - idx * 0.012, 0.023, 0, yy, 0, idx ? 0xa574ff : ac, ac, Math.PI / 2 + 0.24, 0, s * 0.22, 1, 1.02, 1, visorMat);
      });
      addSneaker(leg, 0x15171e, 0xd8d6ec, 0xa574ff, ac, ac);
    });
    addBox(legL, 0.072, 0.19, 0.145, -0.146, -0.26, 0.01, 0x111319, 0, 0, 0, 0, armorMat);
    addBox(legL, 0.076, 0.028, 0.065, -0.148, -0.2, -0.02, 0xa574ff, 0x4a2090, 0, 0, 0, visorMat);
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.132, 0.21, 18), M(0x8e95a3, 0, armorMat));
    mid.position.set(0, 1.09, 0);
    mid.scale.z = 0.66;
    g.add(mid);
    addLimb(g, [0, 1.48, 0], [0, 1.59, 0], 0.068, 0.064, c.c, 0, armorMat);
    addBox(g, 0.024, 0.11, 0.024, 0, 1.54, -0.068, ac, ac, 0, 0, 0, visorMat);
    addLimb(g, [0.13, 1.42, -0.1], [0, 1.26, -0.12], 0.018, 0.018, ac, ac, visorMat);
    addLimb(g, [-0.13, 1.42, -0.1], [0, 1.26, -0.12], 0.018, 0.018, ac, ac, visorMat);
    S(0.036, 0, 1.28, -0.135, ac, 1, 1, 0.45, ac, visorMat);
    addTorus(g, 0.148, 0.015, 0, 1.21, 0, ac, ac, Math.PI / 2, 0, 0, 1, 0.68, 1, visorMat);
    addUtilityBelt(0.99, 0x16181f, ac);
    buildArm(armR, tone, tone, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28], {metalness: 0.25}, {metalness: 0.25});
    buildArm(armL, tone, 0x9da5b4, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44], {metalness: 0.25}, armorMat);
    addPauldron(armL, -1, 0x202534, ac);
    addPauldron(armR, 1, 0x202534, ac);
    addBox(g, 0.15, 0.08, 0.09, 0.13, 0.91, -0.11, 0xd4dce8, 0, 0.1, -0.3, -0.22, armorMat);
    // Hair & cyber visor makeup
    addBox(g, 0.22, 0.08, 0.09, 0, 1.81, -0.095, c.hair);
    addBox(g, 0.034, 0.12, 0.032, 0.068, 1.77, -0.125, 0xa574ff, 0x5c2ad0, 0, 0, 0.12, visorMat);
    [-1, 1].forEach(s => {
      addBox(g, 0.022, 0.075, 0.045, s * 0.122, 1.77, -0.02, ac, ac, 0, 0, -s * 0.15, visorMat);
    });
    addSphere(g, 0.112, 0, 1.62, 0.098, c.hair, 1.05, 1.85, 0.62);
  } else if (xs === 'luna') {
    buildStandardLeg(legL, pn, pn, 0xb8923a, 0.15, 0.14, 0.095);
    buildStandardLeg(legR, pn, pn, 0xb8923a, 0.15, 0.14, 0.095);
    addKneeAndShin(legL, 0x1a1a26, ac, 0.138);
    addKneeAndShin(legR, 0x1a1a26, 0xc9a24a, 0.138);
    addLimb(legL, [0, -0.58, 0], [0, -0.78, 0], 0.115, 0.102, ac, 0x105a70, visorMat);
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.17, 16), M(tone));
    mid.position.set(0, 1.12, 0);
    mid.scale.z = 0.65;
    g.add(mid);
    addUtilityBelt(0.99, 0x1a1924, 0xc9a24a);
    // Glowing astral pocket-watch at hip
    addTorus(g, 0.075, 0.015, 0.18, 0.92, -0.08, 0xc9a24a, 0x6a4a10, 0, 0.4, 0, 1, 1, 1, armorMat);
    S(0.056, 0.18, 0.92, -0.08, ac, 1, 1, 0.35, ac, visorMat);
    buildArm(armR, c.c, c.c, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, tone, tone, 0x1b1b22, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armR, 1, 0x181a24, 0xc9a24a);
    const cape = new THREE.Group();
    cape.position.set(0, 1.0, 0.09);
    g.add(cape);
    const outerCoat = new THREE.Mesh(new THREE.ConeGeometry(0.245, 0.74, 12, 1, true, 0, Math.PI * 1.35), M(0x141419, 0, {side: THREE.DoubleSide, ...clothMat}));
    outerCoat.position.set(0.06, -0.34, 0.09);
    outerCoat.rotation.set(0.32, 0.25, -0.12);
    cape.add(outerCoat);
    const innerCoat = new THREE.Mesh(new THREE.ConeGeometry(0.225, 0.7, 12, 1, true, 0, Math.PI * 1.25), M(ac, 0x0a5a80, {side: THREE.DoubleSide, ...visorMat}));
    innerCoat.position.set(0.06, -0.35, 0.1);
    innerCoat.rotation.set(0.34, 0.25, -0.12);
    cape.add(innerCoat);
    g.userData.cape = cape;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.21, 28), M(0x14141a, 0, clothMat));
    hat.position.set(0, 1.97, 0);
    hat.rotation.set(0.06, 0, -0.06);
    g.add(hat);
    addTorus(g, 0.46, 0.015, 0, 1.87, 0, 0xc9a24a, 0x5a4010, Math.PI / 2 + 0.06, -0.06, 0, 1, 1, 1, armorMat);
    addTorus(g, 0.18, 0.019, 0, 2.0, 0, ac, 0x106a90, Math.PI / 2 + 0.06, -0.06, 0, 1, 1, 1, visorMat);
    // Hanging diamond charm on hat brim
    addBox(g, 0.04, 0.065, 0.012, -0.34, 1.77, -0.06, 0xc9a24a, 0x6a4a10, 0, 0, Math.PI / 4, armorMat);
    addSphere(g, 0.115, 0.04, 1.56, 0.13, 0xd8dde5, 0.85, 1.9, 0.55);
  } else if (xs === 'rex') {
    [
      {leg: legL, s: -1},
      {leg: legR, s: 1},
    ].forEach(({leg, s}) => {
      addLimb(leg, [0, 0, 0], [0, -0.46, 0], 0.158, 0.148, pn, 0, clothMat);
      addKneeAndShin(leg, 0x262934, ac, 0.145);
      addLimb(leg, [0, -0.46, 0], [0, -0.84, 0], 0.094, 0.07, 0xdedee2, 0, armorMat);
      addSneaker(leg, 0x15151a, ac, ac, 0x15151a, 0x600838);
      if (s < 0) addTorus(leg, 0.152, 0.024, 0, -0.24, 0, ac, 0x901050, Math.PI / 2 + 0.12, 0, 0, 1, 1, 1, visorMat);
    });
    addTorus(g, 0.118, 0.052, 0, 1.55, 0, 0x15151a, 0, Math.PI / 2, 0, 0, 1, 1, 1, clothMat);
    addBox(g, 0.27, 0.35, 0.21, 0, 1.32, -0.02, 0x6f7580, 0, 0, 0, 0, armorMat);
    addUtilityBelt(0.98, 0x1b1d26, ac);
    K(0.058, 0.12, ac, 0, 1.38, -0.132, Math.PI, 0, ac, visorMat);
    buildArm(armR, 0x15151a, 0xdedee2, 0x353842, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, 0x6f7580, 0xdedee2, 0x353842, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44], armorMat);
    addSphere(armL, 0.12, -0.04, 0.06, 0, 0x6f7580, 1.18, 0.88, 1.18, 0, armorMat);
    [
      [-0.08, 0.18, 0.32],
      [-0.17, 0.11, 0.95],
      [-0.18, 0.01, 1.45],
    ].forEach(([px, py, rz]) => {
      addCone(armL, 0.038, 0.17, 0x6f7580, px, py, 0, 0, 0, rz, 0, 6, armorMat);
      addSphere(armL, 0.02, px * 0.82, py * 0.82, -0.042, ac, 1, 1, 1, ac, visorMat);
    });
    // Katana / Breaker scabbard across waist
    addLimb(g, [-0.38, 0.98, 0.16], [0.24, 0.94, -0.04], 0.022, 0.022, 0x1e2026, 0, armorMat);
    addLimb(g, [0.24, 0.94, -0.04], [0.48, 0.91, -0.12], 0.024, 0.024, 0xdedee2, 0, armorMat);
    addCone(g, 0.058, 0.15, 0x6f7580, 0, 1.69, -0.16, -Math.PI / 2 + 0.12, 0, 0, 0, 6, armorMat);
    [-1, 1].forEach(s => {
      addCone(g, 0.044, 0.21, 0x6f7580, s * 0.085, 1.9, 0.01, 0.1, 0, -s * 0.22, 0, 6, armorMat);
      addBox(g, 0.048, 0.018, 0.022, s * 0.052, 1.75, -0.122, ac, ac, 0, 0, -s * 0.25, visorMat);
    });
    [-0.08, -0.04, 0, 0.04, 0.08].forEach((fx, idx) => {
      addCone(g, 0.05, 0.29 + (idx % 2) * 0.08, ac, fx, 1.96 + (idx === 2 ? 0.06 : 0), 0.05, 0.28, 0, -fx * 2.5, ac, 5, {
        transparent: true,
        opacity: 0.88,
        ...visorMat,
      });
    });
  } else if (xs === 'kai') {
    [
      {leg: legL, s: -1},
      {leg: legR, s: 1},
    ].forEach(({leg, s}) => {
      buildStandardLeg(leg, pn, pn, 0x1b1b20, 0.155, 0.15, 0.14);
      addBox(leg, 0.084, 0.072, 0.032, 0, -0.41, -0.138, tone);
      addBox(leg, 0.084, 0.092, 0.032, s * 0.02, -0.54, -0.128, s > 0 ? 0x7e232b : 0x5c3e78);
      addSneaker(leg, 0xb82b2b, 0x15151a, 0xeeeeee, 0x15151a, 0);
    });
    addUtilityBelt(0.97, 0x201d28, 0x8e95a3);
    addTorus(g, 0.058, 0.014, 0, 1.56, 0, 0x15151a);
    addSphere(g, 0.028, 0, 1.38, -0.148, ac, 1, 1, 0.35, ac, visorMat);
    // Double hip power-disc + crimson belt sash
    addSphere(g, 0.065, 0.165, 0.92, -0.09, 0x8a92a0, 1, 1, 0.42, 0, armorMat);
    S(0.022, 0.165, 0.92, -0.12, 0x9bff6a, 1, 1, 0.5, 0x9bff6a, visorMat);
    [
      {arm: armR, el: [0.06, -0.24, -0.08] as [number, number, number], hd: [-0.05, -0.18, -0.28] as [number, number, number]},
      {arm: armL, el: [-0.03, -0.24, -0.14] as [number, number, number], hd: [0.14, -0.17, -0.44] as [number, number, number]},
    ].forEach(({arm, el, hd}) => {
      buildArm(arm, tone, 0xf2f2f2, tone, el, hd);
      addBox(arm, 0.068, 0.035, 0.068, el[0], el[1], el[2], 0xf2f2f2);
    });
    const tail = new THREE.Group();
    tail.position.set(-0.04, 0.94, 0.09);
    g.add(tail);
    addLimb(tail, [0, 0, 0], [-0.08, -0.08, 0.24], 0.033, 0.025, tone);
    addLimb(tail, [-0.08, -0.08, 0.24], [-0.22, 0.14, 0.36], 0.025, 0.017, tone);
    addCone(tail, 0.058, 0.13, tone, -0.24, 0.2, 0.38, 0.25, 0, 0.35);
    g.userData.tail = tail;
    // Asymmetric white + gold horns + spiky hair crown + pointed ears
    K(0.036, 0.23, 0xf2f2f5, 0.085, 1.94, -0.04, 0.12, -0.42, 0, armorMat);
    K(0.034, 0.2, 0xe8c54b, -0.085, 1.93, -0.04, 0.12, 0.42, 0, armorMat);
    [-1, 1].forEach(s => K(0.032, 0.14, tone, s * 0.138, 1.74, 0, 0, -s * 1.38));
    [-0.08, 0, 0.08].forEach((hx, i) => K(0.042, 0.14, c.hair, hx, 1.88, 0.06 - (i % 2) * 0.04, -0.35, -hx * 2));
  } else if (xs === 'vex') {
    const glassOpts: MatOpts & {e?: number} = {roughness: 0.08, metalness: 0.18, clearcoat: 1, transparent: true, opacity: 0.52, e: 0x557a8a};
    buildStandardLeg(legR, tone, tone, ac, 0.095, 0.072, 0.052);
    addSneaker(legR, ac, 0xf4f1ea, ac, 0xf4f1ea, ac);
    buildStandardLeg(legL, 0xdff4ff, 0xdff4ff, 0xf4f1ea, 0.095, 0.072, 0.052, glassOpts, glassOpts);
    addSneaker(legL, 0xe8f4ff, 0xf4f1ea, ac, ac, ac);
    addTorus(legL, 0.082, 0.015, 0, -0.28, 0, ac, 0x5a4008, Math.PI / 2 + 0.18, 0, 0, 1, 1, 1, armorMat);
    buildArm(armR, 0xdff4ff, 0xdff4ff, 0xf4f1ea, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28], glassOpts, glassOpts);
    buildArm(armL, c.c, c.c, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armL, -1, c.c, ac);
    // Asymmetric heart breastplate emblem & gilded belt
    addUtilityBelt(1.01, 0x1a1c24, ac);
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.265, 0.36, 22, 1, true),
      M(ac, 0x3a2804, {side: THREE.DoubleSide, ...armorMat})
    );
    skirt.position.y = 0.78;
    g.add(skirt);
    const cape = new THREE.Group();
    cape.position.set(0, 1.0, 0.06);
    g.add(cape);
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.35, 0.64, 22, 1, true, Math.PI * 0.65, Math.PI * 1.45),
      M(c.c, 0, {side: THREE.DoubleSide, ...clothMat})
    );
    coat.position.set(-0.03, -0.2, 0.03);
    cape.add(coat);
    g.userData.cape = cape;
    S(0.034, -0.16, 1.53, -0.095, 0xe62030, 1, 1, 0.55, 0x901018, visorMat);
    S(0.034, -0.22, 1.53, -0.095, 0xe62030, 1, 1, 0.55, 0x901018, visorMat);
    K(0.04, 0.075, 0xe62030, -0.19, 1.48, -0.095, Math.PI, 0, 0x901018, visorMat);
    addTorus(g, 0.138, 0.015, 0, 1.84, -0.01, ac, 0x5a4008, Math.PI / 2 + 0.15, 0, 0, 1, 1, 1, armorMat);
    [-1, 1].forEach(s => K(0.025, 0.13, ac, s * 0.135, 1.86, 0.02, -0.2, -s * 0.5, 0x4a3408, armorMat));
  } else if (xs === 'milo') {
    const flameOpts: MatOpts & {e?: number} = {transparent: true, opacity: 0.86, roughness: 0.2, clearcoat: 0.6, e: ac};
    [
      {leg: legL, s: -1},
      {leg: legR, s: 1},
    ].forEach(({leg, s}) => {
      addLimb(leg, [0, 0, 0], [0, -0.32, 0], 0.15, 0.145, c.c, 0, clothMat);
      addLimb(leg, [0, -0.32, 0], [0, -0.45, 0], 0.088, 0.076, ac, ac, flameOpts);
      addSphere(leg, 0.084, 0, -0.46, -0.02, 0x222035, 1, 1, 1.15, 0, armorMat);
      addCone(leg, 0.028, 0.13, 0xc9ced6, s * 0.08, -0.48, 0.06, -0.7, 0, -s * 0.6, 0, 6, armorMat);
      addLimb(leg, [0, -0.46, 0], [0, -0.84, 0], 0.078, 0.058, 0x222035, 0, armorMat);
      addSneaker(leg, 0x222035, 0x161524, ac, 0x353350, ac);
    });
    addUtilityBelt(0.98, 0x24263b, ac);
    buildArm(armR, ac, ac, ac, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28], flameOpts, flameOpts, flameOpts);
    buildArm(armL, ac, ac, ac, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44], flameOpts, flameOpts, flameOpts);
    // Containment cuffs on forearms & ankles
    addTorus(armR, 0.055, 0.015, -0.03, -0.18, -0.22, 0x1f2233, 0, 0.5, 0, 0, 1, 1, 1, armorMat);
    addTorus(armL, 0.055, 0.015, 0.08, -0.18, -0.34, 0x1f2233, 0, 0.5, 0, 0, 1, 1, 1, armorMat);
    // Wolf-spirit shoulder skull pauldron
    addSphere(armL, 0.11, -0.05, 0.065, -0.01, 0xeef2fa, 0.92, 0.92, 1.4, 0, armorMat);
    addCone(armL, 0.048, 0.16, 0xeef2fa, -0.05, 0.05, -0.155, -Math.PI / 2, 0, 0, 0, 6, armorMat);
    [-1, 1].forEach(s => K(0.025, 0.1, 0xeef2fa, -0.05 + s * 0.045, 0.14, 0.02, 0.1, -s * 0.25, 0, armorMat));
    S(0.024, -0.046, 1.74, -0.134, ac, 1, 1, 0.5, ac, visorMat);
    S(0.024, 0.046, 1.74, -0.134, ac, 1, 1, 0.5, ac, visorMat);
    addCone(g, 0.07, 0.32, ac, 0, 2.02, 0.08, 0.3, 0, 0, ac, 5, flameOpts);
  } else if (xs === 'atlas') {
    [legL, legR].forEach(leg => {
      buildStandardLeg(leg, pn, 0x4b4238, 0x241e18, 0.175, 0.165, 0.135);
      addBox(leg, 0.165, 0.165, 0.185, 0, -0.43, -0.02, ac, 0x3a2000, 0, 0, 0, armorMat);
      addSneaker(leg, 0x2b241d, 0x14100d, ac, 0x4b4238, ac);
    });
    addBox(g, 0.44, 0.45, 0.29, 0, 1.32, 0, c.c, 0, 0, 0, 0, armorMat);
    addUtilityBelt(0.98, 0x362d24, ac);
    addSphere(g, 0.082, 0, 1.34, -0.155, ac, 1, 1, 0.5, ac, visorMat);
    [armL, armR].forEach(arm => {
      const sign = arm === armR ? 1 : -1;
      addSphere(arm, 0.14, sign * 0.04, 0.06, 0, c.c, 1.22, 0.92, 1.18, 0, armorMat);
      addPauldron(arm, sign, 0x3e352c, ac);
      buildArm(
        arm,
        c.c,
        ac,
        0x22201d,
        [sign * 0.05, -0.25, -0.1],
        [sign * -0.04, -0.22, -0.34],
        armorMat,
        {metalness: 0.75, roughness: 0.25, clearcoat: 0.7, e: 0x3a2200}
      );
      addBox(arm, 0.138, 0.148, 0.23, sign * -0.04, -0.22, -0.32, 0x42382c, 0x3a2200, 0, 0, 0, armorMat);
    });
    addBox(g, 0.23, 0.092, 0.052, 0, 1.74, -0.122, ac, ac, 0, 0, 0, visorMat);
    g.scale.set(1.12, 1.08, 1.12);
  } else if (xs === 'zephyr') {
    buildStandardLeg(legL, pn, 0x162e29, 0x101816, 0.125, 0.11, 0.085);
    buildStandardLeg(legR, pn, 0x162e29, 0x101816, 0.125, 0.11, 0.085);
    addKneeAndShin(legL, 0x162e29, ac, 0.112);
    addKneeAndShin(legR, 0x162e29, ac, 0.112);
    addUtilityBelt(0.98, 0x142420, ac);
    buildArm(armR, c.c, ac, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, c.c, ac, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armL, -1, 0x162e29, ac);
    addLimb(g, [0.12, 1.48, 0.15], [-0.08, 1.05, 0.15], 0.052, 0.042, 0x1d2624, 0, armorMat);
    [-1, 1].forEach(s => {
      addCone(g, 0.048, 0.44, ac, s * 0.24, 1.48, 0.14, -0.3, 0, -s * 0.65, ac, 4, {transparent: true, opacity: 0.85, ...visorMat});
    });
    const cape = new THREE.Group();
    cape.position.set(0, 1.5, 0.08);
    g.add(cape);
    addBox(cape, 0.17, 0.58, 0.032, 0.06, -0.28, 0.12, ac, 0x105540, 0.35, 0, -0.12, clothMat);
    g.userData.cape = cape;
    addTorus(armL, 0.245, 0.017, 0.14, -0.17, -0.44, ac, ac, 0, Math.PI / 2, 0, 1, 1.32, 1, visorMat);
    addBox(g, 0.19, 0.045, 0.04, 0, 1.755, -0.115, ac, ac, 0, 0, 0, visorMat);
  } else if (xs === 'lyra') {
    buildStandardLeg(legL, pn, c.c, 0x161224, 0.125, 0.105, 0.085);
    buildStandardLeg(legR, pn, c.c, 0x161224, 0.125, 0.105, 0.085);
    addKneeAndShin(legL, 0x241840, ac, 0.108);
    addKneeAndShin(legR, 0x241840, ac, 0.108);
    addUtilityBelt(0.99, 0x23173d, ac);
    buildArm(armR, c.c, ac, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, c.c, ac, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    const crystalOpts: MatOpts & {e?: number} = {roughness: 0.12, metalness: 0.35, clearcoat: 1, transparent: true, opacity: 0.85, e: ac};
    [-1, 1].forEach(s => {
      const shd = new THREE.Mesh(new THREE.OctahedronGeometry(0.115), M(ac, ac, crystalOpts));
      shd.position.set(s * 0.34, 1.62, 0.04);
      shd.scale.set(0.72, 1.55, 0.72);
      g.add(shd);
    });
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.082), M(ac, ac, crystalOpts));
    crownGem.position.set(0, 1.98, -0.04);
    crownGem.scale.set(0.82, 1.45, 0.65);
    g.add(crownGem);
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), M(ac, ac, crystalOpts));
    chestGem.position.set(0, 1.34, -0.14);
    g.add(chestGem);
  } else if (xs === 'freya') {
    buildStandardLeg(legL, pn, 0xb8ecff, 0x102030, 0.135, 0.12, 0.095);
    buildStandardLeg(legR, pn, 0xb8ecff, 0x102030, 0.135, 0.12, 0.095);
    addKneeAndShin(legL, 0xd8f3ff, ac, 0.122);
    addKneeAndShin(legR, 0xd8f3ff, ac, 0.122);
    addUtilityBelt(0.99, 0x162b42, 0xb8ecff);
    buildArm(armR, c.c, 0xb8ecff, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, c.c, 0xb8ecff, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armL, -1, 0xdff6ff, ac);
    addPauldron(armR, 1, 0xdff6ff, ac);
    [-1, 1].forEach(s => {
      addCone(g, 0.048, 0.25, 0xeef9ff, s * 0.15, 1.88, 0.02, -0.2, 0, -s * 0.55, 0x3080a0, 6, armorMat);
      addBox(g, 0.085, 0.54, 0.032, s * 0.2, 1.38, 0.18, ac, 0x207090, 0.2, 0, -s * 0.35, {transparent: true, opacity: 0.85, ...visorMat});
    });
    const cape = new THREE.Group();
    cape.position.set(0, 1.45, 0.1);
    g.add(cape);
    const frostCape = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.9), M(ac, 0x145570, {transparent: true, opacity: 0.74, side: THREE.DoubleSide, ...clothMat}));
    frostCape.position.set(0, -0.42, 0.06);
    frostCape.rotation.x = 0.12;
    cape.add(frostCape);
    g.userData.cape = cape;
  } else if (c.v) {
    // The Void — Dimensional Mage / Crowned Eldritch Entity
    const sv = ac;
    const gr = 0x8a8f98;
    [legL, legR].forEach(leg => {
      buildStandardLeg(leg, pn, pn, pn, 0.112, 0.078, 0.056);
      addKneeAndShin(leg, 0x222633, sv, 0.08);
      addCone(leg, 0.05, 0.22, gr, 0, -0.89, -0.175, -Math.PI / 2, 0, 0, 0, 6, armorMat);
    });
    buildArm(armR, pn, 0xcfd7e6, 0xcfd7e6, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28], clothMat, {e: 0x3a4254, ...armorMat});
    buildArm(armL, pn, 0xcfd7e6, 0xcfd7e6, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44], clothMat, {e: 0x3a4254, ...armorMat});
    addPauldron(armL, -1, 0x222634, sv);
    addPauldron(armR, 1, 0x222634, sv);
    // Chest rift star emblem
    [0, Math.PI / 3, -Math.PI / 3].forEach(rz => {
      addBox(g, 0.24, 0.024, 0.025, 0, 1.33, -0.132, sv, 0x353b4d, 0, 0, rz, armorMat);
    });
    S(0.038, 0, 1.33, -0.142, 0xffffff, 1, 1, 0.5, sv, visorMat);
    // Crowned Diamond Oculus Mask
    const dm = new THREE.Mesh(new THREE.OctahedronGeometry(0.185), M(sv, 0x202630, armorMat));
    dm.position.set(0, 1.82, -0.09);
    dm.scale.set(1, 1.26, 0.46);
    g.add(dm);
    S(0.038, 0, 1.82, -0.142, 0xffffff, 1, 1, 0.5, 0xffffff, visorMat);
    K(0.048, 0.44, sv, 0, 2.16, -0.06, 0, 0, 0x202630, armorMat);
    [-1, 1].forEach(s => {
      K(0.042, 0.34, sv, s * 0.22, 2.0, -0.04, 0, -s * 1.15, 0, armorMat);
      K(0.052, 0.24, sv, s * 0.26, 1.55, 0, 0, -s * 0.9, 0, armorMat);
    });
  } else if (xs === 'mon') {
    const tn = c.tint || 0xb44bff;
    [legL, legR].forEach(leg => {
      buildStandardLeg(leg, pn, pn, 0x16161c, 0.105, 0.078, 0.056);
      addKneeAndShin(leg, 0x201d2b, tn, 0.08);
    });
    buildArm(armR, c.sl || c.c, tone, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, c.sl || c.c, tone, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armL, -1, 0x1a1a22, tn);
    addPauldron(armR, 1, 0x1a1a22, tn);
    [-1, 1].forEach(s => {
      S(0.026, s * 0.05, 1.74, -0.115, tn, 1, 0.6, 0.5, tn, visorMat);
      K(0.04, 0.24, 0x1a1a22, s * 0.09, 1.93, -0.02, 0, -s * 0.45, 0, armorMat);
    });
    S(0.032, 0, 1.36, -0.15, tn, 1.5, 2, 0.4, tn, visorMat);
  } else {
    [legL, legR].forEach(leg => {
      buildStandardLeg(leg, pn, pn, 0x1b1b1b, 0.105, 0.078, 0.056);
      addKneeAndShin(leg, 0x252b38, ac, 0.08);
    });
    buildArm(armR, c.sl || c.c, tone, tone, [0.06, -0.24, -0.08], [-0.05, -0.18, -0.28]);
    buildArm(armL, c.sl || c.c, tone, tone, [-0.03, -0.24, -0.14], [0.14, -0.17, -0.44]);
    addPauldron(armL, -1, 0x252b38, ac);
    addPauldron(armR, 1, 0x252b38, ac);
  }

  // Skin-tier visual upgrades across every skin
  if (isEpicTier) {
    addTorus(g, 0.185, 0.015, 0, 1.46, 0, ac, ac, Math.PI / 2, 0, 0, 1, 0.68, 1, visorMat);
    [-1, 1].forEach(s => {
      addBox(g, 0.03, 0.12, 0.03, s * (sh + 0.04), 1.54, 0, ac, ac, 0, 0, -s * 0.35, visorMat);
    });
  } else if (isGoldTier) {
    addTorus(g, 0.19, 0.02, 0, 1.47, 0, 0xffd24a, 0x6a4800, Math.PI / 2, 0, 0, 1, 0.68, 1, armorMat);
    T(0.165, 0.014, 0, 2.04, 0xffd24a, 0xaa7700, armorMat);
  }

  if (c.gl) {
    const gr2 = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 10, 24), M(c.gl, c.gl, visorMat));
    gr2.rotation.x = Math.PI / 2;
    gr2.position.y = 1.28;
    gr2.scale.y = 0.65;
    g.add(gr2);
  }

  if (c.mastered) {
    const aura = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 10, 32), M(0xffd24a, 0xffb800, visorMat));
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.08;
    g.add(aura);
  }

  // Player Accessories
  if (a.h === 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M(0x111111, 0, armorMat));
    m.position.set(0, 1.76, 0.01);
    m.scale.y = 1.1;
    g.add(m);
  }
  if (a.h === 2) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 12), M(c.c, 0, clothMat));
    m.position.y = 2.08;
    g.add(m);
  }
  if (a.h === 3) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.1, 8), M(0xffd700, 0x332200, armorMat));
    m.position.y = 1.9;
    g.add(m);
  }
  if (a.h === 4) T(0.16, 0.015, 0, 2.05, 0xffee88, 0xaa9900, visorMat);
  if (a.h === 5)
    [-0.1, -0.05, 0, 0.05, 0.1].forEach((x, i) =>
      K(0.03, 0.12 + (i % 2 ? 0 : 0.08), 0xffd24a, x, 1.95, -0.02, 0, -x * 3, 0x553300, armorMat)
    );
  if (a.h === 6) {
    const rb = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 22), M(0xff4a8a, 0x701030, visorMat));
    rb.rotation.x = Math.PI / 2;
    rb.position.y = 1.83;
    g.add(rb);
  }

  if (a.b === 1) S(0.2, 0, 1.28, 0.17, 0x4b5320, 1, 1.3, 0.6, 0, clothMat);
  if (a.b === 2) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.95), M(0x7b1fa2, 0, {side: THREE.DoubleSide, ...clothMat}));
    m.position.set(0, 1.05, 0.17);
    m.rotation.x = 0.08;
    g.add(m);
  }
  if (a.b === 3)
    [-1, 1].forEach(s => {
      const m = S(0.3, s * 0.35, 1.35, 0.2, 0xffffff, 0.1, 1.1, 0.55, 0, visorMat);
      m.rotation.z = -s * 0.35;
    });
  if (a.b === 4)
    [-1, 1].forEach(s => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12), M(0x888c94, 0, armorMat));
      m.position.set(s * 0.1, 1.28, 0.17);
      g.add(m);
    });
  if (a.b === 5) {
    const sd = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), M(0x4a8aff, 0x102a5a, armorMat));
    sd.rotation.x = Math.PI / 2;
    sd.position.set(0, 1.1, 0.2);
    g.add(sd);
  }
  if (a.b === 6) {
    L([0.1, 1.4, 0.2], [-0.2, 0.5, 0.25], 0.015, 0.015, 0xcfd8e0, 0, armorMat);
    L([0.1, 1.4, 0.2], [0.14, 1.5, 0.2], 0.03, 0.03, 0x222222, 0, armorMat);
  }

  [legL, legR].forEach(leg => {
    if (a.l === 1) addLimb(leg, [0, -0.91, 0], [0, -0.69, 0], 0.09, 0.085, 0x5b3a1e, 0, clothMat);
    if (a.l === 2) addLimb(leg, [0, -0.81, 0], [0, -0.48, 0], 0.085, 0.075, 0x9aa5b1, 0, armorMat);
    if (a.l === 3) {
      addTorus(leg, 0.068, 0.013, 0, -0.78, 0, 0x00e5ff, 0x00a5bf, Math.PI / 2, 0, 0, 1, 1, 1, visorMat);
      addTorus(leg, 0.078, 0.013, 0, -0.55, 0, 0x00e5ff, 0x00a5bf, Math.PI / 2, 0, 0, 1, 1, 1, visorMat);
    }
    if (a.l === 4) {
      for (let i = 0; i < 3; i++) {
        addSphere(leg, 0.04 - i * 0.008, 0, -0.83, 0.18 + i * 0.12, 0x6af0ff, 1, 1, 2, 0x2090c0, visorMat);
      }
    }
  });

  if (a.s === 1)
    [-1, 1].forEach(s => {
      K(0.05, 0.2, 0xc9ced6, s * 0.27, 1.62, 0, 0, -s * 0.8, 0, armorMat);
      K(0.04, 0.16, 0xc9ced6, s * 0.3, 1.5, 0, 0, -s * 1.2, 0, armorMat);
    });
  if (a.s === 2) [-1, 1].forEach(s => S(0.1, s * 0.26, 1.54, 0, 0x777b84, 1, 0.6, 1.2, 0, armorMat));
  if (a.s === 3) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 10, 18), M(0xff4a8a, 0, clothMat));
    sc.rotation.x = Math.PI / 2;
    sc.position.y = 1.52;
    g.add(sc);
  }

  g.userData.legs = [legL, legR];
  g.userData.arms = [armL, armR];
  if (c.v) g.scale.set(1, 1.12, 1);
  g.userData.bs = c.v ? 1.12 : 1;
  return g;
}
