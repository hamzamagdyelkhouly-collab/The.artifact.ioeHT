import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildHeroAvatar, AccState, AvatarCharSpec} from './avatarBuilder';

export interface SkinPreviewController {
  mount: (container: HTMLElement) => void;
  setSpec: (spec: AvatarCharSpec, acc: AccState, colorIdx?: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
}

const isSoftwareWebGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export function createSkinPreviewController(): SkinPreviewController {
  let host: HTMLElement | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let avatar: THREE.Group | null = null;
  let groundRing: THREE.Mesh | null = null;
  let rafId = 0;
  let active = false;
  let dragging = false;
  let lastX = 0;
  let targetYaw = 0.38;
  let currentYaw = 0.38;
  let lastTick = performance.now();

  const disposeObj = (obj: THREE.Object3D | null) => {
    if (!obj) return;
    obj.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach(mat => mat.dispose());
        else m.material.dispose();
      }
    });
  };

  const ensureInit = (container: HTMLElement) => {
    if (renderer && host === container) return;
    if (renderer && host && host !== container) {
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      container.appendChild(renderer.domElement);
      host = container;
      resize();
      return;
    }

    host = container;
    scene = new THREE.Scene();

    const w = Math.max(240, container.clientWidth || 300);
    const h = Math.max(220, container.clientHeight || 250);
    camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 30);
    camera.position.set(0, 1.38, 3.15);
    camera.lookAt(0, 1.05, 0);

    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareWebGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareWebGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xc2dcff, 0x1a2238, 1.05);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4e6, 1.35);
    key.position.set(2.5, 4.2, 3.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6af0ff, 0.95);
    rim.position.set(-2.8, 2.4, -2.5);
    scene.add(rim);

    groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.72, 36),
      new THREE.MeshBasicMaterial({color: 0x6af0ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide})
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.02;
    scene.add(groundRing);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 32),
      new THREE.MeshStandardMaterial({color: 0x111728, roughness: 0.35, metalness: 0.65})
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    scene.add(disc);

    container.appendChild(renderer.domElement);

    container.onpointerdown = e => {
      e.stopPropagation();
      dragging = true;
      lastX = e.clientX;
    };
    container.onpointermove = e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYaw += dx * 0.014;
    };
    const endDrag = () => {
      dragging = false;
    };
    container.onpointerup = endDrag;
    container.onpointerleave = endDrag;
    container.onpointercancel = endDrag;
  };

  const resize = () => {
    if (!host || !renderer || !camera) return;
    const w = Math.max(220, host.clientWidth || 300);
    const h = Math.max(220, host.clientHeight || 250);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  const afterDraw = (cb: () => void) => {
    if (!renderer) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!active) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        rafId = window.setTimeout(cb, 80);
      }
    };
    rafId = window.setTimeout(poll, 5);
  };

  const tick = () => {
    if (!active || !renderer || !scene || !camera) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTick) / 1000);
    lastTick = now;

    if (!dragging) {
      targetYaw += dt * 0.65;
    }
    currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 10, dt);

    if (avatar) {
      avatar.rotation.y = currentYaw;
      avatar.position.y = Math.sin(now * 0.0024) * 0.025;
      const cape = avatar.userData.cape as THREE.Object3D | undefined;
      if (cape) cape.rotation.x = 0.14 + Math.sin(now * 0.0035) * 0.06;
      const tail = avatar.userData.tail as THREE.Object3D | undefined;
      if (tail) tail.rotation.y = Math.sin(now * 0.0035) * 0.28;
    }

    renderer.render(scene, camera);
    if (isSoftwareWebGl) afterDraw(tick);
    else rafId = requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    cancelAnimationFrame(rafId);
    clearTimeout(rafId);
    rafId = 0;
  };

  return {
    mount(container: HTMLElement) {
      ensureInit(container);
      resize();
    },
    setSpec(spec: AvatarCharSpec, acc: AccState, colorIdx = 0) {
      if (!scene) return;
      if (avatar) {
        scene.remove(avatar);
        disposeObj(avatar);
        avatar = null;
      }
      avatar = buildHeroAvatar(spec, acc, colorIdx);
      avatar.rotation.y = currentYaw;
      scene.add(avatar);
      if (groundRing) {
        (groundRing.material as THREE.MeshBasicMaterial).color.setHex(spec.ac ?? 0x6af0ff);
      }
    },
    setActive(on: boolean) {
      if (active === on) return;
      active = on;
      stopLoop();
      if (active) {
        lastTick = performance.now();
        tick();
      }
    },
    dispose() {
      active = false;
      stopLoop();
      if (avatar && scene) {
        scene.remove(avatar);
        disposeObj(avatar);
        avatar = null;
      }
      if (scene) {
        if (scene.environment) scene.environment.dispose();
        disposeObj(scene);
        scene = null;
      }
      if (renderer) {
        if (renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        renderer.dispose();
        renderer = null;
      }
      camera = null;
      host = null;
    },
  };
}
