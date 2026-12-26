import { loadModels, updateCarAnimations } from "./car-core/car.js";
import { renderer, composer, updateCamera } from "./scene.js";
import { updateCinematic } from "./cinematic/cinematic.js";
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
  const full = updateCinematic(dt);
  if (!full) composer.render();
  drawPreview();
});
