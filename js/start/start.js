import { cars } from "../cars.js";
import { loadCar } from "../car.js";

const KEY = "carorbit-car";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function build() {
  const el = document.createElement("div");
  el.id = "start";
  el.innerHTML = `
    <div class="start-intro-text" id="start-intro"></div>
    <div class="start-nice" id="start-nice"></div>
    <div class="start-hint" id="start-hint"><span>Press this to pick a car</span><i class="start-line"></i></div>
    <div class="start-wall" id="start-wall">
      <div class="start-head">
        <div class="start-wall-title" id="start-wall-title"></div>
        <input class="start-search" id="start-search" type="text" placeholder="Search cars..." autocomplete="off">
      </div>
      <div class="start-grid" id="start-grid"></div>
    </div>`;
  document.body.append(el);
  return el;
}

// typed text with a blinking cursor
function type(el, text, speed = 45) {
  return new Promise((resolve) => {
    let i = 0;
    el.classList.add("typing");
    const t = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) {
        clearInterval(t);
        el.classList.remove("typing");
        resolve();
      }
    }, speed);
  });
}

function renderGrid(grid, filter, onPick) {
  grid.innerHTML = "";
  cars
    .filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()))
    .forEach((c) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "start-card";
      card.innerHTML = `<img src="${c.thumb}" alt=""><span>${c.name}</span>`;
      card.addEventListener("click", () => onPick(c.id));
      grid.append(card);
    });
}

async function pick(id, overlay) {
  if (overlay.dataset.picked) return;
  overlay.dataset.picked = "1";

  localStorage.setItem(KEY, id);
  document.getElementById("cars-btn").classList.remove("start-glow");
  window.dispatchEvent(new CustomEvent("carpicked", { detail: id }));

  // the wall closes and the screen goes black
  overlay.classList.remove("wall");
  document.getElementById("start-wall").classList.remove("show");
  overlay.classList.add("black");
  await wait(600);

  // "Nice pick..." on the black, then it fades before loading
  const nice = document.getElementById("start-nice");
  nice.classList.add("show");
  await type(nice, "Nice pick...", 100);
  await wait(900);
  nice.classList.remove("show");
  await wait(400);

  // stay black until the car is ready (the orby shows while it loads)
  const ready = new Promise((r) =>
    window.addEventListener("carchange", r, { once: true }),
  );
  const loading = loadCar(id, true);
  await Promise.race([ready, loading]);

  // the orby leaves, then the black fades out and the car dissolves in
  await wait(350);
  overlay.classList.add("out");
  await loading;
  overlay.remove();
  document.body.classList.remove("start-intro", "start-wall-on");
}

async function run() {
  const overlay = build();
  const intro = document.getElementById("start-intro");
  const hint = document.getElementById("start-hint");
  const wall = document.getElementById("start-wall");
  const wallTitle = document.getElementById("start-wall-title");
  const search = document.getElementById("start-search");
  const grid = document.getElementById("start-grid");
  const carsBtn = document.getElementById("cars-btn");

  document.body.classList.add("start-intro");
  overlay.classList.add("show");
  intro.classList.add("show");
  await type(intro, "Before We Start, Lets First Pick A Car");
  hint.classList.add("show");
  carsBtn.classList.add("start-glow");

  carsBtn.addEventListener("click", () => openWall(), { once: true });

  function openWall() {
    intro.classList.remove("show");
    hint.classList.remove("show");
    document.body.classList.replace("start-intro", "start-wall-on");
    overlay.classList.add("wall");
    wall.classList.add("show");
    wallTitle.classList.add("show");

    const list = (filter) =>
      renderGrid(grid, filter, (id) => pick(id, overlay));
    list("");
    search.addEventListener("input", () => list(search.value));
    type(wallTitle, "Lets Pick A Car", 60);
  }
}

// wait for the loading screen to finish, then start
function whenLoaded(cb) {
  const screen = document.getElementById("loading-screen");
  if (!screen || screen.classList.contains("fade-out")) return cb();
  new MutationObserver((_, obs) => {
    if (screen.classList.contains("fade-out")) {
      obs.disconnect();
      setTimeout(cb, 400);
    }
  }).observe(screen, { attributes: true, attributeFilter: ["class"] });
}

// first launch only: no saved car yet
if (!localStorage.getItem(KEY)) whenLoaded(run);
