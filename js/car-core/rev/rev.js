import * as THREE from "three";

import { getCarId, getCurrentCar } from "../car.js";
import { camera, focus } from "../../scene.js";
import { loadEngine, createEngine, setSpatial } from "../engine/engine-sound.js";

import ChironPurSport from "../cars/bugatti-chiron-pur-sport.js";
import ChironSuperSport from "../cars/bugatti-chiron-super-sport.js";
import Brouillard from "../cars/bugatti-brouillard.js";
import LaFerrari from "../cars/ferrari-laferrari.js";
import Revuelto from "../cars/lamborghini-revuelto.js";
import Speedtail from "../cars/mclaren-speedtail.js";
import Jesko from "../cars/koenigsegg-jesko.js";

// car iD from cars.js -> engine file
const CARS = {
  "bugatti-chiron-pur-sport": ChironPurSport,
  "bugatti-chiron-super-sport": ChironSuperSport,
  "bugatti-brouillard": Brouillard,
  "ferrari-laferrari": LaFerrari,
  "lamborghini-revuelto": Revuelto,
  "mclaren-speedtail": Speedtail,
  "koenigsegg-jesko": Jesko,
};

const HOLD_MS = 800;
const MSG_MS = 3000;
const POP_CHANCE = 0.30;

// gauge geometry
const W = 507;
const H = 62;
const ARC_LEFT = 78;
const ARC_RIGHT = 429;
const ARC_TOP = 25;
const ARC_CONTROL_Y = 67;
const TICK_COUNT = 144;
const REDZONE = 0.9;

const RED = "#ff3b3b";
const WHITE = "#ffffff";
const UNLIT = "rgba(255, 255, 255, 0.22)";

const $ = (id) => document.getElementById(id);
const root = $("rev");
const revBtn = $("rev-btn");
const tach = root.querySelector(".rev-tach");
const canvas = root.querySelector(".rev-canvas");
const ctx = canvas.getContext("2d");
const hpEl = root.querySelector(".rev-hp");
const rpmEl = root.querySelector(".rev-rpm");
const engineBtn = root.querySelector(".rev-engine");
const gasBtn = root.querySelector(".rev-gas");
const msg = root.querySelector(".rev-msg");

let open = false;
let state = "off";
let spec = null;
let rpm = 0;
let gasOn = false;
let prevGas = false;
let lockT = 0;

let holdT = 0;
let crankT = 0;
let msgT = 0;

let idleNow = 0;
let idleGoal = 0;
let idleT = 0;

let limitGoal = 0;
let limitT = 0;

let engine = null;
let soundNode = null;
let warnedNode = false;

const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

const dpr = Math.min(window.devicePixelRatio || 1, 2);
let scale = 1;

function fitGauge() {
  scale = Math.min(1, (window.innerWidth - 24) / W);
  tach.style.width = W * scale + "px";
  tach.style.height = H * scale + "px";
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
fitGauge();
window.addEventListener("resize", fitGauge);

function warn() {
  msg.classList.add("show");
  clearTimeout(msgT);
  msgT = setTimeout(() => msg.classList.remove("show"), MSG_MS);
}

function setStateClass() {
  document.body.classList.toggle("rev-running", state !== "off");
  document.body.classList.toggle("rev-go", state === "running");
  engineBtn.classList.toggle("running", state !== "off");
}

function setOpen(v) {
  open = v;
  document.body.classList.toggle("rev-on", v);
  revBtn.classList.toggle("is-open", v);

  if (v) {
    loadCar();
    if (!spec) warn();
  } else {
    stopEngine();
  }
}

// load the car file and sound
function loadCar() {
  const id = getCarId();
  spec = CARS[id] || null;
  engine = null;
  engineBtn.classList.toggle("unsupported", !spec);
  if (spec?.sounds) {
    loadEngine({
      ...spec.sounds,
      idleRpm: spec.idle,
      redline: spec.redline,
    }).then((s) => {
      if (getCarId() === id) engine = createEngine(s);
    });
  }
}

function stopEngine(withSound = false) {
  clearTimeout(holdT);
  clearTimeout(crankT);
  if (withSound && state !== "off" && engine) engine.shutdown();
  else engine?.stop();
  engineBtn.classList.remove("charging");
  state = "off";
  gasOn = false;
  gasBtn.classList.remove("down");
  setStateClass();
}

function startEngine() {
  engineBtn.classList.remove("charging");
  const crankMs = engine ? engine.startCrank() : 1000;
  state = "starting";
  rpm = 0;
  setStateClass();

  crankT = setTimeout(() => {
    if (state !== "starting") return;
    state = "running";
    idleNow = idleGoal = spec.idle;
    engine?.startIdle();
    fire(0.6);
    setStateClass();
  }, crankMs);
}

function holdStart() {
  if (!spec) return warn();
  if (state !== "off") return;
  engineBtn.classList.add("charging");
  engine?.pressStarter();
  holdT = setTimeout(startEngine, HOLD_MS);
}

function releaseStart() {
  clearTimeout(holdT);
  engineBtn.classList.remove("charging");
  engine?.releaseStarter();
}

function gasDown() {
  if (state !== "running" || lockT > 0) return;
  gasOn = true;
  gasBtn.classList.add("down");
}

function gasUp() {
  if (gasOn && spec && state === "running") {
    const k = (rpm - spec.idle) / (limitRpm() - spec.idle);
    if (k > 0.5) lockT = 0.35;
  }
  gasOn = false;
  gasBtn.classList.remove("down");
}

// buttons
revBtn.addEventListener("click", () => setOpen(!open));

// hold to start
engineBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (state !== "off") return stopEngine(true);
  holdStart();
  window.addEventListener("pointerup", endHold);
  window.addEventListener("pointercancel", endHold);
});

