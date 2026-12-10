import * as THREE from "three";
import { KEYS } from "../storage/storage.js";
import { setLook, syncLook, refreshEnv } from "../scene.js";
import { makeScene1 } from "./scene-1.js";
import { makeScene2 } from "./scene-2.js";
import { makeScene3 } from "./scene-3.js";

const MAKERS = [makeScene1, makeScene2, makeScene3];
const THUMBS = [
  "assets/img/scene/scene-1.png",
  "assets/img/scene/scene-2.png",
  "assets/img/scene/scene-3.png",
];
const K_MIN = 2000;
const K_MAX = 8000;
const K_WHITE = 5000;
const K_SNAP = 150;

const BASE = { pct: 50, mode: "kelvin", kelvin: K_WHITE, hue: 30 };
const DEFAULTS = [BASE, { ...BASE, mode: "hue", hue: 24 }, BASE];

// kelvin <-> rgb
function rawKelvin(k) {
  const t = k / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g =
    t <= 66
      ? 99.4708025861 * Math.log(t) - 161.1195681661
      : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b =
    t >= 66
      ? 255
      : t <= 19
        ? 0
        : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [r, g, b].map((v) => Math.min(Math.max(v, 0), 255) / 255);
}
const WHITE = rawKelvin(K_WHITE);
const kelvinRgb = (k) => rawKelvin(k).map((v, i) => Math.min(v / WHITE[i], 1));

function lightColor(v) {
  const c = new THREE.Color();
  if (v.mode === "hue")
    return c.setHSL(v.hue / 360, 1, 0.5, THREE.SRGBColorSpace);
  const [r, g, b] = kelvinRgb(v.kelvin);
  return c.setRGB(r, g, b, THREE.SRGBColorSpace);
}

// saved values
const clamp = (v, a, b, d) =>
  typeof v === "number" && isFinite(v) ? Math.min(Math.max(v, a), b) : d;

function load() {
  let src = {};
  try {
    src = JSON.parse(localStorage.getItem(KEYS.studio)) || {};
  } catch (e) {}
  return {
    scene: [0, 1, 2].includes(src.scene) ? src.scene : 0,
    vals: DEFAULTS.map((d, i) => {
      const s = src.vals?.[i] || {};
      return {
        pct: clamp(s.pct, 0, 100, d.pct),
        kelvin: clamp(s.kelvin, K_MIN, K_MAX, d.kelvin),
        hue: clamp(s.hue, 0, 360, d.hue),
        mode: s.mode === "hue" || s.mode === "kelvin" ? s.mode : d.mode,
      };
    }),
  };
}

function save() {
  try {
    localStorage.setItem(KEYS.studio, JSON.stringify(state));
  } catch (e) {}
}

const state = load();
const looks = [];
const getLook = (i) => (looks[i] ||= MAKERS[i]());
const cur = () => state.vals[state.scene];

// send the light to the scene
function applyLight() {
  const v = cur();
  const look = getLook(state.scene);
  look.update(lightColor(v), v.pct / 50);
  syncLook();
  refreshEnv();
}

function showScene() {
  const look = getLook(state.scene);
  const v = cur();
  look.update(lightColor(v), v.pct / 50);
  look.fit?.();
  setLook(look);
}

// panel
const root = document.createElement("div");
root.className = "studio";
root.id = "studio";
root.setAttribute("aria-hidden", "true");
root.innerHTML = `
  <div class="studio-panel">
    <div class="studio-cards"></div>
    <div class="studio-sliders"></div>
  </div>`;
document.body.append(root);

const cardsEl = root.querySelector(".studio-cards");
const slidersEl = root.querySelector(".studio-sliders");

const cards = MAKERS.map((_, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "studio-card";
  b.setAttribute("aria-label", "scene-" + (i + 1));
  b.innerHTML = `<img src="${THUMBS[i]}" alt="">`;
  b.addEventListener("click", () => {
    if (state.scene === i) return;
    state.scene = i;
    save();
    showScene();
    sync();
  });
  cardsEl.append(b);
  return b;
});

