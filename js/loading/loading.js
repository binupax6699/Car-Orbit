import { cars } from "../cars.js";
import { FACTS } from "./facts.js";

const screen = document.getElementById("loading-screen");
const shapes = document.getElementById("load-shapes");
const track = document.getElementById("load-track");
const pct = document.getElementById("load-pct");
const welcome = document.getElementById("load-welcome");
const factsEl = document.getElementById("load-facts");
const tap = document.getElementById("load-tap");

const COLORS = [
  "#ffb854",
  "#ff5ec9",
  "#f53a8b",
  "#5953ff",
  "#5398ff",
  "#64b7ff",
  "#ffe19c",
];

let stopped = false; // set once the loader is gone
let factsTimer = 0;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// random motion stuff
function setMotion(el, baseDeg = 0) {
  el.style.setProperty("--base", baseDeg + "deg");
  el.style.setProperty("--dur", rnd(14, 22) + "s");
  el.style.setProperty("--delay", -rnd(0, 12) + "s");
  for (let k = 1; k <= 3; k++) {
    el.style.setProperty(`--x${k}`, rnd(-8, 14) + "vw");
    el.style.setProperty(`--y${k}`, rnd(-6, 10) + "vh");
    el.style.setProperty(`--r${k}`, rnd(-18, 22) + "deg");
    el.style.setProperty(`--s${k}`, rnd(0.88, 1.18).toFixed(2));
  }
}

const WARM = ["#ffb854", "#ff8a4c", "#ffe19c"];
const COOL = ["#4aa8ff", "#5953ff", "#7a5cff", "#64b7ff"];
const MID = ["#ff5ec9", "#f53a8b", "#ff7aa8"];

const flow = () =>
  `linear-gradient(90deg, transparent, ${pick(COOL)} 20%, ${pick(MID)} 52%, ${pick(WARM)} 80%, transparent)`;

const makeEl = (cls) => {
  const d = document.createElement("div");
  d.className = cls;
  return d;
};

function buildGlows() {
  const spots = [
    { c: "#ff9a4d", x: 60, y: -15, s: 50 },
    { c: "#ffb854", x: 75, y: 0, s: 30 },
    { c: "#4aa8ff", x: -10, y: -10, s: 35 },
    { c: "#7a5cff", x: 15, y: 45, s: 40 },
  ];
  spots.forEach((p) => {
    const g = makeEl("load-blob");
    g.style.width = g.style.height = p.s + "vw";
    g.style.left = p.x + "%";
    g.style.top = p.y + "%";
    g.style.background = p.c;
    setMotion(g);
    shapes.append(g);
  });
}

// glassy sweeps stuff
function buildRibbons(count) {
  for (let i = 0; i < count; i++) {
    const r = makeEl("load-blob load-ribbon");
    r.style.width = rnd(80, 120) + "vw";
    r.style.height = rnd(14, 26) + "vh";
    r.style.left = rnd(-20, 15) + "%";
    r.style.top = rnd(15, 65) + "%";
    r.style.background = flow();
    setMotion(r, rnd(-26, -12));
    shapes.append(r);
  }
}

// thick parallel bars, rotated as one group
function buildBands(count, top, angle) {
  const set = makeEl("load-blob load-bandset");
  set.style.top = top + "%";
  set.style.left = "-10%";
  for (let i = 0; i < count; i++) {
    const bar = makeEl("load-bar");
    bar.style.height = rnd(3, 7) + "vh";
    bar.style.width = rnd(55, 100) + "%";
    bar.style.marginLeft = rnd(0, 30) + "%";
    bar.style.background = flow();
    bar.style.setProperty("--bdur", rnd(7, 13) + "s");
    bar.style.setProperty("--bdelay", -rnd(0, 10) + "s");
    set.append(bar);
  }
  setMotion(set, angle);
  shapes.append(set);
}

// colored ovals and thin streaks, blurred by the container
function buildShapes() {
  {
    const b = document.createElement("div");
    b.className = "load-blob";
    const size = rnd(20, 40);
    b.style.width = size + "vw";
    b.style.height = size * rnd(0.3, 0.8) + "vw";
    b.style.left = rnd(-10, 80) + "%";
    b.style.top = rnd(-10, 80) + "%";
    b.style.background = pick(COLORS);
    setMotion(b);
    shapes.append(b);
  }

  // scrolls the car names
  let namesY = 0;
  let lastFrame = performance.now();
  function scrollNames(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    const setH = track.scrollHeight / 3;
    if (setH > 0) {
      namesY = (namesY + dt * 30) % setH;
      track.style.transform = `translate3d(0, ${-namesY}px, 0)`;
    }
    if (!stopped) requestAnimationFrame(scrollNames);
  }
  requestAnimationFrame(scrollNames);
  {
    const line = document.createElement("div");
    line.className = "load-blob load-line";

    const color = pick(COLORS);
    const length = rnd(45, 85);
    const thickness = rnd(1.5, 4.5);

    line.style.width = length + "vw";
    line.style.height = thickness + "vw";
    line.style.left = rnd(5, 55) + "%";
    line.style.top = rnd(15, 75) + "%";
    line.style.background = `linear-gradient(90deg, transparent, ${color}, #ffffff 70%, transparent)`;

    // Angled diagonal sweep (~ -32deg to -22deg)
    setMotion(line, rnd(-34, -20));
    shapes.append(line);
  }
}

[0, 1, 2].forEach(() => {
  const set = document.createElement("div");
  set.className = "load-set";
  cars.forEach((c) => {
    const d = document.createElement("div");
    d.className = "load-name";
    d.textContent = c.name;
    set.append(d);
  });
  track.append(set);
});

// names light up as the models load
function renderNames(v) {
  const shown = Math.floor(v * cars.length);
  track.querySelectorAll(".load-name").forEach((d, n) => {
    d.classList.toggle("on", n % cars.length < shown);
  });
}

let progress = 0;
let welcomed = false;
let loaded = false;
let factsOn = false;
let done = false;
let fi = 0;

function showFacts() {
  factsOn = true;
  screen.classList.add("facts");
  fi = Math.floor(Math.random() * FACTS.length);
  factsEl.textContent = FACTS[fi];
  factsEl.classList.add("on");
  if (loaded) tap.classList.add("show");

  factsTimer = setInterval(() => {
    factsEl.classList.remove("on");
    setTimeout(() => {
      fi = (fi + 1) % FACTS.length;
      factsEl.textContent = FACTS[fi];
      factsEl.classList.add("on");
    }, 700);
  }, 10000);
}

// "welcome buddy"
function showWelcome() {
  welcomed = true;
  welcome.classList.add("show");
  setTimeout(() => {
    welcome.classList.remove("show");
    setTimeout(showFacts, 300);
  }, 3000);
}

function setProgress(v) {
  progress = Math.min(1, Math.max(0, v));
  pct.textContent = `LOADING ${Math.round(progress * 100)}%`;
  renderNames(progress);
  if (!welcomed && progress >= 0.8) showWelcome();
}

window.addEventListener("loadprogress", (e) => setProgress(e.detail));

export function hideLoading() {
  loaded = true;
  setProgress(1);
  if (factsOn) tap.classList.add("show");
}

screen.addEventListener("pointerdown", () => {
  if (!factsOn || !loaded || done) return;
  done = true;
  window.dispatchEvent(new Event("loaderdone"));
  screen.classList.add("fade-out");
  setTimeout(() => {
    stopped = true;
    clearInterval(factsTimer);
  }, 2000);
});

buildShapes();
setProgress(0);
buildGlows();
buildRibbons(3);
buildBands(6, 8, -28);
buildBands(5, 50, -24);
