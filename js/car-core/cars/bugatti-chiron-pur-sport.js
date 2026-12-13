// Bugatti Chiron Pur Sport engine
export default {
  name: "Bugatti Chiron Pur Sport",
  hp:          1479,  // peak power
  revhp:       312,   // rev power
  peak:        5500,  // peak power
  idle:        700,   // idle
  redline:     6400,  // redline
  cut:         400,   // limiter drops
  rise:        40000, // climbs
  fall:        30000, // falls back

  sounds: {
    starter:   "assets/sound/stater-moter.wav",
    start:     "assets/sound/engine/starteded.wav",
    idle:      "assets/sound/engine/idle.wav",
    boostUp:   "assets/sound/engine/boost-up.wav",
    boostDown: "assets/sound/engine/boost-down.wav",
    overlap:   1,

  },
};
