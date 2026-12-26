import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

// RENDERER
const canvas = document.querySelector("#webgl");
export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});

renderer.setSize(innerWidth, innerHeight, false);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// SCENE
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// LOOK
const pmrem = new THREE.PMREMGenerator(renderer);
scene.fog = new THREE.Fog(0x000000, 1e6, 2e6);

let currentLook = null;
let envTarget = null;
let envQueued = false;
let floorWanted = true;
let platform = null;
let platformWanted = true;

function buildEnv() {
  envQueued = false;
  const old = envTarget;
  envTarget = pmrem.fromScene(currentLook.env);
  scene.environment = envTarget.texture;
  old?.dispose();
}

export function refreshEnv(instant = false) {
  if (instant) return buildEnv();
  if (envQueued) return;
  envQueued = true;
  requestAnimationFrame(buildEnv);
}

export function syncLook() {
  const f = currentLook.fog;
  scene.background.copy(currentLook.background);
  scene.fog.color.copy(currentLook.background);
  scene.fog.near = f.near;
  scene.fog.far = f.far;
}

export function setLook(look) {
  if (currentLook) scene.remove(currentLook.group);
  currentLook = look;
  scene.add(look.group);
  floorWanted = look.floor;
  platformWanted = look.platform;
  if (platform) platform.visible = platformWanted;
  syncFloor();
  syncLook();
  refreshEnv(true);
}

export function setPlatform(obj) {
  platform = obj;
  obj.visible = platformWanted;
  scene.add(obj);
}

// REFLECTIVE FLOOR
const FLOOR_STRENGTH = 0.5;
const FLOOR_TINT = 0x6e6e6e;
const FLOOR_HEIGHT = -0.015;
const FLOOR_BLUR = 0.0015;

let floorMesh = null;
let reflectionsOn = true;

function syncFloor() {
  if (floorMesh) floorMesh.visible = reflectionsOn && floorWanted;
}

export const reflectionHook = { fn: null };
export function addReflectiveFloor(box) {
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const quality = Math.min(devicePixelRatio, 1);

  const floorSizeMultiplier = 2;
  const floor = new Reflector(
    new THREE.PlaneGeometry(
      size.x * floorSizeMultiplier,
      size.z * floorSizeMultiplier,
    ),
    {
      textureWidth: Math.round(innerWidth * quality),
      textureHeight: Math.round(innerHeight * quality),
      color: FLOOR_TINT,
      clipBias: 0.0001,
    },
  );

  floor.camera.minDistance = 0.001;
  const originalOnBeforeRender = floor.onBeforeRender;
  floor.onBeforeRender = function (renderer, scene, camera) {
    reflectionHook.fn?.(true);
    originalOnBeforeRender.call(this, renderer, scene, camera);
    reflectionHook.fn?.(false);
  };

  floor.material.transparent = true;
  floor.material.fragmentShader = floor.material.fragmentShader.replace(
    "gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );",
    "gl_FragColor = vec4( blendOverlay( base.rgb, color ), " +
      FLOOR_STRENGTH.toFixed(2) +
      " );",
  );
  floor.material.needsUpdate = true;

  floor.material.fragmentShader = floor.material.fragmentShader.replace(
    "vec4 base = texture2DProj( tDiffuse, vUv );",
    `vec4 base = vec4(0.0);
     vec2 uv = vUv.xy / vUv.w;
     for (int x = -2; x <= 2; x++) {
       for (int y = -2; y <= 2; y++) {
         base += texture2D(tDiffuse, uv + vec2(float(x), float(y)) * ${FLOOR_BLUR.toFixed(4)});
       }
     }
     base /= 25.0;`,
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center.x, FLOOR_HEIGHT, center.z);
  scene.add(floor);
  floorMesh = floor;
  syncFloor();
}

// CAMERA
export const camera = new THREE.PerspectiveCamera(
  45, // in settings (FOV)
  innerWidth / innerHeight,
  0.1,
  1000,
);

camera.position.set(6, 2, 8);

// BLOOM
const BLOOM_STRENGTH = 0.3;
const BLOOM_RADIUS = 1;
const BLOOM_THRESHOLD = 1;

const composerTarget = new THREE.WebGLRenderTarget(innerWidth, innerHeight, {
  type: THREE.HalfFloatType,
  samples: 2,
  depthTexture: new THREE.DepthTexture(innerWidth, innerHeight),
});

export const composer = new EffectComposer(renderer, composerTarget);
composer.setSize(innerWidth, innerHeight);
export const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

// MOTION BLUR
const MB_SHUTTER = 1 / 75;
const MB_MAX = 0.06;
const MB_SAMPLES = matchMedia("(pointer: coarse)").matches ? 10 : 20;

export let mbAmount = 1;

