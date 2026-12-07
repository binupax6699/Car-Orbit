import { cars } from "./cars.js";

const screen = document.getElementById("loading-screen");
const shapes = document.getElementById("load-shapes");
const track = document.getElementById("load-track");
const pct = document.getElementById("load-pct");
const welcome = document.getElementById("load-welcome");
const factsEl = document.getElementById("load-facts");
const tap = document.getElementById("load-tap");

const COLORS = [
  "#ffb854",
  "#ff5ec9",
  "#f53a8b",
  "#5953ff",
  "#5398ff",
  "#64b7ff",
  "#ffe19c",
];

const FACTS = [
  // Hypercars
  "Hypercars sit above supercars in rarity, price ($1M–$9M+), and extreme aero/hybrid tech",
  "A Bugatti Chiron Super Sport 300+ prototype reached 304.77 mph (490.484 km/h) in 2019",
  "The Koenigsegg Agera RS hit a two-way average of 277.9 mph on a closed Nevada highway",
  "The 1993 McLaren F1 featured a gold-lined engine bay to reflect heat and a central driver's seat",
  "The 'Holy Trinity' of 2010s hybrid hypercars is the McLaren P1, Ferrari LaFerrari, and Porsche 918 Spyder",
  "The Mercedes-AMG ONE uses an actual 1.6L turbo V6 hybrid powertrain derived from Formula 1",

  // Supercars
  "The 1966 Lamborghini Miura pioneered the modern mid-engine, rear-wheel-drive supercar layout",
  "The Ferrari F40 was the last Ferrari personally approved by Enzo Ferrari before his death in 1988",
  "The Ferrari F40's paint was sprayed so thin you can still see the carbon-kevlar weave underneath",
  "The Lamborghini Countach had such poor rear visibility that drivers had to sit on the doorsill to reverse",
  "The 1986 Porsche 959 was so advanced it won the grueling Paris-Dakar rally and lost Porsche money on every unit",
  "The Audi R8 proved a mid-engine V10 supercar could be reliable enough to daily-drive in any weather",
  "The Lexus LFA took nearly a decade to develop and has a Yamaha-tuned V10 exhaust note",
  "The Lamborghini Revuelto pairs a naturally aspirated V12 with three electric motors for over 1,000 hp",

  // Track & Motorsport-Bred Cars
  "The Porsche 911 GT3 RS produces more downforce at speed than many dedicated GT3 race cars",
  "The Ariel Atom has no doors, roof, or windshield—just an exposed exoskeleton and extreme power-to-weight",
  "The BAC Mono is a street-legal, single-seat formula-style track weapon",
  "The Dodge Viper ACR holds dozens of production-car lap records thanks to massive aero and steamroller tires",
  "The Ferrari 458 Speciale was Ferrari's final naturally aspirated mid-engine V8, revving to 9,000 rpm",
  "The Caterham Seven is a direct descendant of Colin Chapman's 1957 Lotus Seven lightweight philosophy",

  // GT (Grand Tourer) Cars
  "Grand Tourers (GTs) are built to cross continents at high speed in luxury without exhausting the driver",
  "The Ferrari 812 Superfast and 12Cilindri keep the classic front-engine, rear-wheel-drive V12 GT formula alive",
  "The Bentley Continental GT can cruise near 200 mph while surrounding passengers in hand-stitched leather and wood",
  "The Aston Martin DB5 became an eternal pop-culture icon after starring in James Bond's Goldfinger",
  "The Mercedes-Benz SLR McLaren blended long-hood GT comfort with hypercar butterfly doors and a supercharged V8",
  "The Lexus LC 500 is praised as a modern classic GT for its concept-car looks and naturally aspirated 5.0L V8",

  // JDM (Japanese Domestic Market) Legends
  "The Nissan Skyline GT-R (R32–R34) earned the nickname 'Godzilla' after dominating Australian touring car racing",
  "The Toyota Supra MK4's 2JZ-GTE iron-block inline-six can reliably handle 1,000+ hp on stock internals",
  "In the 1990s, Japanese automakers had a 'Gentlemen's Agreement' capping advertised power at 276 hp (280 PS)",
  "Formula 1 legend Ayrton Senna helped fine-tune the chassis and suspension of the original Honda NSX",
  "The Mazda RX-7 (FD3S) uses a compact, high-revving twin-rotor Wankel engine instead of pistons",
  "The Toyota AE86 Sprinter Trueno became the spiritual father of modern drifting thanks to Keiichi Tsuchiya and Initial D",
  "The Honda S2000's F20C engine held the highest specific output of any naturally aspirated production car for years",
  "The Mitsubishi Lancer Evolution and Subaru Impreza WRX STI turned rally homologation cars into street legends",

  // Old But Gold (Classics & Icons)
  "The 1954 Mercedes-Benz 300 SL 'Gullwing' was the first production car with fuel injection and upward-opening doors",
  "Enzo Ferrari famously called the 1961 Jaguar E-Type 'the most beautiful car ever made'",
  "The Ford GT40 was built solely to beat Ferrari at Le Mans—and swept 1st, 2nd, and 3rd in 1966",
  "The 1959 Mini revolutionized small cars with a transverse engine and front-wheel drive, maximizing cabin space",
  "The Porsche 911 has kept its iconic rear-engine silhouette for over 60 years since 1963",
  "The 1970 Plymouth Superbird used a massive nose cone and towering rear wing purely for NASCAR aerodynamics",
  "The Lancia Stratos was the first car designed from scratch specifically to win the World Rally Championship",
  "The original Volkswagen Beetle sold over 21.5 million units, making it one of history's longest-running designs",

  // General Car Facts
  "Formula 1 cars generate so much downforce that, in theory, they could drive upside down on a tunnel ceiling",
  "The Ford Model T introduced the moving assembly line in 1913, slashing build time from 12 hours to 93 minutes",
  "Volvo invented the modern three-point seatbelt in 1959 and gave the patent away for free to save lives",
  "The world's longest-running mass-produced car nameplate is the Chevrolet Suburban, in continuous production since 1935",
  "Most modern car horns honk in the musical key of F or F-sharp so they cut through traffic noise",
  "Airbags inflate in roughly 20 to 30 milliseconds—faster than the blink of a human eye",
];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// random motion stuff
function setMotion(el, baseDeg = 0) {
  el.style.setProperty("--base", baseDeg + "deg");
  el.style.setProperty("--dur", rnd(14, 22) + "s");
  el.style.setProperty("--delay", -rnd(0, 12) + "s");
  for (let k = 1; k <= 3; k++) {
    el.style.setProperty(`--x${k}`, rnd(-8, 14) + "vw");
    el.style.setProperty(`--y${k}`, rnd(-6, 10) + "vh");
    el.style.setProperty(`--r${k}`, rnd(-18, 22) + "deg");
    el.style.setProperty(`--s${k}`, rnd(0.88, 1.18).toFixed(2));
  }
}

