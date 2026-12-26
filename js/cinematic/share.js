// export and import the camera setup as .json
import * as R from "./rig.js";
import { tl } from "./timeline.js";

const root = document.querySelector(".cine");
const input = document.createElement("input");
input.type = "file";
input.accept = ".json,application/json";
input.hidden = true;
document.body.append(input);

root
  .querySelector('[data-io="import"]')
  .addEventListener("click", () => input.click());

root.querySelector('[data-io="export"]').addEventListener("click", () => {
  const json = JSON.stringify(
    { app: "car-orbit", cam: R.cam, data: R.data },
    null,
    2,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = "car-orbit-camera.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

input.addEventListener("change", async () => {
  try {
    const o = JSON.parse(await input.files[0].text());
    const ok =
      o.app === "car-orbit" &&
      Array.isArray(o.cam?.aim) &&
      R.CH.every((c) => Array.isArray(o.data?.keys?.[c]));
    if (!ok) throw new Error("wrong file");

    R.mark();
    Object.assign(R.cam, o.cam);
    Object.assign(R.data, o.data);
    R.applyCam();
    R.save();
    tl.sel.clear();
    tl.zoom = tl.scroll = 0;
    tl.seek(0);
  } catch (e) {
    alert("That is not a Car Orbit camera file.");
  }
  input.value = "";
});
