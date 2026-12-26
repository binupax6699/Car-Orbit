// cinematic section
import * as THREE from "three";
import {
  renderer,
  camera,
  controls,
  centerCar_on,
  setCenterCar,
} from "../scene.js";
import { COLORS } from "../glow-colors/colors.js";
import * as R from "./rig.js";
import { addAudio, playAudio, stopAudio, cut } from "./audio.js";
import { tl, draw, remove, clock } from "./timeline.js";
import { showing, openShow, closeShow, fillSliders } from "./extras.js";
import { renderFx, renderEditor, restoreFx } from "./post.js";
import "./share.js";

const { cam, data, clips, CH, FPS } = R;
const root = document.querySelector(".cine");
const $ = (s) => root.querySelector(s);
const pov = $(".cine-shot canvas");
const pctx = pov.getContext("2d");
const hint = $(".cine-hint");
const HINT = hint.textContent;

let on = false;
let ready = false;
let playing = false;
let autoKey = false;
let from = 0;
let began = 0;
let mode = null; // "g" move, "r" roll
let axis = null;
let picked = "cam";
let before = "";
let saved = null;
let frame = 0;
const held = new Set();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();

// axes
const AXIS = { X: [0, "x", 1], Y: [2, "z", -1], Z: [1, "y", 1] };

const near = (k) => Math.abs(k.t - tl.time) < 0.5 / FPS;
const onKey = (list = CH) => list.some((c) => data.keys[c].some(near));

function read(p) {
  if (p === "lens") return cam.lens;
  if (p === "roll") return (cam.roll * 180) / Math.PI;
  const [i, k, sign] = AXIS[p.at(-1)];
  return sign * (p[0] === "a" ? cam.aim[i] : cam[k]);
}

function write(p, v) {
  if (p === "lens") cam.lens = Math.min(Math.max(v, 8), 200);
  else if (p === "roll") cam.roll = (v * Math.PI) / 180;
  else {
    const [i, k, sign] = AXIS[p.at(-1)];
    if (p[0] === "a") cam.aim[i] = v * sign;
    else cam[k] = v * sign;
  }
}

const channel = (p) =>
  p === "lens" || p === "roll" ? p : p[0] === "a" ? "aim" : AXIS[p][1];

// show the values in the panel thing
function fields() {
  root.querySelectorAll("[data-p]").forEach((i) => {
    if (document.activeElement !== i || i.type === "range")
      i.value = +read(i.dataset.p).toFixed(2);
  });
  const end = $("[data-end]");
  if (document.activeElement !== end) end.value = data.end;
  $(".cine-now").textContent = clock(tl.time);
  $("[data-a=smooth]").classList.toggle("on", data.smooth);
  $("[data-a=key]").classList.toggle("on", onKey());
  $("[data-a=lenskey]").classList.toggle("on", onKey(["lens"]));
  fillSliders();
}

function commit(chs) {
  if (autoKey || (!playing && onKey()))
    chs.forEach((c) => R.setKey(c, tl.time));
  R.save();
}

function start() {
  from = tl.time;
  began = performance.now();
  playAudio(from);
}

function setPlaying(v) {
  playing = v;
  root.classList.toggle("playing", v);
  if (!v) return stopAudio();
  if (tl.time >= data.end) tl.time = 0;
  start();
}

function seek(t) {
  tl.time = Math.min(Math.max(R.snap(t), 0), data.end);
  R.evaluate(tl.time);
  fields();
  if (playing) start();
}
tl.seek = seek;
tl.picked = () => {
  $("[data-vol]").value = tl.clip?.vol ?? 1;
  fillSliders();
};

function insertKey() {
  R.mark();
  if (onKey())
    CH.forEach((c) => (data.keys[c] = data.keys[c].filter((k) => !near(k))));
  else CH.forEach((c) => R.setKey(c, tl.time));
  tl.sel.clear();
  R.save();
  fields();
}

function jump(dir) {
  const all = CH.flatMap((c) => data.keys[c].map((k) => k.t)).sort(
    (a, b) => a - b,
  );
  const t =
    dir > 0
      ? all.find((t) => t > tl.time + 0.001)
      : all.findLast((t) => t < tl.time - 0.001);
  seek(t ?? (dir > 0 ? data.end : 0));
}

function history(redo) {
  R.undo(redo);
  tl.sel.clear();
  tl.clip = null;
  fields();
}

