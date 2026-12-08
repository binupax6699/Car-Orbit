import { KEYS } from "../storage/storage.js";
import { MAT_NAMES, getCarMaterials, getCarId } from "../car-core/car.js";
import { saveMat } from "../storage/materials-store.js";

const btn = document.getElementById("custom-btn");
const panel = document.getElementById("custom-panel");
const list = document.getElementById("custom-list");
const popup = document.getElementById("custom-popup");
const hexInput = document.getElementById("popup-hex");
const prevBox = document.getElementById("popup-prev");
const pill = document.getElementById("popup-pill");
const bar = document.getElementById("popup-bar");
const barThumb = document.getElementById("popup-bar-thumb");
const wheel = document.getElementById("popup-wheel");
const wheelThumb = document.getElementById("popup-wheel-thumb");
const popupSliders = document.getElementById("popup-sliders");
const popupClose = document.getElementById("popup-close");
const drop = document.getElementById("popup-drop");

//  only get a color
const COLOR_ONLY = ["LETHER_1", "LETHER_2"];

const PREV_KEY = KEYS.colors;
const PREV_MAX = 10;

let cur = null;
let hsv = { h: 0, s: 0, v: 1 };
let touched = false;
let swatches = {};

const hexOf = (mats) => "#" + mats[0].color.getHexString();

// color math
function hsvToHex(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  };
  const to = (x) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  return "#" + to(f(5)) + to(f(3)) + to(f(1));
}

function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: max ? d / max : 0, v: max };
}

// colors saved
function loadPrev() {
  try {
    const l = JSON.parse(localStorage.getItem(PREV_KEY));
    return Array.isArray(l) ? l : [];
  } catch (e) {
    return [];
  }
}

function savePrev(l) {
  try {
    localStorage.setItem(PREV_KEY, JSON.stringify(l));
  } catch (e) {}
}

const dots = [];
for (let i = 0; i < PREV_MAX; i++) {
  const d = document.createElement("button");
  d.type = "button";
  d.className = "popup-dot";
  d.addEventListener("click", () => {
    if (d.dataset.hex) setFromHex(d.dataset.hex);
  });
  prevBox.appendChild(d);
  dots.push(d);
}

function renderPrev() {
  const l = loadPrev();
  dots.forEach((d, i) => {
    d.dataset.hex = l[i] || "";
    d.style.background = l[i] || "";
    d.disabled = !l[i];
  });
}

function commitColor() {
  if (!cur || !touched) return;
  const hex = hsvToHex(hsv.h, hsv.s, hsv.v);
  savePrev([hex, ...loadPrev().filter((h) => h !== hex)].slice(0, PREV_MAX));
  touched = false;
}

function paint() {
  if (!cur) return;
  const hex = hsvToHex(hsv.h, hsv.s, hsv.v);
  // only write when the user changed it
  if (touched) {
    cur.mats.forEach((m) => m.color.set(hex));
    saveMat(getCarId(), cur.name, cur.mats[0]);
  }
  swatches[cur.name].style.background = hex;

  popup.style.setProperty("--paint", hex);
  popup.style.setProperty("--dark", 1 - hsv.v);
  popup.style.setProperty("--bar-top", hsvToHex(hsv.h, hsv.s, 1));
  pill.style.background = hex;
  dots.forEach((d) => d.classList.toggle("on", d.dataset.hex === hex));
  if (document.activeElement !== hexInput) hexInput.value = hex.toUpperCase();

  const a = (hsv.h * Math.PI) / 180;
  wheelThumb.style.left = 50 + hsv.s * 50 * Math.sin(a) + "%";
  wheelThumb.style.top = 50 - hsv.s * 50 * Math.cos(a) + "%";
  barThumb.style.setProperty("--p", 1 - hsv.v);
}

function setFromHex(hex) {
  const n = hexToHsv(hex);
  if (n.s === 0 || n.v === 0) n.h = hsv.h;
  hsv = n;
  touched = true;
  paint();
}

// RGB wheel + WB bar
function drag(el, fn) {
  el.addEventListener("pointerdown", (e) => {
    if (!cur) return;
    el.setPointerCapture(e.pointerId);
    fn(e);
  });
  el.addEventListener("pointermove", (e) => {
    if (el.hasPointerCapture(e.pointerId)) fn(e);
  });
}

drag(wheel, (e) => {
  const r = wheel.getBoundingClientRect();
  const x = e.clientX - (r.left + r.width / 2);
  const y = e.clientY - (r.top + r.height / 2);
  hsv.h = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  hsv.s = Math.min(Math.hypot(x, y) / (r.width / 2), 1);
  touched = true;
  paint();
});

