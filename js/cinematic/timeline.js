// timeline: ruler, keyframes, audio lane
import { data, clips, snap, mark, save, CH } from "./rig.js";

export const tl = {
  time: 0,
  zoom: 0,
  scroll: 0,
  sel: new Set(),
  clip: null,
  snap: true,
};
let bar;

const ROWS = [
  ["Camera",   "#ffffff", ["x", "y", "z", "roll"]],
  ["Lens",     "#b0b0b0", ["lens"]],
  ["Track to", "#636363", ["aim"]],
];

const LEFT = 70;
const RULER = 26;
const ROW = 30;
const AUDIO = RULER + ROWS.length * ROW + 8;

const cv = document.querySelector(".cine-canvas");
const g = cv.getContext("2d");
const X = (t) => LEFT + (t - tl.scroll) * tl.zoom;
const T = (x) => (x - LEFT) / tl.zoom + tl.scroll;

export const clock = (t) =>
  `${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(1).padStart(4, "0")}`;

function magnet(t, skip) {
  if (!tl.snap) return t;
  const points = [
    ...CH.flatMap((c) =>
      data.keys[c].filter((k) => !skip?.has?.(k)).map((k) => k.t),
    ),
    ...clips
      .filter((c) => c !== skip)
      .flatMap((c) => [c.start, c.start + c.dur]),
  ];
  return points.find((p) => Math.abs(p - t) * tl.zoom < 8) ?? Math.round(t);
}

export function draw() {
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  const r = devicePixelRatio;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) {
    cv.width = Math.round(w * r);
    cv.height = Math.round(h * r);
  }
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, w, h);
  g.font = `11px ${getComputedStyle(cv).fontFamily}`;
  tl.zoom ||= (w - LEFT - 30) / data.end;

  g.fillStyle = "#262626";
  g.fillRect(0, 0, w, RULER);
  const step =
    [0.5, 1, 2, 5, 10, 15, 30, 60].find((s) => s * tl.zoom > 60) || 120;
  for (let t = Math.floor(tl.scroll / step) * step; X(t) < w; t += step) {
    g.fillStyle = "#999";
    g.fillText(clock(t), X(t) + 4, 17);
    g.fillStyle = "#ffffff14";
    g.fillRect(X(t), RULER, 1, h);
  }
  g.fillStyle = "#ffffff0d";
  g.fillRect(X(data.end), RULER, w, h);

  const high = Math.max(h - AUDIO - 18, 24);
  clips.forEach((c) => {
    const a = X(c.start);
    const b = X(c.start + c.dur);
    g.fillStyle = "#333";
    g.fillRect(a, AUDIO, b - a, high);
    g.fillStyle = "#aaa";
    for (let px = Math.max(a, LEFT); px < Math.min(b, w); px += 2) {
      const p = c.peaks[Math.floor((c.off + T(px) - c.start) * 100)] || 0;
      g.fillRect(px, AUDIO + (high - p * high) / 2, 1, p * high + 1);
    }
    g.fillStyle = "#fff";
    g.fillText(c.name, Math.max(a, LEFT) + 6, AUDIO + 12);
    g.strokeStyle = c === tl.clip ? "#ff4141" : "#000";
    g.strokeRect(a, AUDIO, b - a, high);
  });

  ROWS.forEach(([, color, chs], i) => {
    const y = RULER + 4 + i * ROW + ROW / 2;
    chs.forEach((c) =>
      data.keys[c].forEach((k) => {
        const x = X(k.t);
        g.fillStyle = tl.sel.has(k) ? "#ff4141" : color;
        g.beginPath();
        g.moveTo(x, y - 9);
        g.lineTo(x + 9, y);
        g.lineTo(x, y + 9);
        g.lineTo(x - 9, y);
        g.fill();
      }),
    );
  });

  // row names
  g.fillStyle = "#000";
  g.fillRect(0, RULER, LEFT - 8, h);
  ROWS.forEach(([name, color], i) => {
    g.fillStyle = color;
    g.fillText(name, 10, RULER + 8 + i * ROW + ROW / 2);
  });
  g.fillStyle = "#999";
  g.fillText("Audio", 10, AUDIO + 14);

  const view = (w - LEFT - 10) / tl.zoom;
  const total = Math.max(data.end, tl.scroll + view);
  bar = { k: (w - LEFT - 10) / total, view, max: total - view };
  g.fillStyle = "#1d1d1d";
  g.fillRect(LEFT, h - 11, w - LEFT - 10, 8);
  g.fillStyle = "#777";
  g.beginPath();
  g.roundRect(LEFT + tl.scroll * bar.k, h - 11, view * bar.k, 8, 4);
  g.fill();

  if (drag?.box) {
    g.fillStyle = "#ffffff1f";
    g.strokeStyle = "#fff";
    g.fillRect(drag.x, drag.y, drag.x2 - drag.x, drag.y2 - drag.y);
    g.strokeRect(drag.x, drag.y, drag.x2 - drag.x, drag.y2 - drag.y);
  }

  const px = X(tl.time);
  if (px < LEFT) return;
  g.fillStyle = "#fff";
  g.fillRect(px - 1, 6, 2, h);
  g.beginPath();
  g.roundRect(px - 26, 4, 52, 18, 9);
  g.fill();
  g.fillStyle = "#000";
  g.textAlign = "center";
  g.fillText(clock(tl.time), px, 17);
  g.textAlign = "start";
}

