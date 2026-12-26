// camera view / editor view
import * as THREE from "three";
import { renderer, scene, composer, camera, mbAmount } from "../scene.js";
import { getCurrentCar } from "../car-core/car.js";
import { shotCam, rig } from "./rig.js";

const [renderPass, fx] = composer.passes;
const viewProj = new THREE.Matrix4();
const prev = new THREE.Matrix4();
const black = new THREE.Color(0x000000);
let last = performance.now();
let hasPrev = false;

export function renderFx(w, h) {
  if (composer._width !== w || composer._height !== h) {
    composer.setSize(w, h);
    hasPrev = false;
  }
  const now = performance.now();
  const dt = Math.min(Math.max((now - last) / 1000, 1 / 240), 1 / 20);
  last = now;

  shotCam.updateMatrixWorld();
  viewProj.multiplyMatrices(
    shotCam.projectionMatrix,
    shotCam.matrixWorldInverse,
  );
  if (!hasPrev) prev.copy(viewProj);
  const diff = viewProj.elements.reduce(
    (sum, v, i) => sum + Math.abs(v - prev.elements[i]),
    0,
  );

  const u = fx.uniforms;
  u.uPrevViewProj.value.copy(prev);
  u.uInvViewProj.value.copy(viewProj).invert();
  u.uProj.value.copy(shotCam.projectionMatrix);
  u.uInvProj.value.copy(shotCam.projectionMatrixInverse);
  u.uNear.value = shotCam.near;
  u.uFar.value = shotCam.far;
  u.uStrength.value = diff > 5e-4 ? mbAmount / 75 / dt : 0;
  prev.copy(viewProj);
  hasPrev = true;

  renderPass.camera = shotCam;
  composer.render();
  renderPass.camera = camera;
}

export function renderEditor() {
  let top = getCurrentCar();
  while (top?.parent && top.parent !== scene) top = top.parent;

  const hidden = scene.children.filter(
    (o) => o.visible && o !== top && o !== rig && !o.isLight,
  );
  hidden.forEach((o) => (o.visible = false));

  const { background, fog } = scene;
  const range = fog && [fog.near, fog.far];
  scene.background = black;
  if (fog) [fog.near, fog.far] = [1e7, 2e7];

  renderer.render(scene, camera);

  scene.background = background;
  if (fog) [fog.near, fog.far] = range;
  hidden.forEach((o) => (o.visible = true));
}

export function restoreFx() {
  composer.setSize(innerWidth, innerHeight);
  hasPrev = false;
}