drag(bar, (e) => {
  const r = bar.getBoundingClientRect();
  const p = Math.min(
    Math.max((e.clientY - r.top - 11) / (r.height - 22), 0),
    1,
  );
  hsv.v = 1 - p;
  touched = true;
  paint();
});

// hex field
hexInput.addEventListener("input", () => {
  let v = hexInput.value.trim();
  if (!v.startsWith("#")) v = "#" + v;
  if (/^#[0-9a-f]{6}$/i.test(v)) setFromHex(v.toLowerCase());
});
hexInput.addEventListener("change", () => {
  hexInput.value = hsvToHex(hsv.h, hsv.s, hsv.v).toUpperCase();
});
hexInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") hexInput.blur();
});

const canDrop =
  "EyeDropper" in window && !matchMedia("(pointer: coarse)").matches;
drop.hidden = !canDrop;
drop.addEventListener("click", async () => {
  try {
    const res = await new EyeDropper().open();
    setFromHex(res.sRGBHex.toLowerCase());
  } catch (e) {}
});

// sliders
function makeSlider(name, mats, key, label) {
  const row = document.createElement("label");
  row.className = "custom-row";
  const text = document.createElement("span");
  text.textContent = label;
  const input = document.createElement("input");
  input.type = "range";
  input.className = "popup-slider";
  input.min = 0;
  input.max = 1;
  input.step = 0.01;
  input.value = mats[0][key];

  // filled part of the bar
  const fill = () => input.style.setProperty("--val", input.value * 100 + "%");
  fill();

  input.addEventListener("input", () => {
    const v = +input.value;
    mats.forEach((m) => {
      // coat turning on/off needs a shader rebuild
      if (key === "clearcoat" && m[key] > 0 !== v > 0) m.needsUpdate = true;
      m[key] = v;
    });
    saveMat(getCarId(), name, mats[0]);
    fill();
  });
  row.append(text, input);
  return row;
}

function openPopup(name, mats) {
  commitColor();
  cur = { name, mats };
  touched = false;
  hsv = hexToHsv(hexOf(mats));
  Object.entries(swatches).forEach(([n, s]) =>
    s.classList.toggle("selected", n === name),
  );

  popupSliders.innerHTML = "";
  if (!COLOR_ONLY.includes(name)) {
    popupSliders.append(makeSlider(name, mats, "metalness", "Metallic"));
    popupSliders.append(makeSlider(name, mats, "roughness", "Roughness"));
    if (mats[0].isMeshPhysicalMaterial)
      popupSliders.append(makeSlider(name, mats, "clearcoat", "ClearCoat"));
  }

  renderPrev();
  paint();
  popup.classList.add("open");
  popup.setAttribute("aria-hidden", "false");
}

function closePopup() {
  commitColor();
  cur = null;
  Object.values(swatches).forEach((s) => s.classList.remove("selected"));
  popup.classList.remove("open");
  popup.setAttribute("aria-hidden", "true");
}

function build() {
  closePopup();
  list.innerHTML = "";
  swatches = {};
  const found = getCarMaterials();
  if (!found) return;

  MAT_NAMES.filter((n) => found[n]).forEach((name) => {
    const mats = found[name];
    const item = document.createElement("div");
    item.className = "custom-item";

    const title = document.createElement("div");
    title.className = "custom-title";
    title.textContent = name;

    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "custom-swatch";
    swatch.style.background = hexOf(mats);
    swatch.addEventListener("click", () =>
      cur?.name === name ? closePopup() : openPopup(name, mats),
    );
    swatches[name] = swatch;

    item.append(title, swatch);
    list.appendChild(item);
  });
}

function setPanel(open) {
  if (open) build();
  else closePopup();
  panel.classList.toggle("open", open);
  panel.setAttribute("aria-hidden", !open);
  btn.classList.toggle("active", open);
}

btn.addEventListener("click", () =>
  setPanel(!panel.classList.contains("open")),
);
popupClose.addEventListener("click", closePopup);

//closes everything
document.addEventListener("pointerdown", (e) => {
  if (!panel.classList.contains("open")) return;
  if (popup.contains(e.target)) return;
  if (panel.contains(e.target) || btn.contains(e.target)) {
    if (!e.target.closest(".custom-swatch")) closePopup();
    return;
  }
  setPanel(false);
});

window.addEventListener("sectionchange", () => setPanel(false));

window.addEventListener("carchange", () => {
  if (panel.classList.contains("open")) build();
});
