export const ORBY_COLORS = [
  "#ffb854",
  "#ffe19c",
  "#ff5ec9",
  "#f53a8b",
  "#5953ff",
  "#5398ff",
  "#64b7ff",
];

const SPEED = 1.8;

export function createOrby(container) {
  if (!container) {
    return { start() {}, stop() {}, setProgress() {}, reset() {} };
  }

  const canvas = document.createElement("canvas");
  canvas.className = "orby-canvas";
  canvas.style.cssText =
    "width:100%;height:100%;display:block;pointer-events:none";
  const ctx = canvas.getContext("2d");

  const pct = document.createElement("span");
  pct.className = "orby-pct";
  pct.textContent = "0%";
  container.append(canvas, pct);

  let target = 0;
  let shown = 0;
  let raf = 0;
  let last = 0;
  let t = Math.random() * 20;

const rnd = (a, b) => a + Math.random() * (b - a);

function newSpot() {
  return {
    color: ORBY_COLORS[Math.floor(Math.random() * ORBY_COLORS.length)],
    x: rnd(0.3, 0.7),
    y: rnd(0.3, 0.7),
    dx: rnd(-0.2, 0.2),
    dy: rnd(-0.2, 0.2),
    life: rnd(1.8, 3.2),
    age: 0,
  };
}

// start at different ages so they don't fade together
const spots = Array.from({ length: 6 }, (_, i) => {
  const s = newSpot();
  s.age = (s.life * i) / 6;
  return s;
});

function paint(dt) {
  const size = Math.min(container.clientWidth, container.clientHeight);
  const px = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
  if (!px) return;
  if (canvas.width !== px) canvas.width = canvas.height = px;
  const c = px / 2;

  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, px, px);

  spots.forEach((s, i) => {
    s.age += dt;
    if (s.age >= s.life) s = spots[i] = newSpot();

    const k = s.age / s.life;
    const x = (s.x + s.dx * k) * px;
    const y = (s.y + s.dy * k) * px;
    const g = ctx.createRadialGradient(x, y, 0, x, y, px * 0.42);
    g.addColorStop(0, s.color);
    g.addColorStop(1, s.color + "00");

    ctx.globalAlpha = Math.sin(Math.PI * k);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
  });
  ctx.globalAlpha = 1;

  // soft see-through circle
  const mask = ctx.createRadialGradient(c, c, 0, c, c, c);
  mask.addColorStop(0, "rgba(0,0,0,0.85)");
  mask.addColorStop(0.5, "rgba(0,0,0,0.7)");
  mask.addColorStop(0.75, "rgba(0,0,0,0.3)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, px, px);
}

  function frame(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
    last = now;
    t += dt * SPEED;

    // smooth percentage
    shown += (target - shown) * Math.min(dt * 9, 1);
    if (Math.abs(target - shown) < 0.1) shown = target;
    pct.textContent = Math.round(shown * 100) + "%";

    paint(dt);
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
    },
    setProgress(v) {
      target = Math.min(1, Math.max(0, v));
    },
    reset() {
      target = shown = 0;
      pct.textContent = "0%";
    },
  };
}

// show/hide
function makeToggle(id) {
  const el = document.getElementById(id);
  const orb = createOrby(el);
  let timer = 0;
  return {
    show() {
      clearTimeout(timer);
      orb.reset();
      el?.classList.add("show");
      orb.start();
    },
    hide() {
      el?.classList.remove("show");
      clearTimeout(timer);
      timer = setTimeout(orb.stop, 700);
    },
    setProgress: orb.setProgress,
  };
}

export const orbyTop = makeToggle("orby-top");
export const orbyCorner = makeToggle("orby-corner");
export const orbyMain = {
  show() {}, hide() {}, start() {}, stop() {}, reset() {}, setProgress(v) {
    window.dispatchEvent(new CustomEvent("loadprogress", { detail: v }));
  },
};