const actions = {
  prev: () => jump(-1),
  next: () => jump(1),
  play: () => setPlaying(!playing),
  key: insertKey,
  lenskey: () => {
    R.mark();
    R.setKey("lens", tl.time);
  },
  auto: (b) => b.classList.toggle("on", (autoKey = !autoKey)),
  smooth: () => {
    R.mark();
    data.smooth = !data.smooth;
    seek(tl.time);
  },
  del: () => {
    if (tl.sel.size || tl.clip) remove();
    else if (onKey()) {
      R.mark();
      CH.forEach((c) => (data.keys[c] = data.keys[c].filter((k) => !near(k))));
    }
    seek(tl.time);
  },
  show: () => openShow(seek, setPlaying),
  snap: (b) => b.classList.toggle("on", (tl.snap = !tl.snap)),
  cut: () => {
    R.mark();
    (tl.clip ? [tl.clip] : [...clips]).forEach((c) => cut(c, tl.time));
    if (playing) start();
  },
  undo: () => history(false),
  redo: () => history(true),
  view: () => root.classList.toggle("full"),
  make: () => {
    R.autoShot();
    tl.sel.clear();
    tl.zoom = tl.scroll = 0;
    seek(0);
    setPlaying(true);
  },
  add: () => $("input[type=file]").click(),
  settings: () => document.getElementById("settings-btn").click(),
};

root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  actions[b.dataset.a](b);
  fields();
  R.save();
  b.blur();
});

root.querySelectorAll("[data-p]").forEach((i) => {
  i.addEventListener("focus", R.mark);
  i.addEventListener("input", () => {
    if (i.value === "" || isNaN(+i.value)) return;
    write(i.dataset.p, +i.value);
    R.applyCam();
    commit([channel(i.dataset.p)]);
    fields();
  });
});

$("[data-end]").addEventListener("change", (e) => {
  data.end = Math.max(1, +e.target.value || 20);
  tl.zoom = tl.scroll = 0;
  seek(tl.time);
  R.save();
});

$("[data-vol]").addEventListener("input", (e) => {
  (tl.clip ? [tl.clip] : clips).forEach((c) => (c.vol = +e.target.value));
  if (playing) {
    tl.time = from + (performance.now() - began) / 1000;
    start();
  }
});

$("input[type=file]").addEventListener("change", async (e) => {
  R.mark();
  for (const file of e.target.files) {
    try {
      await addAudio(file);
    } catch (err) {
      alert("Could not read " + file.name);
    }
  }
  e.target.value = "";
  tl.zoom = tl.scroll = 0;
  fields();
});

// text stands in until your icon file exists
root.querySelectorAll("img[data-alt]").forEach((img) => {
  const swap = () => {
    const s = document.createElement("span");
    s.className = img.className;
    s.textContent = img.dataset.alt;
    img.replaceWith(s);
  };
  if (img.complete && !img.naturalWidth) swap();
  else img.addEventListener("error", swap);
});

// rainbow play button
$(".cine-play").style.backgroundImage =
  `linear-gradient(90deg, ${[...COLORS, COLORS[0]].join()})`;

function select(name) {
  picked = name;
  R.highlight(name);
}

// G and R
function startMode(m) {
  R.mark();
  mode = m;
  axis = null;
  before = JSON.stringify(cam);
  controls.enabled = false;
  hint.textContent =
    m === "g"
      ? "Move: X Y Z lock, click to keep, Esc cancels"
      : "Roll: move the mouse, click to keep, Esc cancels";
}

function endMode(keep) {
  const chs =
    mode === "r" ? ["roll"] : picked === "aim" ? ["aim"] : ["x", "y", "z"];
  mode = null;
  controls.enabled = true;
  hint.textContent = HINT;
  if (keep) commit(chs);
  else Object.assign(cam, JSON.parse(before));
  R.applyCam();
  fields();
}

window.addEventListener("pointermove", (e) => {
  if (!mode) return;
  if (mode === "r") cam.roll += e.movementX * 0.005;
  else {
    if (picked === "aim") v1.fromArray(cam.aim);
    else v1.set(cam.x, cam.y, cam.z);
    const k =
      (2 *
        camera.position.distanceTo(v1) *
        Math.tan((camera.fov * Math.PI) / 360)) /
      innerHeight;
    const move = new THREE.Vector3()
      .setFromMatrixColumn(camera.matrixWorld, 0)
      .multiplyScalar(e.movementX * k)
      .add(
        v2
          .setFromMatrixColumn(camera.matrixWorld, 1)
          .multiplyScalar(-e.movementY * k),
      );
    if (axis) {
      const a = AXIS[axis.toUpperCase()][1];
      const only = move[a];
      move.set(0, 0, 0)[a] = only;
    }
    v1.add(move);
    if (picked === "aim") cam.aim = v1.toArray();
    else [cam.x, cam.y, cam.z] = v1.toArray();
  }
  R.applyCam();
  fields();
});

window.addEventListener(
  "pointerdown",
  (e) => {
    if (!mode) return;
    e.preventDefault();
    e.stopPropagation();
    endMode(e.button !== 2);
  },
  true,
);