export function remove() {
  if (!tl.sel.size && !tl.clip) return;
  mark();
  CH.forEach(
    (c) => (data.keys[c] = data.keys[c].filter((k) => !tl.sel.has(k))),
  );
  if (tl.clip) clips.splice(clips.indexOf(tl.clip), 1);
  tl.sel.clear();
  tl.clip = null;
  save();
}

let drag = null;

cv.addEventListener("pointerdown", (e) => {
  const x = e.offsetX;
  const y = e.offsetY;
  const t = T(x);
  cv.setPointerCapture(e.pointerId);
  if (y > cv.clientHeight - 15) {
    const at = (x - LEFT) / bar.k;
    if (at < tl.scroll || at > tl.scroll + bar.view)
      tl.scroll = Math.min(Math.max(at - bar.view / 2, 0), bar.max);
    drag = { bar: true, x, scroll: tl.scroll, k: bar.k, max: bar.max };
    return;
  }
  if (e.button === 1 || e.altKey) {
    drag = { keys: [...tl.sel].map((k) => [k, k.t]), t, base: hits[0].t };
    drag = {
      c,
      edge,
      t,
      o: { ...c },
      base: edge === "right" ? c.start + c.dur : c.start,
    };
    tl.seek(magnet(t));
  }

  const row = y > RULER && y < AUDIO && ROWS[Math.floor((y - RULER - 4) / ROW)];
  if (row) {
    const hits = row[2].flatMap((c) =>
      data.keys[c].filter((k) => Math.abs(X(k.t) - x) < 10),
    );
    if (hits.length) {
      if (!e.shiftKey && !hits.every((k) => tl.sel.has(k))) tl.sel.clear();
      hits.forEach((k) => tl.sel.add(k));
      tl.clip = null;
      drag = { keys: [...tl.sel].map((k) => [k, k.t]), t };
      return;
    }
  }
  if (y > RULER && y < AUDIO) {
    if (!e.shiftKey) tl.sel.clear();
    tl.clip = null;
    drag = { box: true, x, y, x2: x, y2: y, keep: new Set(tl.sel) };
    return;
  }

  if (y >= AUDIO) {
    const c = clips.find((c) => t >= c.start && t <= c.start + c.dur);
    tl.clip = c || null;
    tl.sel.clear();
    tl.picked?.();
    if (c) {
      const edge =
        X(c.start + c.dur) - x < 10
          ? "right"
          : x - X(c.start) < 10
            ? "left"
            : "move";
      drag = { c, edge, t, o: { ...c } };
      return;
    }
  }

  if (y > RULER) tl.sel.clear();
  drag = { scrub: true };
  tl.seek(t);
});

cv.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const x = e.offsetX;
  if (drag.bar) {
    tl.scroll = Math.min(
      Math.max(drag.scroll + (x - drag.x) / drag.k, 0),
      drag.max,
    );
    return;
  }
  if (drag.pan) {
    tl.scroll = Math.max(0, drag.scroll - (x - drag.x) / tl.zoom);
    return;
  }

  if (drag.box) {
    drag.x2 = x;
    drag.y2 = e.offsetY;
    const [left, right] = [drag.x, x].sort((a, b) => a - b);
    const [top, bottom] = [drag.y, drag.y2].sort((a, b) => a - b);
    tl.sel = new Set(drag.keep);
    ROWS.forEach(([, , chs], i) => {
      const mid = RULER + 4 + i * ROW + ROW / 2;
      if (mid < top || mid > bottom) return;
      chs.forEach((c) =>
        data.keys[c].forEach((k) => {
          if (X(k.t) >= left && X(k.t) <= right) tl.sel.add(k);
        }),
      );
    });
    return;
  }
  if (drag.scrub) return tl.seek(T(x));

  const d = T(x) - drag.t;
  if (!drag.moved) {
    if (Math.abs(d * tl.zoom) < 3) return;
    mark();
    drag.moved = true;
  }

  if (drag.keys) {
    drag.keys.forEach(([k, t]) => (k.t = snap(Math.max(0, t + d))));
    CH.forEach((c) => data.keys[c].sort((a, b) => a.t - b.t));
    return;
  }

  const { c, o, edge } = drag;
  if (edge === "move") c.start = Math.max(0, o.start + d);
  if (edge === "right")
    c.dur = Math.min(Math.max(o.dur + d, 0.1), c.buf.duration - o.off);
  if (edge === "left") {
    const s = Math.min(Math.max(d, -Math.min(o.off, o.start)), o.dur - 0.1);
    c.start = o.start + s;
    c.off = o.off + s;
    c.dur = o.dur - s;
  }
});

const release = () => {
  if (drag?.box && Math.abs(drag.x2 - drag.x) < 4) tl.seek(magnet(T(drag.x)));
  if (drag?.moved) {
    save();
    tl.seek(tl.time);
  }
  drag = null;
};
cv.addEventListener("pointerup", release);
cv.addEventListener("pointercancel", release);

// wheel zooms, shift + wheel slides
cv.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (e.shiftKey) tl.scroll += (e.deltaY || e.deltaX) / tl.zoom;
    else {
      const t = T(e.offsetX);
      tl.zoom = Math.min(
        Math.max(tl.zoom * (e.deltaY > 0 ? 0.87 : 1.15), 2),
        400,
      );
      tl.scroll = t - (e.offsetX - LEFT) / tl.zoom;
    }
    tl.scroll = Math.max(0, tl.scroll);
  },
  { passive: false },
);
