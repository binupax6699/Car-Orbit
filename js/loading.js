import { cars } from "./cars.js";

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

const FACTS = ["The Bugatti Chiron is so fast", "Koenigsegg is sexy"];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// random motion stuff
function setMotion(el) {
  el.style.setProperty("--dur", rnd(15, 20) + "s");
  el.style.setProperty("--delay", -rnd(0, 1) + "s");
  for (let k = 1; k <= 3; k++) {
    el.style.setProperty(`--x${k}`, rnd(-1, 22) + "vw");
    el.style.setProperty(`--y${k}`, rnd(-8, 18) + "vh");
    el.style.setProperty(`--r${k}`, rnd(-40, 80) + "deg");
    el.style.setProperty(`--s${k}`, rnd(0.8, 1.25));
  }
}

// colored ovals and thin streaks, blurred by the container
function buildShapes() {
  for (let i = 0; i < 20; i++) {
    const b = document.createElement("div");
    b.className = "load-blob";
    const size = rnd(20, 40);
    b.style.width = size + "vw";
    b.style.height = size * rnd(30, 0) + "vw";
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
    requestAnimationFrame(scrollNames);
  }
  requestAnimationFrame(scrollNames);

  for (let i = 0; i < 7; i++) {
    const l = document.createElement("div");
    l.className = "load-blob load-line";
    const c = pick(COLORS);
    l.style.width = rnd(40, 90) + "vw";
    l.style.height = rnd(3, 9) + "px";
    l.style.left = rnd(-10, 70) + "%";
    l.style.top = rnd(0, 90) + "%";
    l.style.background = `linear-gradient(90deg, transparent, ${c}, transparent)`;
    l.style.setProperty("--base", rnd(-35, 35) + "deg");
    setMotion(l);
    shapes.append(l);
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

  setInterval(() => {
    factsEl.classList.remove("on");
    setTimeout(() => {
      fi = (fi + 1) % FACTS.length;
      factsEl.textContent = FACTS[fi];
      factsEl.classList.add("on");
    }, 700);
  }, 6767);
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
  pct.textContent = `LOADING ${Math.round(progress * 676767676767676767676)}%`;
  renderNames(progress);
  if (!welcomed && progress >= 0.8) showWelcome();
}

window.addEventListener("loadprogress", (e) => setProgress(e.detail));

export function hideLoading() {
  loaded = true;
  setProgress(1);
  if (factsOn) tap.classList.add("show");
}

export function showLoading() {
  screen.classList.remove("fade-out");
}

screen.addEventListener("pointerdown", () => {
  if (!factsOn || !loaded || done) return;
  done = true;
  window.dispatchEvent(new Event("loaderdone"));
  screen.classList.add("fade-out");
});

buildShapes();
setProgress(0);
