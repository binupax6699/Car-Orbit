// Lamborghini Revuelto engine
export default {
  name: "Lamborghini Revuelto",
  hp:          1001,  // peak combined power
  revhp:       230,   // peak rev power
  peak:        9250,  // peak rpm power
  idle:        950,   // idle rpm
  redline:     9500,  // redline rpm
  softlimit:   7000,  // soft limiter
  cut:         350,   // limiter drops
  rise:        14000, // climbs
  fall:        14500, // falls back

  exhausts: ["EXHAIST1", "EXHAIST2", "EXHAIST3", "EXHAIST4"], // flames 🔥🥵

  sounds: {
    starter:   "assets/sound/engine/lamborghini/v12/stater-moter.wav",
    start:     "assets/sound/engine/lamborghini/v12/starteded.wav",
    idle:      "assets/sound/engine/lamborghini/v12/idle.wav",
    boostUp:   "assets/sound/engine/lamborghini/v12/boost-up.wav",
    boostDown: "assets/sound/engine/lamborghini/v12/boost-down.wav",
    stop:      "assets/sound/engine/lamborghini/v12/stop.wav",
    pops:      "assets/sound/engine/lamborghini/v12/pops.wav",
    overlap:   1,
  },
};