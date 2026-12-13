// Bugatti Chiron Pur Sport engine
export default {
  name: "Bugatti Chiron Pur Sport",
  hp:          1479,  // peak power
  revhp:       312,   // peak rev power
  peak:        5500,  // peak rpm power
  idle:        700,   // idle rpm
  redline:     6400,  // redline rpm
  cut:         400,   // limiter drops
  rise:        5000,  // climbs
  fall:        6000,  // falls back

  sounds: {
    starter:   "assets/sound/stater-moter.wav",
    start:     "assets/sound/engine/starteded.wav",
    idle:      "assets/sound/engine/idle.wav",
    boostUp:   "assets/sound/engine/boost-up.wav",
    boostDown: "assets/sound/engine/boost-down.wav",
    overlap:   1,

  },
};