const WARM = ["#ffb854", "#ff8a4c", "#ffe19c"];
const COOL = ["#4aa8ff", "#5953ff", "#7a5cff", "#64b7ff"];
const MID = ["#ff5ec9", "#f53a8b", "#ff7aa8"];

const flow = () =>
  `linear-gradient(90deg, transparent, ${pick(COOL)} 20%, ${pick(MID)} 52%, ${pick(WARM)} 80%, transparent)`;

const makeEl = (cls) => {
  const d = document.createElement("div");
  d.className = cls;
  return d;
};

function buildGlows() {
  const spots = [
    { c: "#ff9a4d", x: 60, y: -15, s: 50 },
    { c: "#ffb854", x: 75, y: 0, s: 30 },
    { c: "#4aa8ff", x: -10, y: -10, s: 35 },
    { c: "#7a5cff", x: 15, y: 45, s: 40 },
  ];
  spots.forEach((p) => {
    const g = makeEl("load-blob");
    g.style.width = g.style.height = p.s + "vw";
    g.style.left = p.x + "%";
    g.style.top = p.y + "%";
    g.style.background = p.c;
    setMotion(g);
    shapes.append(g);
  });
}

// glassy sweeps stuff
function buildRibbons(count) {
  for (let i = 0; i < count; i++) {
    const r = makeEl("load-blob load-ribbon");
    r.style.width = rnd(80, 120) + "vw";
    r.style.height = rnd(14, 26) + "vh";
    r.style.left = rnd(-20, 15) + "%";
    r.style.top = rnd(15, 65) + "%";
    r.style.background = flow();
    setMotion(r, rnd(-26, -12));
    shapes.append(r);
  }
}

