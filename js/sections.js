import { orbyCorner } from "./loading/orby.js";
import { isSwapping } from "./car-core/car.js";

const fade = document.getElementById("fade");
const tabs = document.querySelectorAll(".section-tab");

let current = "home";
let busy = false;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function goSection(name) {
  if (busy || isSwapping() || name === current) return;
  busy = true;

  // fade to black, then the orby shows
  fade.classList.add("on");
  await wait(500);
  orbyCorner.show();

  // the scene look change will go here (step B)
  document.body.classList.toggle("section-custom", name === "custom");
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.section === name));
  current = name;
  window.dispatchEvent(new CustomEvent("sectionchange", { detail: name }));
  await wait(700);

  // fade back in
  orbyCorner.setProgress(1);
  await wait(300);
  orbyCorner.hide();
  fade.classList.remove("on");
  await wait(500);
  busy = false;
}

tabs.forEach((t) =>
  t.addEventListener("click", () => goSection(t.dataset.section)),
);
