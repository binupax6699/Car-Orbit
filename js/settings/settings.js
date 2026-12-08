import { KEYS } from "../storage/storage.js";
import {
  renderer,
  controls,
  setPixelRatio,
  setFov,
  setExposure,
  setBloom,
  setMotionBlur,
  setAO,
  setReflections,
  setCenterCar,
} from "../scene.js";

const KEY = KEYS.settings;

// level -> value
const AO = { off: 0, low: 1, medium: 2, high: 3 };
const MB = { off: 0, low: 0.5, medium: 1, high: 1.75 };
const SPIN = { off: 0, slow: 1, normal: 2, fast: 4 };
const TEXT = { normal: 1, large: 1.2, xlarge: 1.4 };

const LEVELS = [
  { v: "off", label: "Off" },
  { v: "low", label: "Low" },
  { v: "medium", label: "Medium" },
  { v: "high", label: "High" },
];

const ONOFF = [
  { v: false, label: "Off" },
  { v: true, label: "On" },
];

// each preset sets these values together
const PRESETS = {
  low: {
    resolution: 0.75,
    ao: "off",
    motionBlur: "low",
    bloom: 0.3,
    reflections: false,
  },
  medium: {
    resolution: 1,
    ao: "medium",
    motionBlur: "medium",
    bloom: 0.3,
    reflections: true,
  },
  high: {
    resolution: 1.5,
    ao: "medium",
    motionBlur: "high",
    bloom: 0.3,
    reflections: true,
  },
  ultra: {
    resolution: 2,
    ao: "medium",
    motionBlur: "high",
    bloom: 0.3,
    reflections: true,
  },
};

const SCHEMA = [
  {
    id: "graphics",
    title: "Graphics",
    groups: [
      {
        title: "Quality",
        items: [
          {
            type: "preset",
            name: "Quality preset",
            options: [
              { v: "low", label: "Low" },
              { v: "medium", label: "Medium" },
              { v: "high", label: "High" },
              { v: "ultra", label: "Ultra" },
            ],
          },
          {
            key: "resolution",
            name: "Render resolution",
            type: "slider",
            min: 0.5,
            max: 2,
            step: 0.25,
            def: 1,
            fmt: (v) => v.toFixed(2) + "x",
          },
        ],
      },
      {
        title: "Effects",
        items: [
          {
            key: "ao",
            name: "Ambient occlusion",
            type: "select",
            options: LEVELS,
            def: "medium",
          },
          {
            key: "motionBlur",
            name: "Motion blur",
            type: "select",
            options: LEVELS,
            def: "medium",
          },
          {
            key: "bloom",
            name: "Bloom",
            type: "slider",
            min: 0,
            max: 0.5,
            step: 0.05,
            def: 0.3,
            fmt: (v) => Math.round(v * 200) + "%",
          },
          {
            key: "reflections",
            name: "Floor reflections",
            type: "select",
            options: ONOFF,
            def: true,
          },
          {
            key: "exposure",
            name: "Exposure",
            type: "slider",
            min: 0.5,
            max: 2.5,
            step: 0.05,
            def: 1.2,
            fmt: (v) => v.toFixed(2),
          },
        ],
      },
      {
        title: "Camera",
        items: [
          {
            key: "fov",
            name: "Field of view",
            type: "slider",
            min: 30,
            max: 90,
            step: 1,
            def: 45,
            fmt: (v) => v + "°",
          },
          {
            key: "centerCar",
            name: "Adaptive camera",
            type: "select",
            options: ONOFF,
            def: true,
          },
          {
            key: "autoRotate",
            name: "Auto rotate",
            type: "select",
            def: "slow",
            options: [
              { v: "off", label: "Off" },
              { v: "slow", label: "Slow" },
              { v: "normal", label: "Normal" },
              { v: "fast", label: "Fast" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "access",
    title: "Accessibility",
    groups: [
      {
        title: "Light",
        items: [
          {
            key: "reduceGlare",
            name: "Reduce glare",
            type: "select",
            options: ONOFF,
            def: false,
          },
        ],
      },
      {
        title: "Interface",
        items: [
          {
            key: "blur",
            name: "Interface blur",
            type: "slider",
            min: 1.5,
            max: 4,
            step: 0.5,
            def: 3,
            fmt: (v) => v.toFixed(1),
          },
          {
            key: "textSize",
            name: "Text size",
            type: "select",
            def: "normal",
            options: [
              { v: "normal", label: "Normal" },
              { v: "large", label: "Large" },
              { v: "xlarge", label: "X-Large" },
            ],
          },
        ],
      },
    ],
  },
];

// saved values, only items with a key are stored (the preset row has none)
const items = SCHEMA.flatMap((t) => t.groups.flatMap((g) => g.items));
const defaults = {};
items.forEach((i) => {
  if (i.key) defaults[i.key] = i.def;
});

// only keep what is valid
function sanitize(src) {
  const out = { ...defaults };
  items.forEach((i) => {
    if (!i.key || !(i.key in src)) return;
    const v = src[i.key];
    if (i.type === "slider") {
      if (typeof v === "number" && isFinite(v))
        out[i.key] = Math.min(Math.max(v, i.min), i.max);
    } else if (i.options.some((o) => o.v === v)) {
      out[i.key] = v;
    }
  });
  return out;
}

function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY)) || {});
  } catch (e) {
    return { ...defaults };
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(values));
  } catch (e) {}
}

