// camera, track-to target, keyframes, undo stuff
import * as THREE from "three";
import { scene, focus } from "../scene.js";

export const FPS = 30;
const STORE = "carorbit-cine";

export const cam = {
  x: 4,
  y: 1.4,
  z: 3.5,
  roll: 0,
  lens: 30,
  aim: [0, 0.6, 0],
};
export const data = {
  end: 20,
  smooth: true,
  keys: { x: [], y: [], z: [], roll: [], lens: [], aim: [] },
};
export const clips = [];
export const CH = Object.keys(data.keys);
export const snap = (t) => Math.round(t * FPS) / FPS;
export const big = () =>
  focus.box ? Math.max(...focus.box.getSize(new THREE.Vector3()).toArray()) : 4;

export const shotCam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 500);
shotCam.filmGauge = 36;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lines = (points) => {
  const l = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      depthTest: false,
      toneMapped: false,
      fog: false,
    }),
  );
  l.renderOrder = 10;
  l.frustumCulled = false;
  l.layers.set(1);
  return l;
};

// cam outline
const corners = [
  V(-1, -0.56, -1),
  V(1, -0.56, -1),
  V(1, 0.56, -1),
  V(-1, 0.56, -1),
];
const top = [V(-0.5, 0.65, -1), V(0.5, 0.65, -1), V(0, 1.05, -1)];
const camWire = lines([
  ...corners.flatMap((p, i) => [V(0, 0, 0), p, p, corners[(i + 1) % 4]]),
  ...top.flatMap((p, i) => [p, top[(i + 1) % 3]]),
]);
const cross = lines([
  V(-1, 0, 0),
  V(1, 0, 0),
  V(0, -1, 0),
  V(0, 1, 0),
  V(0, 0, -1),
  V(0, 0, 1),
]);
const tether = lines([V(0, 0, 0), V(0, 0, 0)]);
tether.material.color.set(0x666666);

export const rig = new THREE.Group();
rig.add(camWire, cross, tether);
rig.visible = false;
scene.add(rig);

export function highlight(picked) {
  camWire.material.color.set(picked === "cam" ? 0xff4141 : 0xffffff);
  cross.material.color.set(picked === "aim" ? 0xff4141 : 0xffffff);
}

export function applyCam() {
  shotCam.position.set(cam.x, cam.y, cam.z);
  shotCam.lookAt(...cam.aim);
  shotCam.rotateZ(cam.roll);
  shotCam.setFocalLength(cam.lens);

  const d = big() * 0.16;
  const w = (d * 18) / cam.lens;
  camWire.position.copy(shotCam.position);
  camWire.quaternion.copy(shotCam.quaternion);
  camWire.scale.set(w, w, d);
  cross.position.fromArray(cam.aim);
  cross.scale.setScalar(big() * 0.14);
  const p = tether.geometry.attributes.position;
  p.setXYZ(0, cam.x, cam.y, cam.z);
  p.setXYZ(1, ...cam.aim);
  p.needsUpdate = true;
}

export function setKey(c, t) {
  const v = c === "aim" ? [...cam.aim] : cam[c];
  const list = data.keys[c];
  const old = list.find((k) => Math.abs(k.t - t) < 0.5 / FPS);
  if (old) old.v = v;
  else list.push({ t, v });
  list.sort((a, b) => a.t - b.t);
}

function valueAt(list, t) {
  const i = list.findIndex((k) => k.t > t);
  if (i === 0) return list[0].v;
  if (i < 0) return list.at(-1).v;
  const [p, a, b, n] = [list[i - 2], list[i - 1], list[i], list[i + 1]];
  const dt = b.t - a.t || 1;
  const s = (t - a.t) / dt;
  const s2 = s * s;
  const s3 = s2 * s;
  const mix = (x0, x1, xp, xn) => {
    if (!data.smooth) return x0 + (x1 - x0) * s;
    const m0 = p ? (x1 - xp) / (b.t - p.t) : 0;
    const m1 = n ? (xn - x0) / (n.t - a.t) : 0;
    return (
      (2 * s3 - 3 * s2 + 1) * x0 +
      (s3 - 2 * s2 + s) * dt * m0 +
      (3 * s2 - 2 * s3) * x1 +
      (s3 - s2) * dt * m1
    );
  };
  return Array.isArray(a.v)
    ? a.v.map((x, j) => mix(x, b.v[j], p?.v[j], n?.v[j]))
    : mix(a.v, b.v, p?.v, n?.v);
}

export function evaluate(t) {
  CH.forEach((c) => {
    if (!data.keys[c].length) return;
    const v = valueAt(data.keys[c], t);
    cam[c] = Array.isArray(v) ? [...v] : v;
  });
  applyCam();
}

export function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ cam, data }));
  } catch (e) {}
}

export function load() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE));
    Object.assign(cam, o.cam);
    Object.assign(data, o.data);
    return true;
  } catch (e) {
    return false;
  }
}

// undo / redo
const past = [];
const future = [];
const shot = () => ({
  json: JSON.stringify({ cam, data }),
  clips: clips.map((c) => ({ ...c })),
});

export function mark() {
  past.push(shot());
  if (past.length > 60) past.shift();
  future.length = 0;
}

export function undo(redo) {
  const s = (redo ? future : past).pop();
  if (!s) return;
  (redo ? past : future).push(shot());
  const o = JSON.parse(s.json);
  Object.assign(cam, o.cam);
  Object.assign(data, o.data);
  clips.splice(0, clips.length, ...s.clips);
  applyCam();
  save();
}

// first camera spot
export function home() {
  const s = big();
  Object.assign(cam, {
    x: s * 0.8,
    y: s * 0.25,
    z: s * 0.7,
    aim: [0, s * 0.12, 0],
  });
}

// "make for me daddy"
export function autoShot() {
  mark();
  const s = big();
  const start = Math.random() * 6.28;
  CH.forEach((c) => (data.keys[c] = []));
  for (let i = 0; i <= 6; i++) {
    const a = start + i * (0.6 + Math.random() * 0.4);
    const r = s * (0.8 + Math.random() * 0.5);
    Object.assign(cam, {
      x: Math.sin(a) * r,
      y: s * (0.08 + Math.random() * 0.3),
      z: Math.cos(a) * r,
      roll: (Math.random() - 0.5) * 0.2,
      lens: 26 + Math.random() * 30,
      aim: [0, s * 0.12, 0],
    });
    CH.forEach((c) => setKey(c, snap((data.end * i) / 6)));
  }
}
