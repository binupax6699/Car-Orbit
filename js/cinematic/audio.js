// audio clips
import { clips, data } from "./rig.js";

let ac;
let live = [];
window.addEventListener("pointerup", () => ac?.resume());
export async function addAudio(file) {
  if (navigator.audioSession) navigator.audioSession.type = "playback";

  ac ||= new AudioContext();
  const buf = await ac.decodeAudioData(await file.arrayBuffer());

  // waveform: 100 peaks per second
  const raw = buf.getChannelData(0);
  const step = Math.floor(buf.sampleRate / 100);
  const peaks = [];
  for (let i = 0; i < raw.length; i += step) {
    let max = 0;
    for (let j = i; j < i + step && j < raw.length; j++)
      max = Math.max(max, Math.abs(raw[j]));
    peaks.push(max);
  }

  const start = clips.reduce((end, c) => Math.max(end, c.start + c.dur), 0);
  clips.push({
    name: file.name,
    buf,
    peaks,
    start,
    off: 0,
    dur: buf.duration,
    vol: 1,
  });
  data.end = Math.max(data.end, Math.ceil(start + buf.duration));
}

export function stopAudio() {
  live.forEach((s) => s.stop());
  live = [];
}

export function playAudio(t) {
  stopAudio();
  if (!ac) return;
  ac.resume();
  clips.forEach((c) => {
    const skip = Math.max(t - c.start, 0);
    if (skip >= c.dur) return;
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    src.buffer = c.buf;
    gain.gain.value = c.vol;
    src.connect(gain).connect(ac.destination);
    src.start(
      ac.currentTime + Math.max(c.start - t, 0),
      c.off + skip,
      c.dur - skip,
    );
    live.push(src);
  });
}

// split a clip at time t
export function cut(c, t) {
  const a = t - c.start;
  if (a <= 0.05 || a >= c.dur - 0.05) return;
  clips.push({ ...c, start: t, off: c.off + a, dur: c.dur - a });
  c.dur = a;
}