function endHold() {
  releaseStart();
  window.removeEventListener("pointerup", endHold);
  window.removeEventListener("pointercancel", endHold);
}

engineBtn.addEventListener("contextmenu", (e) => e.preventDefault());

gasBtn.addEventListener("pointerdown", (e) => {
  gasBtn.setPointerCapture(e.pointerId);
  gasDown();
});
["pointerup", "pointercancel"].forEach((ev) =>
  gasBtn.addEventListener(ev, gasUp),);

// keys: G starts and stops, W rev
const typing = (e) => e.target.matches?.("input, textarea");

document.addEventListener("keydown", (e) => {
  if (!open || e.repeat || typing(e)) return;
  const k = e.key.toLowerCase();
  if (k === "g") {
    if (state === "off") holdStart();
    else stopEngine(true);
  }
  if (k === "w") gasDown();
});

document.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "g") releaseStart();
  if (k === "w") gasUp();
});

window.addEventListener("carchange", () => {
  soundNode = null;
  stopEngine();
  loadCar();
});

window.addEventListener("sectionchange", (e) => {
  if (e.detail === "custom") setOpen(false);
});

function arcPoint(t) {
  const inv = 1 - t;
  const x = inv * inv * ARC_LEFT + 2 * inv * t * (W / 2) + t * t * ARC_RIGHT;
  const y = inv * inv * ARC_TOP + 2 * inv * t * ARC_CONTROL_Y + t * t * ARC_TOP;

  const dx = 2 * inv * (W / 2 - ARC_LEFT) + 2 * t * (ARC_RIGHT - W / 2);
  const dy =
    2 * inv * (ARC_CONTROL_Y - ARC_TOP) + 2 * t * (ARC_TOP - ARC_CONTROL_Y);
  const len = Math.hypot(dx, dy);

  return {
    x,
    y,
    nx: dy / len,
    ny: -dx / len,
    tx: -dy / len,
    ty: dx / len,
  };
}

function hpAt(s, r) {
  const f =
    r <= s.peak ? r / s.peak : 1 - ((r - s.peak) / (s.redline - s.peak)) * 0.3;
  return Math.round(s.revhp * Math.min(Math.max(f, 0), 1));
}

