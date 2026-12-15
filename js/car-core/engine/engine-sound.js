// engine sound

const AC = window.AudioContext || window.webkitAudioContext;
const ctx = new AC();

const master = ctx.createGain();
const tone = ctx.createBiquadFilter();
tone.type = "lowpass";
tone.frequency.value = 18000;
const volume = ctx.createGain();
const dry = ctx.createGain();
dry.gain.value = 0.8;
const verb = ctx.createConvolver();
verb.buffer = makeRoom(2.2, 2.5);
const wet = ctx.createGain();
wet.gain.value = 0.2;

const panner = ctx.createPanner();
panner.panningModel = "HRTF";
panner.distanceModel = "inverse";
panner.rolloffFactor = 1;

master.connect(panner).connect(tone).connect(volume);
volume.connect(dry).connect(ctx.destination);
volume.connect(verb).connect(wet).connect(ctx.destination);

function makeRoom(seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

export function setSpatial(listener, source, ref) {
  const t = ctx.currentTime;
  const k = 0.02;
  const l = ctx.listener;

  l.positionX.setTargetAtTime(listener.pos.x, t, k);
  l.positionY.setTargetAtTime(listener.pos.y, t, k);
  l.positionZ.setTargetAtTime(listener.pos.z, t, k);
  l.forwardX.setTargetAtTime(listener.fwd.x, t, k);
  l.forwardY.setTargetAtTime(listener.fwd.y, t, k);
  l.forwardZ.setTargetAtTime(listener.fwd.z, t, k);
  l.upX.setTargetAtTime(listener.up.x, t, k);
  l.upY.setTargetAtTime(listener.up.y, t, k);
  l.upZ.setTargetAtTime(listener.up.z, t, k);

  panner.positionX.setTargetAtTime(source.x, t, k);
  panner.positionY.setTargetAtTime(source.y, t, k);
  panner.positionZ.setTargetAtTime(source.z, t, k);
  panner.refDistance = ref;

  // far away
  const dist = Math.hypot(
    listener.pos.x - source.x,
    listener.pos.y - source.y,
    listener.pos.z - source.z,
  );
  const far = clamp((dist / ref - 1) / 3, 0, 1);
  tone.frequency.setTargetAtTime(18000 - 15000 * far, t, 0.1);
  wet.gain.setTargetAtTime(0.2 + 0.2 * far, t, 0.1);
}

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

// loads the car sound files
export async function loadEngine(cfg) {
  const [starter, start, idle, boostUp, boostDown, stop, pops] =
    await Promise.all([
      load(cfg.starter),
      load(cfg.start),
      load(cfg.idle),
      load(cfg.boostUp),
      load(cfg.boostDown),
      load(cfg.stop),
      cfg.pops ? load(cfg.pops) : null,
    ]);
  return {
    starter,
    start,
    idle,
    boostUp,
    boostDown,
    stop,
    pops,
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

  function pop(strength = 1) {
    if (!s.pops) return;
    const v = voice(s.pops);
    v.g.gain.value = clamp(strength, 0, 1) * 0.9;
    v.src.playbackRate.value = 0.9 + Math.random() * 0.2;
    v.src.start();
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
    pop,
  };
}
