import * as THREE from "three";
import { focus } from "../scene.js";

const FLOOR_Y = -0.015;
const BACKDROP = 0.45;
const BACKDROP_MAX = 0.6;
const FOG_NEAR = 4;
const FOG_FAR = 14;

// soft round cute shadow
function radial(stops) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([p, col]) => grad.addColorStop(p, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const flat = (map, extra) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map, ...extra }),
  );

export function makeScene2() {
  const pool = radial([
    [0, "rgb(255,255,255)"],
    [0.25, "rgb(230,230,230)"],
    [1, "rgb(170,170,170)"],
  ]);
  const floor = flat(pool);
  const shadow = flat(
    radial([
      [0, "rgba(0,0,0,0.75)"],
      [0.5, "rgba(0,0,0,0.4)"],
      [1, "rgba(0,0,0,0)"],
    ]),
    { transparent: true, depthWrite: false },
  );
  floor.rotation.x = shadow.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  shadow.position.y = FLOOR_Y + 0.005;

  const group = new THREE.Group();
  group.add(floor, shadow);

  // a soft cute dome
  const env = new THREE.Scene();
  const domeMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  const panelMat = new THREE.MeshBasicMaterial();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 8), domeMat));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(14, 3), panelMat);
  top.rotation.x = Math.PI / 2;
  top.position.set(0, 6, 0);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), panelMat);
  side.rotation.y = -Math.PI / 2;
  side.position.set(7, 3, 0);
  env.add(top, side);

  const look = {
    group,
    env,
    floor: false,
    platform: false,
    background: new THREE.Color(),
    fog: { near: 1e6, far: 2e6 },

    update(color, k) {
      look.background.copy(color).multiplyScalar(BACKDROP * k);
      look.background.r = Math.min(look.background.r, BACKDROP_MAX);
      look.background.g = Math.min(look.background.g, BACKDROP_MAX);
      look.background.b = Math.min(look.background.b, BACKDROP_MAX);
      floor.material.color.copy(look.background).multiplyScalar(1.5);
      domeMat.color.copy(color).multiplyScalar(0.5 * k);
      panelMat.color.copy(color).multiplyScalar(10 * k);
    },

    // sizes follow car
    fit() {
      const box = focus.box;
      if (!box) return;
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const big = Math.max(size.x, size.y, size.z);
      floor.scale.set(big * 40, big * 40, 1);
      floor.position.x = shadow.position.x = center.x;
      floor.position.z = shadow.position.z = center.z;
      shadow.scale.set(size.x * 1.5, size.z * 1.5, 1);
      look.fog.near = big * FOG_NEAR;
      look.fog.far = big * FOG_FAR;
    },
  };
  return look;
}
