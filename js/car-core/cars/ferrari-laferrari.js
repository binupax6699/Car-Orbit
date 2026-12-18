// Ferrari LaFerrari engine
export default {
  name: "Ferrari LaFerrari",
  hp:          950,   // peak combined power
  revhp:       220,   // peak rev power
  peak:        9000,  // peak rpm power
  idle:        950,   // idle rpm
  redline:     9250,  // redline rpm
  softlimit:   5500,  // soft limiter
  cut:         350,   // limiter drops
  rise:        13500, // climbs
  fall:        14000, // falls back

  exhausts: ["EXHAIST1", "EXHAIST2", "EXHAIST3", "EXHAIST4"], // flames 🔥🥵
  
  sounds: {
    starter:   "assets/sound/engine/ferrari/v12/stater-moter.wav",
    start:     "assets/sound/engine/ferrari/v12/starteded.wav",
    idle:      "assets/sound/engine/ferrari/v12/idle.wav",
    boostUp:   "assets/sound/engine/ferrari/v12/boost-up.wav",
    boostDown: "assets/sound/engine/ferrari/v12/boost-down.wav",
    stop:      "assets/sound/engine/ferrari/v12/stop.wav",
    pops:      "assets/sound/engine/ferrari/v12/pops.wav",
    overlap:   1,
  },
};