function makeRow(name, min, max, step, grad) {
  const el = document.createElement("div");
  el.className = "set-row stack";
  el.innerHTML = `
    <span class="set-name">${name}</span>
    <div class="set-ctl"><div class="set-slider">
      <input type="range" class="popup-slider" min="${min}" max="${max}" step="${step}">
      <span class="set-value"></span>
    </div></div>`;
  const input = el.querySelector("input");
  if (grad) {
    input.classList.add("studio-grad");
    input.style.setProperty("--grad", grad);
  }
  slidersEl.append(el);
  return { el, input, val: el.querySelector(".set-value") };
}

const stops = (n, fn) =>
  Array.from({ length: n }, (_, i) => fn(i / (n - 1))).join(",");

const light = makeRow("Light", 0, 100, 1);
const color = makeRow(
  "Color",
  0,
  360,
  1,
  `linear-gradient(to right,${stops(7, (p) => `hsl(${p * 360},100%,50%)`)})`,
);
const kelvin = makeRow(
  "Kelvin",
  K_MIN,
  K_MAX,
  50,
  `linear-gradient(to right,${stops(7, (p) => {
    const [r, g, b] = kelvinRgb(K_MIN + p * (K_MAX - K_MIN));
    return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
  })})`,
);

light.input.addEventListener("input", () => {
  cur().pct = +light.input.value;
  save();
  applyLight();
  sync();
});

color.input.addEventListener("input", () => {
  cur().hue = +color.input.value;
  cur().mode = "hue";
  save();
  applyLight();
  sync();
});

kelvin.input.addEventListener("input", () => {
  let k = +kelvin.input.value;
  if (Math.abs(k - K_WHITE) <= K_SNAP) k = K_WHITE;
  cur().kelvin = k;
  cur().mode = "kelvin";
  save();
  applyLight();
  sync();
});

const fill = (input) =>
  input.style.setProperty(
    "--val",
    ((input.value - input.min) / (input.max - input.min)) * 100 + "%",
  );

// saved values
function sync() {
  const v = cur();
  cards.forEach((c, i) => c.classList.toggle("on", i === state.scene));

  light.input.value = v.pct;
  light.val.textContent = v.pct + "%";
  fill(light.input);

  color.input.value = v.hue;
  color.val.textContent =
    "#" +
    lightColor({ ...v, mode: "hue" })
      .getHexString()
      .toUpperCase();
  color.el.classList.toggle("dim", v.mode !== "hue");

  kelvin.input.value = v.kelvin;
  kelvin.val.textContent = v.kelvin + "k";
  kelvin.el.classList.toggle("dim", v.mode !== "kelvin");
}

// open / close
const openBtn = document.getElementById("studio-settings-btn");
const settingsRoot = document.getElementById("settings");
const settingsBtn = document.getElementById("settings-btn");

function setOpen(open) {
  root.classList.toggle("open", open);
  root.setAttribute("aria-hidden", !open);
  openBtn.classList.toggle("is-open", open);
}

openBtn.addEventListener("click", () => {
  const open = !root.classList.contains("open");
  if (open && settingsRoot.classList.contains("open")) settingsBtn.click();
  setOpen(open);
});

settingsBtn.addEventListener("click", () => setOpen(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setOpen(false);
});

document.addEventListener("pointerdown", (e) => {
  if (!root.classList.contains("open")) return;
  if (e.target.closest(".studio-panel") || openBtn.contains(e.target)) return;
  setOpen(false);
});

window.addEventListener("sectionchange", () => setOpen(false));

window.addEventListener("carchange", () => {
  getLook(state.scene).fit?.();
  syncLook();
});

showScene();
sync();

// stars tweaking in scene-3
let lastTick = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - lastTick) / 100, 0.1);
  lastTick = now;
  if (looks[state.scene]?.tick?.(dt)) refreshEnv();
}
requestAnimationFrame(tick);
