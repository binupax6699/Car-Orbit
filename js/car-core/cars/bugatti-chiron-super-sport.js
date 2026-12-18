// Bugatti Chiron Super Sport engine
export default {
  name: "Bugatti Chiron Super Sport",
  hp:          1578,  // peak power
  revhp:       335,   // peak rev power
  peak:        7000,  // peak rpm power
  idle:        700,   // idle rpm
  redline:     7100,  // redline rpm
  softlimit:   4500,  // soft limiter
  cut:         400,   // limiter drops
  rise:        9500,  // climbs
  fall:        10500, // falls back

  exhausts: ["EXHAIST1", "EXHAIST2", "EXHAIST3", "EXHAIST4"], // flames 🔥🥵
  
  sounds: {
    starter:   "assets/sound/engine/bugatti/w16/stater-moter.wav",
    start:     "assets/sound/engine/bugatti/w16/starteded.wav",
    idle:      "assets/sound/engine/bugatti/w16/idle.wav",
    boostUp:   "assets/sound/engine/bugatti/w16/boost-up.wav",
    boostDown: "assets/sound/engine/bugatti/w16/boost-down.wav",
    stop:      "assets/sound/engine/bugatti/w16/stop.wav",
    pops:      "assets/sound/engine/bugatti/w16/pops.wav",
    overlap:   1,
  },
};