import { KEYS } from "./storage/storage.js";
import { cars } from "./car-core/cars.js";
import { loadCar, getCarId } from "./car-core/car.js";

const nav = document.getElementById("top-nav");
const menuBtn = document.getElementById("menu-btn");
const actions = document.getElementById("menu-actions");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const carsBtn = document.getElementById("cars-btn");
const carPanel = document.getElementById("car-panel");
const carGrid = document.getElementById("car-grid");
const carSearch = document.getElementById("car-search");

// open/close the car panel
function setCarPanel(open) {
  carPanel.classList.toggle("open", open);
  carPanel.setAttribute("aria-hidden", !open);
  carsBtn.classList.toggle("active", open);
}

// open/close the dock
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("menu-open");
  menuBtn.setAttribute("aria-expanded", open);
  actions.setAttribute("aria-hidden", !open);
  if (!open) setCarPanel(false);
});

document.addEventListener("pointerdown", (e) => {
  if (!nav.classList.contains("menu-open") || nav.contains(e.target)) return;
  nav.classList.remove("menu-open");
  menuBtn.setAttribute("aria-expanded", false);
  actions.setAttribute("aria-hidden", true);
});

// cars button the car panel
carsBtn.addEventListener("click", () => {
  setCarPanel(!carPanel.classList.contains("open"));
});

document.addEventListener("pointerdown", (e) => {
  if (!carPanel.classList.contains("open")) return;
  if (carPanel.contains(e.target) || carsBtn.contains(e.target)) return;
  setCarPanel(false);
});

// fullscreen
if (!document.documentElement.requestFullscreen) {
  fullscreenBtn.hidden = true;
} else {
  fullscreenBtn.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenBtn.classList.toggle("is-open", !!document.fullscreenElement);
  });
}

// car list
let currentId = localStorage.getItem(KEYS.car);
window.addEventListener("carchange", () => {
  currentId = getCarId();
  renderCars(carSearch.value);
});

let busy = false;

function renderCars(filter = "") {
  carGrid.innerHTML = "";
  cars
    .filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()))
    .forEach((c) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "car-card" + (c.id === currentId ? " active" : "");
      card.innerHTML = `<span>${c.name}</span><img src="${c.thumb}" alt="${c.name}">`;
      card.addEventListener("click", () => selectCar(c.id));
      carGrid.appendChild(card);
    });
}

async function selectCar(id) {
  if (busy || id === currentId) return;
  busy = true;

  const prev = currentId;
  currentId = id;
  renderCars(carSearch.value);
  setCarPanel(false);

  const ok = await loadCar(id, true);
  if (!ok) {
    currentId = prev;
    renderCars(carSearch.value);
  }
  busy = false;
}

carSearch.addEventListener("input", () => renderCars(carSearch.value));
window.addEventListener("sectionchange", () => setCarPanel(false));

renderCars();

// stop the fucking zoom in
const webglCanvas = document.getElementById("webgl");

window.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
    }
  },
  { passive: false },
);

["gesturestart", "gesturechange", "gestureend"].forEach((eventName) => {
  document.addEventListener(
    eventName,
    (e) => {
      e.preventDefault();
    },
    { passive: false },
  );
});

webglCanvas?.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length > 1) {
      e.preventDefault();
    }
  },
  { passive: false },
);

//FPS
const fpsElement = document.getElementById("fps-counter");

let frames = 0;
let lastTime = performance.now();

function updateFPS() {
  frames++;

  const now = performance.now();

  if (now - lastTime >= 500) {
    const fps = Math.round((frames * 1000) / (now - lastTime));

    fpsElement.textContent = `FPS: ${fps}`;

    frames = 0;
    lastTime = now;
  }

  requestAnimationFrame(updateFPS);
}

updateFPS();
