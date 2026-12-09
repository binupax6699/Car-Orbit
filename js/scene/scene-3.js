import * as THREE from "three";

// dot ceiling light
const DOT_POWER = 30;
const DOT_VIEW_POWER = 3;
const DOT_RADIUS = 0.07;
const DOT_STEP = 1.5;
const DOT_COUNT = 25;
const DOT_HEIGHT = 6;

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

  const holder = new THREE.Group();
  holder.rotation.x = Math.PI / 2;
  holder.position.y = DOT_HEIGHT;
  holder.add(mesh);
  return holder;
}

export function makeScene3() {
  const envMat = new THREE.MeshBasicMaterial();
  const viewMat = new THREE.MeshBasicMaterial();
  const env = new THREE.Scene();
  env.add(buildDots(envMat));

  return {
    group: buildDots(viewMat),
    env,
    floor: true,
    platform: true,
    background: new THREE.Color(0x000000),
    fog: { near: 1e6, far: 2e6 },
    update(color, k) {
      envMat.color.copy(color).multiplyScalar(DOT_POWER * k);
      viewMat.color.copy(color).multiplyScalar(DOT_VIEW_POWER * k);
    },
  };
}