function draw() {
  const progress = spec ? Math.min(Math.max(rpm / spec.redline, 0), 1) : 0;
  const atLimit = !!spec && rpm >= limitRpm() - spec.cut / 2;

  ctx.clearRect(0, 0, W, H);

  const traceArc = () => {
    ctx.beginPath();
    ctx.moveTo(ARC_LEFT, ARC_TOP);
    ctx.quadraticCurveTo(W / 2, ARC_CONTROL_Y, ARC_RIGHT, ARC_TOP);
  };

  traceArc();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 6;
  ctx.lineCap = "butt";
  ctx.stroke();

  traceArc();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (let i = 0; i <= TICK_COUNT; i++) {
    const t = i / TICK_COUNT;
    const p = arcPoint(t);
    const major = i % 12 === 0;
    const medium = i % 4 === 0;
    const len = major ? 10 : medium ? 7 : 4.5;
    const active = t <= progress;
    const hot = t >= REDZONE;

    ctx.beginPath();
    ctx.moveTo(p.x - p.tx * 1.2, p.y - p.ty * 1.2);
    ctx.lineTo(p.x + p.tx * len, p.y + p.ty * len);
    ctx.strokeStyle = active ? (hot ? RED : WHITE) : UNLIT;
    ctx.lineWidth = major ? 1.4 : 0.9;
    ctx.lineCap = "butt";
    ctx.stroke();
  }

  const p = arcPoint(progress);
  ctx.beginPath();
  ctx.moveTo(p.x + p.nx * 24, p.y + p.ny * 24);
  ctx.lineTo(p.x + p.nx * 1.5, p.y + p.ny * 1.5);
  ctx.lineWidth = 2;
  ctx.strokeStyle = WHITE;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();

  hpEl.textContent = (spec ? hpAt(spec, rpm) : 0) + " HP";
  rpmEl.textContent = "RPM " + Math.round(rpm);
  tach.classList.toggle("limit", atLimit);
}

function limitRpm() {
  return spec.softlimit ?? spec.redline;
}

// engine physics: idle wobble, go up to the soft limit, wobble it, fall
function step(dt) {
  if (!spec) return;
  lockT = Math.max(0, lockT - dt);
  const limit = limitRpm();

  if (state === "running") {
    idleT -= dt;
    if (idleT <= 0) {
      idleGoal = spec.idle + Math.random() * spec.cut;
      idleT = 0.15 + Math.random() * 0.25;
    }
    idleNow += (idleGoal - idleNow) * Math.min(dt * 8, 1);

    if (gasOn) {
      const k = clamp01((rpm - spec.idle) / (limit - spec.idle));
      if (rpm < limit - spec.cut / 2) {
        rpm = Math.min(rpm + spec.rise * (1 - 0.6 * k) * dt, limit);
      } else {
        limitT -= dt;
        if (limitT <= 0) {
          limitGoal = limit - Math.random() * spec.cut;
          limitT = 0.15 + Math.random() * 0.25;
        }
        rpm += (limitGoal - rpm) * Math.min(dt * 8, 1);
      }
    } else {
      const gap = idleNow - rpm;
      rpm += Math.sign(gap) * Math.min(Math.abs(gap), spec.fall * dt);
    }
  } else if (state === "starting") {
    rpm += (spec.idle + 300 - rpm) * Math.min(dt * 3, 1);
  } else {
    rpm = Math.max(rpm - spec.fall * dt, 0);
  }

  if (!Number.isFinite(rpm)) rpm = 0;
  rpm = Math.min(Math.max(rpm, 0), spec.redline);
}

const _src = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _size = new THREE.Vector3();

function updateSpatial() {
  const car = getCurrentCar();
  if (!car || !engine || !focus.box) return;

  if (!soundNode) {
    soundNode = car.getObjectByName("SOUND_ENGINE");
    if (!soundNode && !warnedNode) {
      warnedNode = true;
      const names = [];
      car.traverse((o) => names.push(o.name));
      console.warn("SOUND_ENGINE not found. Names in the model:", names);
    }
  }

  const src = soundNode
    ? soundNode.getWorldPosition(_src)
    : focus.box.getCenter(_src);

  const size = focus.box.getSize(_size);
  const big = Math.max(size.x, size.y, size.z);

  camera.getWorldDirection(_fwd);
  setSpatial(
    { pos: camera.position, fwd: _fwd, up: camera.up },
    src,
    big * 2.5,
  );
}

function fire(strength) {
  engine?.pop(strength);
}

let errShown = false;

function safe(fn, name) {
  try {
    fn();
  } catch (e) {
    if (!errShown) {
      console.error(name + " error:", e);
      errShown = true;
    }
  }
}

let last = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  safe(() => step(dt), "step");

  if (prevGas && !gasOn && state === "running" && spec) {
    const k = clamp01((rpm - spec.idle) / (spec.redline - spec.idle));
    if (k > 0.3 && Math.random() < POP_CHANCE) fire(k);
  }
  prevGas = gasOn;

  safe(() => {
    if (open) draw();
  }, "draw");
  safe(() => engine?.update(state === "running", rpm, gasOn, dt, idleNow), "sound");
  safe(updateSpatial, "spatial");
}
requestAnimationFrame(loop);

loadCar();
