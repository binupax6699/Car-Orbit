// McLaren Speedtail engine
export default {
  name: "McLaren Speedtail",
  hp:          1036,  // peak combined power
  revhp:       245,   // peak rev power
  peak:        7500,  // peak rpm power
  idle:        850,   // idle rpm
  redline:     8500,  // redline rpm
  softlimit:   4500,  // soft limiter
  cut:         400,   // limiter drops
  rise:        11500, // climbs
  fall:        12000, // falls back

  exhausts: ["EXHAIST1", "EXHAIST2"], // flames 🔥🥵
  
  sounds: {
    starter:   "assets/sound/engine/mclaren/v8/stater-moter.wav",
    start:     "assets/sound/engine/mclaren/v8/starteded.wav",
    idle:      "assets/sound/engine/mclaren/v8/idle.wav",
    boostUp:   "assets/sound/engine/mclaren/v8/boost-up.wav",
    boostDown: "assets/sound/engine/mclaren/v8/boost-down.wav",
    stop:      "assets/sound/engine/mclaren/v8/stop.wav",
    pops:      "assets/sound/engine/mclaren/v8/pops.wav",
    overlap:   1,
  },
};