const values = load();

const same = (a, b) =>
  typeof a === "number" ? Math.abs(a - b) < 1e-6 : a === b;

// which preset matches the current values, or custom
function currentPreset() {
  return (
    Object.keys(PRESETS).find((p) =>
      Object.entries(PRESETS[p]).every(([k, v]) => same(values[k], v)),
    ) || "custom"
  );
}

// the last custom setup, so Custom can bring it back
const CUSTOM_KEY = KEYS.preset;
const PRESET_KEYS = Object.keys(PRESETS.low);

const pick = (src) => Object.fromEntries(PRESET_KEYS.map((k) => [k, src[k]]));

function loadCustom() {
  try {
    const src = JSON.parse(localStorage.getItem(CUSTOM_KEY));
    return src ? pick(sanitize(src)) : null;
  } catch (e) {
    return null;
  }
}

let custom = loadCustom();

// remember the setup while it is custom
function rememberCustom() {
  if (currentPreset() !== "custom") return;
  custom = pick(values);
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
  } catch (e) {}
}

let paused = false; // auto rotate waits while the camera moves

// send the values to the scene and the page
function apply() {
  const v = values;
  const dim = v.reduceGlare;

  setPixelRatio(v.resolution);
  setAO(AO[v.ao]);
  setMotionBlur(MB[v.motionBlur]);
  setBloom(dim ? 0 : v.bloom);
  setExposure(dim ? Math.min(v.exposure, 1) : v.exposure);
  setReflections(v.reflections);
  setFov(v.fov);
  setCenterCar(v.centerCar);

  const spin = SPIN[v.autoRotate];
  controls.autoRotate = spin > 0 && !paused;
  controls.autoRotateSpeed = spin || 1;

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--text-scale", TEXT[v.textSize]);
  rootStyle.setProperty("--glass-blur", `blur(${v.blur}px) saturate(160%)`);
  rootStyle.setProperty(
    "--glass-blurX",
    `blur(${v.blur + 1}px) saturate(160%)`,
  );
}

// auto rotate stops when the camera starts moving, comes back 0.5 seconds after it stops
let spinTimer = 0;
controls.addEventListener("start", () => {
  clearTimeout(spinTimer);
  paused = true;
  controls.autoRotate = false;
});
controls.addEventListener("end", () => {
  clearTimeout(spinTimer);
  spinTimer = setTimeout(() => {
    paused = false;
    controls.autoRotate = SPIN[values.autoRotate] > 0;
  }, 500);
});

// menu
const root = document.getElementById("settings");
const panel = document.getElementById("settings-panel");
const openBtn = document.getElementById("settings-btn");

panel.innerHTML = `
  <div class="set-title">SETTINGS</div>
  <div class="set-head">
    <div class="set-pagetitle" id="set-pagetitle"></div>
    <button class="menu-action set-close" id="set-close" type="button" aria-label="Close">
      <img src="icons/buttons/x.svg" class="menu-icon default-icon" alt="Close">
    </button>
  </div>
  <div class="set-tabs" id="set-tabs"><span class="set-tab-thumb"></span></div>
  <div class="set-prev"><canvas class="set-preview" id="set-preview" width="320" height="240"></canvas></div>
  <div class="set-body" id="set-body"></div>`;

const tabsEl = document.getElementById("set-tabs");
const body = document.getElementById("set-body");
const pageTitle = document.getElementById("set-pagetitle");
const closeBtn = document.getElementById("set-close");
const preview = document.getElementById("set-preview");
const pctx = preview.getContext("2d");

let rows = [];

const isPreset = (i) => i.type === "preset";
const getVal = (i) => (isPreset(i) ? currentPreset() : values[i.key]);

function setVal(i, v) {
  if (isPreset(i)) {
    if (v === "custom") {
      if (custom) Object.assign(values, custom);
    } else {
      rememberCustom();
      Object.assign(values, PRESETS[v]);
    }
  } else {
    values[i.key] = v;
    rememberCustom();
  }
  apply();
  save();
  rows.forEach((r) => r.update());
}

