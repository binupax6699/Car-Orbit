import { renderer, composer, updateCamera } from "./scene.js";
import { loadModels, updateCarAnimations } from "./car-core/car.js";
import { drawPreview } from "./settings/settings.js";
import "./interact.js";
import "./scene/studio.js";
import "./ui.js";
import "./custom/custom.js";
import "./sections.js";
import "./start/start.js";
import "./car-core/rev/rev.js";

loadModels();

let last = performance.now();

renderer.setAnimationLoop((now) => {
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
  last = now;
  updateCarAnimations(dt);
  updateCamera();
  composer.render();
  drawPreview();
});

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
