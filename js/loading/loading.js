import { cars } from "../car-core/cars.js";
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
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// random motion stuff
function setMotion(el, baseDeg = 0) {
  el.style.setProperty("--base", baseDeg + "deg");
  el.style.setProperty("--dur", rnd(7, 13) + "s");
  el.style.setProperty("--delay", -rnd(0, 8) + "s");
  for (let k = 1; k <= 3; k++) {
    el.style.setProperty(`--x${k}`, rnd(-15, 22) + "vw");
    el.style.setProperty(`--y${k}`, rnd(-12, 18) + "vh");
    el.style.setProperty(`--r${k}`, rnd(-28, 32) + "deg");
    el.style.setProperty(`--s${k}`, rnd(0.85, 1.25).toFixed(2));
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
  const count = rndInt(3, 6);
  for (let i = 0; i < count; i++) {
    const g = makeEl("load-blob");
    const size = rnd(25, 55);
    g.style.width = g.style.height = size + "vw";
    g.style.left = rnd(-15, 80) + "%";
    g.style.top = rnd(-15, 65) + "%";
    g.style.background = pick([...COLORS, "#ff9a4d", "#7a5cff"]);
    setMotion(g, rnd(-15, 15));
    shapes.append(g);
  }
}

// glassy sweeps stuff
function buildRibbons(count = rndInt(2, 5)) {
  for (let i = 0; i < count; i++) {
    const r = makeEl("load-blob load-ribbon");
    r.style.width = rnd(75, 125) + "vw";
    r.style.height = rnd(12, 28) + "vh";
    r.style.left = rnd(-25, 20) + "%";
    r.style.top = rnd(10, 70) + "%";
    r.style.background = flow();
    setMotion(r, rnd(-32, -10));
    shapes.append(r);
  }
}

// thick parallel bars, rotated as one group
function buildBands(count, top, angle) {
  const set = makeEl("load-blob load-bandset");
  set.style.top = top + "%";
  set.style.left = rnd(-18, -4) + "%";
  for (let i = 0; i < count; i++) {
    const bar = makeEl("load-bar");
    bar.style.height = rnd(2.5, 7.5) + "vh";
    bar.style.width = rnd(50, 100) + "%";
    bar.style.marginLeft = rnd(0, 35) + "%";
    bar.style.background = flow();
    bar.style.setProperty("--bdur", rnd(4, 8) + "s");
    bar.style.setProperty("--bdelay", -rnd(0, 6) + "s");
    set.append(bar);
  }
  setMotion(set, angle);
  shapes.append(set);
}

// colored ovals and thin streaks, blurred by the container
function buildShapes() {
  const blobCount = rndInt(1, 3);
  for (let i = 0; i < blobCount; i++) {
    const b = document.createElement("div");
    b.className = "load-blob";
    const size = rnd(18, 42);
    b.style.width = size + "vw";
    b.style.height = size * rnd(0.25, 0.85) + "vw";
    b.style.left = rnd(-12, 82) + "%";
    b.style.top = rnd(-12, 82) + "%";
    b.style.background = pick(COLORS);
    setMotion(b, rnd(-20, 20));
    shapes.append(b);
  }

  // scrolls the car names faster
  let namesY = 0;
  const scrollSpeed = rnd(55, 85); // px per second (was 30)
  let lastFrame = performance.now();
  function scrollNames(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    const setH = track.scrollHeight / 3;
    if (setH > 0) {
      namesY = (namesY + dt * scrollSpeed) % setH;
      track.style.transform = `translate3d(0, ${-namesY}px, 0)`;
    }
    if (!stopped) requestAnimationFrame(scrollNames);
  }
  requestAnimationFrame(scrollNames);

  const lineCount = rndInt(1, 3);
  for (let i = 0; i < lineCount; i++) {
    const line = document.createElement("div");
    line.className = "load-blob load-line";

    const color = pick(COLORS);
    const length = rnd(40, 90);
    const thickness = rnd(1.5, 4.5);

    line.style.width = length + "vw";
    line.style.height = thickness + "vw";
    line.style.left = rnd(0, 60) + "%";
    line.style.top = rnd(10, 80) + "%";
    line.style.background = `linear-gradient(90deg, transparent, ${color}, #ffffff 70%, transparent)`;

    setMotion(line, rnd(-38, -16));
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

function getRandomFactIndex(currentIndex) {
  if (FACTS.length <= 1) return 0;
  let nextIndex;
  do {
    nextIndex = Math.floor(Math.random() * FACTS.length);
  } while (nextIndex === currentIndex);
  return nextIndex;
}

function showFacts() {
  clearInterval(factsTimer);
  factsOn = true;
  screen.classList.add("facts");
  fi = getRandomFactIndex(fi);
  factsEl.textContent = FACTS[fi];
  factsEl.classList.add("on");
  if (loaded) tap.classList.add("show");

  factsTimer = setInterval(() => {
    factsEl.classList.remove("on");
    setTimeout(() => {
      fi = getRandomFactIndex(fi);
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