function makeRow(i) {
  const row = document.createElement("div");
  row.className = "set-row";

  const name = document.createElement("span");
  name.className = "set-name";
  name.textContent = i.name;

  const ctl = document.createElement("div");
  ctl.className = "set-ctl";
  let update;

  if (i.type === "slider") {
    row.classList.add("stack");
    const wrap = document.createElement("div");
    wrap.className = "set-slider";
    const input = document.createElement("input");
    input.type = "range";
    input.className = "popup-slider";
    input.min = i.min;
    input.max = i.max;
    input.step = i.step;
    input.addEventListener("input", () => setVal(i, +input.value));
    const val = document.createElement("span");
    val.className = "set-value";

    update = () => {
      const v = getVal(i);
      input.value = v;
      input.style.setProperty(
        "--val",
        ((v - i.min) / (i.max - i.min)) * 100 + "%",
      );
      val.textContent = i.fmt(v);
    };
    wrap.append(input, val);
    ctl.append(wrap);
  } else {
    if (i.options.length > 2) row.classList.add("stack");
    const seg = document.createElement("div");
    seg.className = "set-seg" + (i.options.length === 2 ? " two" : "");
    seg.style.setProperty("--n", i.options.length + (isPreset(i) ? 1 : 0));

    // the sliding highlight
    const thumb = document.createElement("span");
    thumb.className = "set-thumb";
    seg.append(thumb);

    i.options.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "set-opt";
      b.textContent = o.label;
      b.addEventListener("click", () => setVal(i, o.v));
      seg.append(b);
    });

    // last slot of the preset row, brings back your custom setup
    if (isPreset(i)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "set-opt";
      chip.textContent = "Custom";
      chip.addEventListener("click", () => setVal(i, "custom"));
      seg.append(chip);
    }

    update = () => {
      let idx = i.options.findIndex((o) => o.v === getVal(i));
      if (idx < 0) idx = i.options.length; // custom
      seg.style.setProperty("--i", idx);
      seg
        .querySelectorAll(".set-opt")
        .forEach((b, n) => b.classList.toggle("on", n === idx));
    };
    ctl.append(seg);
  }

  row.append(name, ctl);
  update();
  return { row, update };
}

// two taps to reset, so it can't be pressed by accident
function resetBlock() {
  const wrap = document.createElement("div");
  wrap.className = "set-reset-wrap";
  const b = document.createElement("button");
  b.type = "button";
  b.className = "set-reset";
  b.textContent = "Reset all";
  b.addEventListener("click", () => {
    if (!b.dataset.armed) {
      b.dataset.armed = "1";
      b.textContent = "Tap again to reset everything";
      setTimeout(() => {
        delete b.dataset.armed;
        b.textContent = "Reset all";
      }, 3000);
      return;
    }
    Object.keys(localStorage)
      .filter((k) => k.startsWith("carorbit-"))
      .forEach((k) => localStorage.removeItem(k)); // clears this site's saved settings, colors, custom setup and first-launch flag
    location.reload();
  });
  wrap.append(b);
  return wrap;
}

function showTab(id) {
  const tab = SCHEMA.find((t) => t.id === id);
  tabsEl
    .querySelectorAll(".set-tab")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === id));
  tabsEl.style.setProperty(
    "--i",
    SCHEMA.findIndex((t) => t.id === id),
  );
  tabsEl.style.setProperty("--n", SCHEMA.length);
  pageTitle.textContent = tab.title;
  body.innerHTML = "";
  rows = [];

  tab.groups.forEach((g) => {
    const sec = document.createElement("div");
    sec.className = "set-section";
    const head = document.createElement("div");
    head.className = "set-group";
    head.textContent = g.title;
    const list = document.createElement("div");
    list.className = "set-rows";

    g.items.forEach((i) => {
      const r = makeRow(i);
      rows.push(r);
      list.append(r.row);
    });
    sec.append(head, list);
    body.append(sec);
  });

  if (id === "access") body.append(resetBlock());
  body.scrollTop = 0;
}

SCHEMA.forEach((t) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "set-tab";
  b.dataset.tab = t.id;
  b.textContent = t.title;
  b.addEventListener("click", () => showTab(t.id));
  tabsEl.append(b);
});

// small live copy of the scene (desktop only), called right after the scene is rendered
export function drawPreview() {
  if (!root.classList.contains("open") || !preview.offsetWidth) return;
  const src = renderer.domElement;
  const k = Math.max(preview.width / src.width, preview.height / src.height);
  const w = preview.width / k;
  const h = preview.height / k;
  pctx.drawImage(
    src,
    (src.width - w) / 2,
    (src.height - h) / 2,
    w,
    h,
    0,
    0,
    preview.width,
    preview.height,
  );
}

function setOpen(open) {
  root.classList.toggle("open", open);
  root.setAttribute("aria-hidden", !open);
  openBtn.classList.toggle("is-open", open);
}

openBtn.addEventListener("click", () =>
  setOpen(!root.classList.contains("open")),
);
closeBtn.addEventListener("click", () => setOpen(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setOpen(false);
});
window.addEventListener("sectionchange", () => setOpen(false));

rememberCustom();
apply();
showTab(SCHEMA[0].id);
