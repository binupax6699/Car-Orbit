import { KEYS } from "./storage.js";
// saved paint for the Cars
const KEY = KEYS.mats;
const FIELDS = ["metalness", "roughness", "clearcoat"];

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    return {};
  }
}

// store one material group
export function saveMat(carId, name, mat) {
  if (!carId || !mat) return;
  const all = readAll();
  const car = (all[carId] ||= {});
  const v = { color: "#" + mat.color.getHexString() };
  FIELDS.forEach((f) => {
    if (f in mat) v[f] = mat[f];
  });
  car[name] = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch (e) {}
}

// saved values on a car materials
export function applyMats(carId, found) {
  const saved = readAll()[carId];
  if (!saved || !found) return;
  for (const name in saved) {
    const mats = found[name];
    if (!mats) continue;
    const s = saved[name];
    mats.forEach((m) => {
      if (s.color) m.color.set(s.color);
      FIELDS.forEach((f) => {
        if (typeof s[f] === "number" && f in m) m[f] = s[f];
      });
    });
  }
}
