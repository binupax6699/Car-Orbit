import * as THREE from "three";

// dot ceiling light
const DOT_POWER = 30;
const DOT_VIEW_POWER = 3;
const DOT_RADIUS = 0.07;
const DOT_STEP = 1.5;
const DOT_COUNT = 25;
const DOT_HEIGHT = 6;
const STAR_SHARE = 1;
const ENV_FPS = matchMedia("(pointer: coarse)").matches ? 9 : 10;

function buildDots(material) {
  const mesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(DOT_RADIUS, 12),
    material,
    DOT_COUNT * DOT_COUNT,
  );
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const half = (DOT_COUNT - 1) / 2;

  let i = 0;
  for (let x = 0; x < DOT_COUNT; x++) {
    for (let y = 0; y < DOT_COUNT; y++) {
      dummy.position.set((x - half) * DOT_STEP, (y - half) * DOT_STEP, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    }
  }

  const white = new THREE.Color(1, 1, 1);
  for (let k = 0; k < DOT_COUNT * DOT_COUNT; k++) mesh.setColorAt(k, white);

  const holder = new THREE.Group();
  holder.rotation.x = Math.PI / 2;
  holder.position.y = DOT_HEIGHT;
  holder.add(mesh);
  return { holder, mesh };
}

export function makeScene3() {
  const envMat = new THREE.MeshBasicMaterial();
  const viewMat = new THREE.MeshBasicMaterial();
  const env = new THREE.Scene();
  const envDots = buildDots(envMat);
  const viewDots = buildDots(viewMat);
  env.add(envDots.holder);

  // twinkle state
  const N = DOT_COUNT * DOT_COUNT;
  const star = Array.from({ length: N }, () => Math.random() < STAR_SHARE);
  const level = new Float32Array(N).fill(1);
  const goal = new Float32Array(N).fill(1);
  const timer = Float32Array.from({ length: N }, () => Math.random() * 0.6);
  const c = new THREE.Color();
  let envClock = 0;

  return {
    group: viewDots.holder,
    env,
    floor: true,
    platform: true,
    background: new THREE.Color(0x000000),
    fog: { near: 1e6, far: 2e6 },
    update(color, k) {
      envMat.color.copy(color).multiplyScalar(DOT_POWER * k);
      viewMat.color.copy(color).multiplyScalar(DOT_VIEW_POWER * k);
    },

    // random stars tweaking
    tick(dt) {
      for (let i = 0; i < N; i++) {
        if (!star[i]) continue;
        timer[i] -= dt;
        if (timer[i] <= 0) {
          goal[i] = Math.random() < 0.5 ? 1 : 0.05;
          timer[i] = 0.05 + Math.random() * 0.5;
        }
        level[i] += (goal[i] - level[i]) * Math.min(dt * 40, 1);
        c.setScalar(level[i]);
        viewDots.mesh.setColorAt(i, c);
        envDots.mesh.setColorAt(i, c);
      }
      viewDots.mesh.instanceColor.needsUpdate = true;
      envDots.mesh.instanceColor.needsUpdate = true;

      envClock += dt;
      if (ENV_FPS > 0 && envClock >= 1 / ENV_FPS) {
        envClock = 0;
        return true;
      }
      return false;
    },
  };
}