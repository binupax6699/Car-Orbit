import { cars } from "../car-core/cars.js";
import { FACTS } from "./facts.js";
import { startGlows } from "../glow-colors/glows.js";

const screen = document.getElementById("loading-screen");
const shapes = document.getElementById("load-shapes");
const track = document.getElementById("load-track");
const pct = document.getElementById("load-pct");
const welcome = document.getElementById("load-welcome");
const factsEl = document.getElementById("load-facts");
const tap = document.getElementById("load-tap");

let stopped = false;
let factsTimer = 0;

const rnd = (a, b) => a + Math.random() * (b - a);

let namesY = 0;
let last = performance.now();

function scrollNames(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const setH = track.scrollHeight / 3;
  if (setH > 0) {
    namesY = (namesY + dt * 70) % setH;
    track.style.transform = `translate3d(0, ${-namesY}px, 0)`;
  }
  if (!stopped) requestAnimationFrame(scrollNames);
}
requestAnimationFrame(scrollNames);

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

setProgress(0);
startGlows(shapes, () => !stopped);