// click the camera or the cross to select it
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (!on) return;
  const r = renderer.domElement.getBoundingClientRect();
  const dist = (v) => {
    v.project(camera);
    return Math.hypot(
      r.left + ((v.x + 1) / 2) * r.width - e.clientX,
      r.top + ((1 - v.y) / 2) * r.height - e.clientY,
    );
  };
  const a = dist(v1.set(cam.x, cam.y, cam.z));
  const b = dist(v2.fromArray(cam.aim));
  if (Math.min(a, b) < 40) select(a < b ? "cam" : "aim");
});

// keys capture
window.addEventListener(
  "keydown",
  (e) => {
    if (!on || e.target.matches("input[type=number], input[type=text]")) return;
    if (document.getElementById("settings").classList.contains("open")) return;
    const k = e.key.toLowerCase();

    if (e.ctrlKey || e.metaKey) {
      if (k === "z") history(e.shiftKey);
      else if (e.code === "Backquote") actions.view();
      else return;
    } else if (mode) {
      if (k === "x" || k === "y" || k === "z") axis = axis === k ? null : k;
      else if (k === "enter") endMode(true);
      else if (k === "escape") endMode(false);
    } else if (k.length === 1 && "wasdqe".includes(k)) {
      if (!held.size) R.mark();
      held.add(k);
    } else if (k === " ") actions.play();
    else if (k === "g" || k === "r") startMode(k);
    else if (k === "i") insertKey();
    else if (k === "x" || k === "delete") actions.del();
    else if (k === "k") actions.cut();
    else if (k === "0" || k === "'" || e.code === "Backquote") actions.view();
    else if (k === "escape") root.classList.remove("full");
    else if (k === "arrowleft") seek(e.shiftKey ? 0 : tl.time - 1 / FPS);
    else if (k === "arrowright")
      seek(e.shiftKey ? data.end : tl.time + 1 / FPS);
    else return;

    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true,
);

window.addEventListener("keyup", (e) => {
  if (held.delete(e.key.toLowerCase()) && !held.size) commit(["x", "y", "z"]);
});
window.addEventListener("blur", () => held.clear());

function enter() {
  saved = {
    rotate: controls.autoRotate,
    center: centerCar_on,
    position: camera.position.clone(),
    target: controls.target.clone(),
  };
  setCenterCar(false);
  const s = R.big();
  camera.position.set(-s * 1.2, s * 0.6, s * 1.1);
  camera.layers.enable(1);
  R.rig.visible = true;
  if (!ready && !R.load()) R.home();
  ready = true;
  select("cam");
  R.applyCam();
  fields();
}

function leave() {
  setPlaying(false);
  if (mode) endMode(false);
  held.clear();
  root.classList.remove("full");
  controls.autoRotate = saved.rotate;
  setCenterCar(saved.center);
  camera.position.copy(saved.position);
  controls.target.copy(saved.target);
  camera.layers.disable(1);
  R.rig.visible = false;
  restoreFx();
}

window.addEventListener("sectionchange", (e) => {
  const next = e.detail === "cinematic";
  document.body.classList.toggle("section-cinematic", next);
  if (next && !on) enter();
  else if (!next && on) leave();
  on = next;
});

// WASD move, Q up, E down
function fly(dt) {
  const s = R.big() * 0.45 * dt;
  const f = v1.set(cam.aim[0] - cam.x, 0, cam.aim[2] - cam.z).normalize();
  const go = held.has("w") - held.has("s");
  const side = held.has("d") - held.has("a");
  cam.x += (f.x * go - f.z * side) * s;
  cam.z += (f.z * go + f.x * side) * s;
  cam.y += (held.has("q") - held.has("e")) * s;
  R.applyCam();
  fields();
}

// draw the camera view, before the main render
function renderShot() {
  const w = pov.clientWidth;
  const h = Math.round((w * 9) / 16);
  if (!w) return;
  const ratio = renderer.getPixelRatio();
  const pw = Math.floor(w * ratio);
  const ph = Math.floor(h * ratio);
  if (pov.width !== pw || pov.height !== ph) {
    pov.width = pw;
    pov.height = ph;
  }
  const src = renderer.domElement;
  renderer.setViewport(0, 0, w, h);
  renderFx(w, h);
  pctx.drawImage(src, 0, src.height - ph, pw, ph, 0, 0, pw, ph);
  renderer.setViewport(0, 0, src.clientWidth, src.clientHeight);
}

export function updateCinematic(dt) {
  if (!on) return;
  controls.autoRotate = false;
  if (playing) {
    const t = from + (performance.now() - began) / 1000;
    tl.time = Math.min(t, data.end);
    R.evaluate(tl.time);
    fields();
    if (t >= data.end) {
      setPlaying(false);
      if (showing) closeShow();
    }
  }
  if (held.size) fly(dt);
  draw();
  if (showing || playing || ++frame % 2) renderShot();
  if (!showing) renderEditor();
  return true;
}