// thick parallel bars, rotated as one group
function buildBands(count, top, angle) {
  const set = makeEl("load-blob load-bandset");
  set.style.top = top + "%";
  set.style.left = "-10%";
  for (let i = 0; i < count; i++) {
    const bar = makeEl("load-bar");
    bar.style.height = rnd(3, 7) + "vh";
    bar.style.width = rnd(55, 100) + "%";
    bar.style.marginLeft = rnd(0, 30) + "%";
    bar.style.background = flow();
    bar.style.setProperty("--bdur", rnd(7, 13) + "s");
    bar.style.setProperty("--bdelay", -rnd(0, 10) + "s");
    set.append(bar);
  }
  setMotion(set, angle);
  shapes.append(set);
}

// colored ovals and thin streaks, blurred by the container
function buildShapes() {
  {
    const b = document.createElement("div");
    b.className = "load-blob";
    const size = rnd(20, 40);
    b.style.width = size + "vw";
    b.style.height = size * rnd(30, 0) + "vw";
    b.style.left = rnd(-10, 80) + "%";
    b.style.top = rnd(-10, 80) + "%";
    b.style.background = pick(COLORS);
    setMotion(b);
    shapes.append(b);
  }

  // scrolls the car names
  let namesY = 0;
  let lastFrame = performance.now();
  function scrollNames(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    const setH = track.scrollHeight / 3;
    if (setH > 0) {
      namesY = (namesY + dt * 30) % setH;
      track.style.transform = `translate3d(0, ${-namesY}px, 0)`;
    }
    requestAnimationFrame(scrollNames);
  }
  requestAnimationFrame(scrollNames);
  {
    const line = document.createElement("div");
    line.className = "load-blob load-line";

    const color = pick(COLORS);
    const length = rnd(45, 85);
    const thickness = rnd(1.5, 4.5);

    line.style.width = length + "vw";
    line.style.height = thickness + "vw";
    line.style.left = rnd(5, 55) + "%";
    line.style.top = rnd(15, 75) + "%";
    line.style.background = `linear-gradient(90deg, transparent, ${color}, #ffffff 70%, transparent)`;

    // Angled diagonal sweep (~ -32deg to -22deg)
    setMotion(line, rnd(-34, -20));
    shapes.append(line);
  }
}

[0, 1, 2].forEach(() => {
  const set = document.createElement("div");
  set.className = "load-set";
  cars.forEach((c) => {
    const d = document.createElement("div");
    d.className = "load-name";
    d.textContent = c.name;
    set.append(d);
  });
  track.append(set);
});

// names light up as the models load
function renderNames(v) {
  const shown = Math.floor(v * cars.length);
  track.querySelectorAll(".load-name").forEach((d, n) => {
    d.classList.toggle("on", n % cars.length < shown);
  });
}

let progress = 0;
let welcomed = false;
let loaded = false;
let factsOn = false;
let done = false;
let fi = 0;

function showFacts() {
  factsOn = true;
  screen.classList.add("facts");
  fi = Math.floor(Math.random() * FACTS.length);
  factsEl.textContent = FACTS[fi];
  factsEl.classList.add("on");
  if (loaded) tap.classList.add("show");

  setInterval(() => {
    factsEl.classList.remove("on");
    setTimeout(() => {
      fi = (fi + 1) % FACTS.length;
      factsEl.textContent = FACTS[fi];
      factsEl.classList.add("on");
    }, 700);
  }, 10000);
}

// "welcome buddy"
function showWelcome() {
  welcomed = true;
  welcome.classList.add("show");
  setTimeout(() => {
    welcome.classList.remove("show");
    setTimeout(showFacts, 300);
  }, 3000);
}

function setProgress(v) {
  progress = Math.min(1, Math.max(0, v));
  pct.textContent = `LOADING ${Math.round(progress * 100)}%`;
  renderNames(progress);
  if (!welcomed && progress >= 0.8) showWelcome();
}

window.addEventListener("loadprogress", (e) => setProgress(e.detail));

export function hideLoading() {
  loaded = true;
  setProgress(1);
  if (factsOn) tap.classList.add("show");
}

export function showLoading() {
  screen.classList.remove("fade-out");
}

screen.addEventListener("pointerdown", () => {
  if (!factsOn || !loaded || done) return;
  done = true;
  window.dispatchEvent(new Event("loaderdone"));
  screen.classList.add("fade-out");
});

buildShapes();
setProgress(0);
buildGlows();
buildRibbons(3);
buildBands(6, 8, -28);
buildBands(5, 50, -24);
