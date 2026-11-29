import * as THREE from 'three';
import {CrystalPointDef, BridgeDef} from './mazeanMaps';
import {CrystalServerState} from './multiplayerClient';

export interface BoltObj {
  m: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  dmg: number;
  col: number;
  pierce: number;
  fromPlayer: boolean;
  hitSet: Set<object>;
}

export interface ArcTurretObj {
  m: THREE.Group;
  pos: THREE.Vector3;
  life: number;
  cd: number;
  team: 'void' | 'nova' | 'ffa';
  dmg: number;
}

export interface GravityMineObj {
  m: THREE.Group;
  pos: THREE.Vector3;
  life: number;
  triggered: boolean;
  team: 'void' | 'nova' | 'ffa';
  radius: number;
}

export interface CrystalMeshNode {
  def: CrystalPointDef;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  state: CrystalServerState;
}

export interface BridgeMeshNode {
  def: BridgeDef;
  mesh: THREE.Mesh;
  unlocked: boolean;
}

export function createBoltMesh(col: number, isArrow = false): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.024, isArrow ? 0.88 : 0.68, 6),
    new THREE.MeshBasicMaterial({color: col})
  );
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.052, 0.16, 6),
    new THREE.MeshBasicMaterial({color: 0xffffff})
  );
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = isArrow ? -0.48 : -0.38;
  g.add(tip);

  const fletch = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.015, 0.14),
    new THREE.MeshBasicMaterial({color: col})
  );
  fletch.position.z = isArrow ? 0.36 : 0.28;
  g.add(fletch);
  return g;
}

export function createArcTurretMesh(accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 0.22, 8),
    new THREE.MeshStandardMaterial({color: 0x262e42, metalness: 0.6, roughness: 0.35})
  );
  base.position.y = 0.11;
  g.add(base);

  const pylon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.48, 8),
    new THREE.MeshStandardMaterial({color: 0x3b4863, metalness: 0.55})
  );
  pylon.position.y = 0.44;
  g.add(pylon);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.44),
    new THREE.MeshStandardMaterial({color: 0x1b2234, emissive: accentHex, emissiveIntensity: 0.45})
  );
  head.position.y = 0.72;
  g.add(head);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshBasicMaterial({color: accentHex})
  );
  core.position.set(0, 0.74, -0.22);
  g.add(core);
  g.userData.head = head;
  return g;
}

export function createGravityMineMesh(accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.44, 0.12, 12),
    new THREE.MeshStandardMaterial({color: 0x1d2236, metalness: 0.65})
  );
  disc.position.y = 0.06;
  g.add(disc);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    new THREE.MeshBasicMaterial({color: accentHex})
  );
  orb.position.y = 0.18;
  g.add(orb);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.9, 24),
    new THREE.MeshBasicMaterial({color: accentHex, transparent: true, opacity: 0.35, side: THREE.DoubleSide})
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  return g;
}

export function createCrystalNode(
  def: CrystalPointDef,
  initial: CrystalServerState
): CrystalMeshNode {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.8, 0.24, 8),
    new THREE.MeshStandardMaterial({color: 0x1a2234, metalness: 0.5, roughness: 0.4})
  );
  base.position.y = 0.12;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.05, 32),
    new THREE.MeshBasicMaterial({color: 0x6af0ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide})
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 0),
    new THREE.MeshStandardMaterial({
      color: initial.gold ? 0xffd24a : 0x6af0ff,
      emissive: initial.gold ? 0xaa6a00 : 0x105570,
      roughness: 0.18,
      metalness: 0.35,
    })
  );
  crystal.scale.set(0.85, 1.55, 0.85);
  crystal.position.y = 1.65;
  group.add(crystal);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.35, 14, 10, 1, true),
    new THREE.MeshBasicMaterial({color: 0x6af0ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide})
  );
  beam.position.y = 7.2;
  group.add(beam);

  return {def, group, crystal, ring, beam, state: initial};
}

export function updateCrystalVisual(node: CrystalMeshNode, timeSec: number, visibleInMode = true) {
  const st = node.state;
  node.group.visible = visibleInMode && st.active;
  if (!node.group.visible) return;

  node.crystal.rotation.y = timeSec * 1.4;
  node.crystal.position.y = 1.65 + Math.sin(timeSec * 2.5 + node.def.x) * 0.22;

  const col = st.gold
    ? 0xffd24a
    : st.owner === 'nova'
      ? 0x22e6d8
      : st.owner === 'void'
        ? 0xb47bff
        : 0x8fa4c8;
  const em = st.gold
    ? 0x996600
    : st.owner === 'nova'
      ? 0x0b756d
      : st.owner === 'void'
        ? 0x5c22b8
        : 0x223355;

  const cm = node.crystal.material as THREE.MeshStandardMaterial;
  cm.color.setHex(col);
  cm.emissive.setHex(em);
  (node.ring.material as THREE.MeshBasicMaterial).color.setHex(col);
  (node.beam.material as THREE.MeshBasicMaterial).color.setHex(col);
  (node.beam.material as THREE.MeshBasicMaterial).opacity = st.owner === 'neutral' ? 0.1 : 0.22;
}

export function createBridgeNode(def: BridgeDef): BridgeMeshNode {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(def.w, 0.18, def.d),
    new THREE.MeshStandardMaterial({
      color: 0x3be8ff,
      emissive: 0x105570,
      transparent: true,
      opacity: 0.18,
      roughness: 0.25,
    })
  );
  mesh.position.set(def.x, def.y, def.z);
  return {def, mesh, unlocked: false};
}