// Ambient Occlusion
const AO_STRENGTH = 2;
const AO_RADIUS = 0.1;
const AO_SAMPLES = matchMedia("(pointer: coarse)").matches ? 8 : 12;

export const motionHook = { get: null };

const velTarget = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,
});

const velMat = new THREE.ShaderMaterial({
  uniforms: {
    uPrevModel: { value: new THREE.Matrix4() },
    uPrevViewProj: { value: new THREE.Matrix4() },
  },
  vertexShader: `
    uniform mat4 uPrevModel;
    uniform mat4 uPrevViewProj;
    varying vec4 vCurr;
    varying vec4 vPrev;
    void main() {
      vec4 p = vec4(position, 1.0);
      vCurr = projectionMatrix * modelViewMatrix * p;
      vPrev = uPrevViewProj * uPrevModel * p;
      gl_Position = vCurr;
    }
  `,
  fragmentShader: `
    varying vec4 vCurr;
    varying vec4 vPrev;
    void main() {
      vec2 a = vCurr.xy / vCurr.w;
      vec2 b = vPrev.xy / max(vPrev.w, 0.0001);
      gl_FragColor = vec4(a - b, 0.0, 1.0);
    }
  `,
  side: THREE.DoubleSide,
});

const holdMat = new THREE.ShaderMaterial({
  vertexShader: `
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    void main() { gl_FragColor = vec4(0.0); }
  `,
  side: THREE.DoubleSide,
});

const motionPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    tVel: { value: velTarget.texture },
    uUseVel: { value: 0 },
    uInvViewProj: { value: new THREE.Matrix4() },
    uPrevViewProj: { value: new THREE.Matrix4() },
    uNear: { value: 0.1 },
    uFar: { value: 100 },
    uStrength: { value: 0 },
    uProj: { value: new THREE.Matrix4() },
    uInvProj: { value: new THREE.Matrix4() },
    uRadius: { value: AO_RADIUS },
    uAOStrength: { value: AO_STRENGTH },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform sampler2D tVel;
    uniform float uUseVel;
    uniform mat4 uInvViewProj;
    uniform mat4 uPrevViewProj;
    uniform mat4 uProj;
    uniform mat4 uInvProj;
    uniform float uRadius;
    uniform float uAOStrength;
    uniform float uNear;
    uniform float uFar;
    uniform float uStrength;
    varying vec2 vUv;

    float viewDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }

    vec3 viewPos(vec2 uv, float d) {
      vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      return v.xyz / v.w;
    }

    // ambient occlusion from the depth buffer (1 = no shade)
    float ambientOcclusion(float d0) {
      vec3 p = viewPos(vUv, d0);
      vec3 dx = dFdx(p);
      vec3 dy = dFdy(p);
      if (d0 >= 1.0 || uAOStrength <= 0.0) return 1.0;

      vec3 n = normalize(cross(dx, dy));
      vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
      vec3 b = cross(n, t);

      float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      float occ = 0.0;

      for (int i = 0; i < ${AO_SAMPLES}; i++) {
        float h = (float(i) + 0.5) / float(${AO_SAMPLES});
        float phi = noise * 6.2831853 + float(i) * 2.3999632;
        float sinT = sqrt(h);
        vec3 dir = t * cos(phi) * sinT + b * sin(phi) * sinT + n * sqrt(1.0 - h);
        float len = mix(0.15, 1.0, fract(h * 5.37 + noise));
        vec3 sp = p + dir * len * uRadius;

        vec4 pr = uProj * vec4(sp, 1.0);
        vec2 suv = pr.xy / pr.w * 0.5 + 0.5;
        float sd = texture2D(tDepth, suv).x;
        float sz = viewPos(suv, sd).z;

        float range = smoothstep(0.0, 1.0, uRadius / max(abs(p.z - sz), 0.0001));
        if (sz >= sp.z + uRadius * 0.03) occ += range;
      }
      return 1.0 - clamp(occ / float(${AO_SAMPLES}) * uAOStrength, 0.0, 1.0);
    }

    void main() {
      vec4 center = texture2D(tDiffuse, vUv);
      float d0 = texture2D(tDepth, vUv).x;
      float ao = ambientOcclusion(d0);

      vec2 vel;
      vec4 ov = texture2D(tVel, vUv);
      if (uUseVel > 0.5 && ov.a > 0.5) {
        // a moving part: its own movement (camera included)
        vel = ov.xy * 0.5 * uStrength;
      } else {
        // everything else: only the camera moved
        vec4 clip = vec4(vUv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
        vec4 wp = uInvViewProj * clip;
        wp /= wp.w;
        vec4 pc = uPrevViewProj * wp;
        vec2 prevNdc = pc.xy / max(pc.w, 0.0001);
        vel = (clip.xy - prevNdc) * 0.5 * uStrength;
      }

      float len = length(vel);
      if (len < 0.0004) { gl_FragColor = vec4(center.rgb * ao, center.a); return; } // barely moving, skip
      if (len > ${MB_MAX.toFixed(3)}) vel *= ${MB_MAX.toFixed(3)} / len;

      // blur along the movement, only with pixels at a similar depth,
      // so silhouettes stay crisp and nothing bleeds over the car
      float z0 = viewDepth(d0);
      float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      vec4 sum = center;
      float wsum = 1.0;
      for (int i = 0; i < ${MB_SAMPLES}; i++) {
        float t = (float(i) + j) / float(${MB_SAMPLES}) - 0.5;
        vec2 uv = vUv + vel * t;
        float zs = viewDepth(texture2D(tDepth, uv).x);
        float w = 1.0 - smoothstep(0.03, 0.12, abs(zs - z0) / z0);
        sum += texture2D(tDiffuse, uv) * w;
        wsum += w;
      }
      vec4 blurred = sum / wsum;
      gl_FragColor = vec4(blurred.rgb * ao, blurred.a);
    }
  `,
});

let motionFrame = 0;
const clearTmp = new THREE.Color();

function renderVelocity(renderer, car, w, h) {
  const { meshes, movers } = car.userData;
  const wires = car.userData.wires || [];
  if (velTarget.width !== w || velTarget.height !== h) velTarget.setSize(w, h);

  velMat.uniforms.uPrevViewProj.value.copy(
    motionPass.uniforms.uPrevViewProj.value,
  );

  const saved = meshes.map((m) => m.material);
  const wireVis = wires.map((x) => x.visible);
  const hidden = [];
  wires.forEach((x) => {
    x.visible = false;
  });

  meshes.forEach((m, i) => {
    if (movers.has(m)) {
      if (!m.userData.prevM || m.userData.prevF !== motionFrame - 1) {
        m.userData.prevM = m.matrixWorld.clone();
      }
      m.material = velMat;
      m.onBeforeRender = function (r, s, c, g, material) {
        material.uniforms.uPrevModel.value.copy(this.userData.prevM);
        material.uniformsNeedUpdate = true;
      };
    } else if (saved[i].transparent) {
      if (m.visible) {
        m.visible = false;
        hidden.push(m);
      }
    } else {
      m.material = holdMat;
    }
  });

  const prevTarget = renderer.getRenderTarget();
  renderer.getClearColor(clearTmp);
  const prevAlpha = renderer.getClearAlpha();

  renderer.setRenderTarget(velTarget);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(car, camera);

  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(clearTmp, prevAlpha);

  meshes.forEach((m, i) => {
    m.material = saved[i];
    if (movers.has(m)) {
      delete m.onBeforeRender;
      m.userData.prevM.copy(m.matrixWorld);
      m.userData.prevF = motionFrame;
    }
  });
  hidden.forEach((m) => {
    m.visible = true;
  });
  wires.forEach((x, i) => {
    x.visible = wireVis[i];
  });
}

const motionRender = motionPass.render.bind(motionPass);
motionPass.render = (
  renderer,
  writeBuffer,
  readBuffer,
  deltaTime,
  maskActive,
) => {
  const u = motionPass.uniforms;
  u.tDepth.value = readBuffer.depthTexture;

  const car = motionHook.get?.();
  if (car) {
    renderVelocity(renderer, car, readBuffer.width, readBuffer.height);
    u.uUseVel.value = 1;
  } else {
    u.uUseVel.value = 0;
  }
  motionRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
};
composer.addPass(motionPass);

const prevViewProj = new THREE.Matrix4();
const currViewProj = new THREE.Matrix4();
let hasPrev = false;
let lastT = performance.now();

function updateMotionBlur() {
  const now = performance.now();
  const dt = Math.min(Math.max((now - lastT) / 1000, 1 / 240), 1 / 20);
  lastT = now;
  motionFrame++;
  camera.updateMatrixWorld();
  currViewProj.multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );

  let diff = 0;
  if (hasPrev) {
    for (let i = 0; i < 16; i++)
      diff += Math.abs(currViewProj.elements[i] - prevViewProj.elements[i]);
  }
  const partMoving = !!motionHook.get?.();
  const moving = hasPrev && (partMoving || diff > 5e-4);

  const u = motionPass.uniforms;
  u.uPrevViewProj.value.copy(prevViewProj);
  u.uInvViewProj.value.copy(currViewProj).invert();
  u.uProj.value.copy(camera.projectionMatrix);
  u.uInvProj.value.copy(camera.projectionMatrixInverse);
  u.uNear.value = camera.near;
  u.uFar.value = camera.far;
  u.uStrength.value = moving ? (MB_SHUTTER * mbAmount) / dt : 0;

  prevViewProj.copy(currViewProj);
  hasPrev = true;
}

export const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  BLOOM_STRENGTH,
  BLOOM_RADIUS,
  BLOOM_THRESHOLD,
);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// CONTROLS
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.target.set(0, 0.1, 0);
controls.update();

// FIT CAMERA
let minCameraHeight = 0.5;

export function frameCamera(carSize, keepView = false) {
  camera.near = carSize / 200;
  camera.far = carSize * 100;
  camera.updateProjectionMatrix();
  motionPass.uniforms.uRadius.value = carSize * AO_RADIUS;
  hasPrev = false;

  const targetY = carSize * 0.12;
  controls.minDistance = carSize * 0.55;
  fitSize = carSize;
  updateZoomLimit();
  minCameraHeight = carSize * 0.03;

  if (keepView) {
    camera.position.y += targetY - controls.target.y;
    controls.target.y = targetY;
  } else {
    controls.target.set(0, targetY, 0);
    const dist = carSize * (camera.aspect >= 1 ? 1 : 3);
    camera.position.set(dist, carSize * 0.01, 0);
  }
  controls.update();
}

// max zoom out
const MAX_ZOOM = 2;
let fitSize = 1;

function updateZoomLimit() {
  const a = Math.max(Math.min(camera.aspect, 1), 0.4);
  controls.maxDistance = (fitSize * MAX_ZOOM) / a;
}

// CAR CENTERING
export const focus = { box: null };
const CENTER_SPEED = 0.05;
const CENTER_DEADZONE = 0.002;
const corner = new THREE.Vector3();
const right = new THREE.Vector3();

export let centerCar_on = true;
export function setCenterCar(on) {
  centerCar_on = on;
}

// off: slide the pivot back to the car, so the view is the normal one again
function releaseCenter() {
  const dx = -controls.target.x;
  const dz = -controls.target.z;
  if (dx === 0 && dz === 0) return;
  const k = Math.abs(dx) + Math.abs(dz) < 0.001 ? 1 : 0.08;
  camera.position.x += dx * k;
  camera.position.z += dz * k;
  controls.target.x += dx * k;
  controls.target.z += dz * k;
}

// slide the view sideways so the car stays in the middle of the screen
function centerCar() {
  if (!centerCar_on) {
    releaseCenter();
    return;
  }
  if (!focus.box) return;
  camera.updateMatrixWorld();

  const { min, max } = focus.box;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < 8; i++) {
    corner.set(
      i & 1 ? max.x : min.x,
      i & 2 ? max.y : min.y,
      i & 4 ? max.z : min.z,
    );
    corner.applyMatrix4(camera.matrixWorldInverse);
    if (corner.z > -camera.near) return;
    corner.applyMatrix4(camera.projectionMatrix);
    lo = Math.min(lo, corner.x);
    hi = Math.max(hi, corner.x);
  }

  const mid = (lo + hi) / 2;
  if (Math.abs(mid) < CENTER_DEADZONE) return;

  const dist = camera.position.distanceTo(controls.target);
  const half =
    Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * dist;
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  right.y = 0;
  right.normalize().multiplyScalar(mid * half * CENTER_SPEED);
  camera.position.add(right);
  controls.target.add(right);
}

// PER-FRAME CAMERA UPDATE
export function updateCamera() {
  const dist = camera.position.distanceTo(controls.target);
  const limit = (minCameraHeight - controls.target.y) / dist;
  controls.maxPolarAngle = Math.acos(THREE.MathUtils.clamp(limit, -1, 1));
  controls.update();
  centerCar();
  updateMotionBlur();
}

// SETTINGS (use in settings.js)
export function setPixelRatio(v) {
  if (renderer.getPixelRatio() === v) return;
  renderer.setPixelRatio(v);
  composer.setPixelRatio(v);
  onResize();
}

export function setFov(v) {
  camera.fov = v;
  camera.updateProjectionMatrix();
}

export function setExposure(v) {
  renderer.toneMappingExposure = v;
}

export function setBloom(v) {
  bloom.strength = v;
  bloom.enabled = v > 0;
}

export function setMotionBlur(v) {
  mbAmount = v;
}

export function setAO(v) {
  motionPass.uniforms.uAOStrength.value = v;
}

export function setReflections(on) {
  reflectionsOn = on;
  syncFloor();
}

// RESIZE
function onResize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;

  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  updateZoomLimit();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);

  const q = Math.min(devicePixelRatio, 1);
  floorMesh?.getRenderTarget().setSize(Math.round(w * q), Math.round(h * q));
}

new ResizeObserver(onResize).observe(canvas);
