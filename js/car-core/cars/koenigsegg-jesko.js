// Koenigsegg Jesko engine
export default {
  name: "Koenigsegg Jesko",
  hp:          1600,  // peak power
  revhp:       340,   // peak rev power
  peak:        7800,  // peak rpm power
  idle:        900,   // idle rpm
  redline:     8500,  // redline rpm
  softlimit:   7800,  // soft limiter
  cut:         350,   // limiter drops
  rise:        15000, // climbs
  fall:        15500, // falls back

  exhausts: ["EXHAIST1", "EXHAIST2"], // flames 🔥🥵
  
  sounds: {
    starter:   "assets/sound/engine/koenigsegg/v8/stater-moter.wav",
    start:     "assets/sound/engine/koenigsegg/v8/starteded.wav",
    idle:      "assets/sound/engine/koenigsegg/v8/idle.wav",
    boostUp:   "assets/sound/engine/koenigsegg/v8/boost-up.wav",
    boostDown: "assets/sound/engine/koenigsegg/v8/boost-down.wav",
    stop:      "assets/sound/engine/koenigsegg/v8/stop.wav",
    pops:      "assets/sound/engine/koenigsegg/v8/pops.wav",
    overlap:   1,
  },
};