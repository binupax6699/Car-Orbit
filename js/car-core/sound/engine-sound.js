// engine sound: one looping rpm sound
// pitch follows the rpm

const AC = window.AudioContext || window.webkitAudioContext;
const ctx = new AC();
const master = ctx.createGain();
master.connect(ctx.destination);

["pointerdown", "keydown", "touchend"].forEach((ev) =>
  window.addEventListener(ev, () => ctx.resume(), { capture: true }),
);

const cache = new Map();

function load(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(path)
        .then((r) => {
          if (!r.ok) throw new Error(r.status + " " + path);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b))
        .catch((e) => {
          console.warn("Engine sound missing:", e.message);
          return null;
        }),
    );
  }
  return cache.get(path);
}

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// loads the car sounds files
export async function loadEngine(cfg) {
  const [starter, start, idle, boostUp, boostDown, stop] = await Promise.all([
    load(cfg.starter),
    load(cfg.start),
    load(cfg.idle),
    load(cfg.boostUp),
    load(cfg.boostDown),
    load(cfg.stop),
  ]);
  return {
    starter,
    start,
    idle,
    boostUp,
    boostDown,
    stop,
    pitch: cfg.pitch ?? false,
    pitchMax: cfg.pitchMax ?? 2.2,
    idleRpm: cfg.idleRpm,
    redline: cfg.redline,
    overlap: cfg.overlap ?? 0.3,
  };
}

function voice(buf, loop = false) {
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  src.loop = loop;
  src.connect(g).connect(master);
  return { src, g };
}

function ramp(v, to, secs) {
  const t = ctx.currentTime;
  v.g.gain.cancelScheduledValues(t);
  v.g.gain.setValueAtTime(v.g.gain.value, t);
  v.g.gain.linearRampToValueAtTime(to, t + secs);
}

function fadeIn(v, secs) {
  v.g.gain.setValueAtTime(0, ctx.currentTime);
  ramp(v, 1, secs);
}

function fadeOut(v, secs = 0.15) {
  if (!v) return;
  ramp(v, 0, secs);
  try {
    v.src.stop(ctx.currentTime + secs);
  } catch (e) {}
}

export function createEngine(s) {
  const IDLE_UNDER_GAS = 0.5;
  const SCRUB_EVERY = 0.04;
  const FALL_MARGIN = 50;
  const DUCK_HOLD = 1.0;

  let starterV = null;
  let startV = null;
  let idleV = null;
  let boostV = null;
  let boostKind = null;
  let scrubClock = 0;
  let duckLeft = 0;
  let ducked = false;

  function pressStarter() {
    ctx.resume();
    releaseStarter();
    if (!s.starter) return;
    starterV = voice(s.starter);
    starterV.src.start();
  }

  function releaseStarter() {
    fadeOut(starterV);
    starterV = null;
  }

  function startCrank() {
    if (starterV) fadeOut(starterV, s.overlap);
    starterV = null;
    if (!s.start) return 1000;
    startV = voice(s.start);
    startV.src.start();
    return Math.max(0, s.start.duration - s.overlap) * 1000;
  }

  function startIdle() {
    if (!s.idle) return;
    fadeOut(startV, s.overlap);
    startV = null;
    idleV = voice(s.idle, true);
    fadeIn(idleV, s.overlap);
    idleV.src.start();
  }

  function boostBuf(kind) {
    return kind === "up" ? s.boostUp : s.boostDown;
  }

  function boostPos(buf, rpm) {
    const p = clamp(rpm / s.redline, 0, 1);
    return p * Math.max(0, buf.duration - 0.1);
  }

  function scrubBoost(kind, rpm, fast) {
    const buf = boostBuf(kind);
    if (!buf) return;
    const old = boostV;
    boostV = voice(buf);
    fadeIn(boostV, fast ? 0.1 : 0.03);
    boostV.src.start(0, boostPos(buf, rpm));
    if (old) fadeOut(old, 0.03);
  }

  function update(running, rpm, gas, dt, idleNow) {
    if (!running || !idleV) return;

    const falling = !gas && rpm > idleNow + FALL_MARGIN;

    duckLeft = gas ? DUCK_HOLD : Math.max(0, duckLeft - dt);
    const duck = gas || falling || duckLeft > 0;
    if (duck !== ducked) {
      ducked = duck;
      ramp(idleV, duck ? IDLE_UNDER_GAS : 1, duck ? 0.15 : 0.5);
    }

    let kind = null;
    if (gas && s.boostUp) kind = "up";
    else if (falling && s.boostDown) kind = "down";

    if (kind !== boostKind) {
      boostKind = kind;
      if (kind) {
        scrubClock = SCRUB_EVERY;
        scrubBoost(kind, rpm, true);
      } else {
        fadeOut(boostV, 0.1);
        boostV = null;
      }
      return;
    }

    if (!kind) return;
    scrubClock -= dt;
    if (scrubClock <= 0) {
      scrubClock = SCRUB_EVERY;
      scrubBoost(kind, rpm, false);
    }
  }

  function stop() {
    boostKind = null;
    duckLeft = 0;
    ducked = false;
    [starterV, startV, idleV, boostV].forEach((v) => fadeOut(v));
    starterV = startV = idleV = boostV = null;
  }

  function shutdown() {
    stop();
    if (s.stop) {
      const v = voice(s.stop);
      v.src.start();
    }
  }

  return {
    pressStarter,
    releaseStarter,
    startCrank,
    startIdle,
    update,
    stop,
    shutdown,
  };
}
