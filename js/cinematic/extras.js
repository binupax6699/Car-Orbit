// full screen Show
import { COLORS } from "../glow-colors/colors.js";

const root = document.querySelector(".cine");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export let showing = false;
let busy = false;
let ours = false;
let play = null;

root.style.setProperty("--rainbow", [...COLORS, COLORS[0]].join());

export function fillSliders() {
  root.querySelectorAll("input.popup-slider").forEach((i) => {
    const pct = ((i.value - i.min) / (i.max - i.min)) * 100;
    i.style.setProperty("--val", pct + "%");
  });
}
root.addEventListener("input", fillSliders);

export async function openShow(seek, setPlaying) {
  if (busy || showing) return;
  busy = true;
  play = setPlaying;
  play(false);
  ours = !document.fullscreenElement;
  document.documentElement.requestFullscreen?.().catch(() => {});

  root.classList.add("black");
  await wait(700);
  showing = true;
  root.classList.add("show");
  seek(0);
  await wait(400);
  root.classList.remove("black");
  await wait(600);
  play(true);
  busy = false;
}

export async function closeShow() {
  if (busy || !showing) return;
  busy = true;
  play(false);
  root.classList.add("black");
  await wait(700);
  showing = false;
  root.classList.remove("show");
  if (ours && document.fullscreenElement) document.exitFullscreen();
  await wait(400);
  root.classList.remove("black");
  busy = false;
}

// click or Esc leaves the show
root.querySelector(".cine-pov").addEventListener("click", closeShow);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) closeShow();
});
window.addEventListener(
  "keydown",
  (e) => {
    if (!showing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === "Escape") closeShow();
  },
  true,
);
