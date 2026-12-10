const COLORS = [
  "#ffb854",
  "#ffe19c",
  "#ff5ec9",
  "#f53a8b",
  "#5953ff",
  "#5398ff",
  "#64b7ff",
];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function startGlows(box, alive = () => true) {
  const used = [];

  for (let i = 0; i < 10; i++) {
    const el = document.createElement("div");
    el.className = "load-blob";
    box.append(el);

    const move = (first) => {
      if (!alive()) return;

      const free = COLORS.filter((c) => !used.includes(c));
      used[i] = pick(free.length ? free : COLORS);
      el.style.background = used[i];
      el.style.width = rnd(50, 85) + "vw";
      el.style.height = rnd(35, 65) + "vh";

      const x = rnd(0, 120);
      const y = rnd(55, 110);
      const at = (px, py) =>
        `translate(calc(${px}vw - 50%), calc(${py}vh - 50%))`;

      const anim = el.animate(
        [
          { transform: at(x, y), opacity: 0 },
          { opacity: 0.9, offset: 0.25 },
          { opacity: 0.9, offset: 0.75 },
          { transform: at(x + rnd(-35, 35), y + rnd(-25, 15)), opacity: 0 },
        ],
        { duration: rnd(3000, 5000), easing: "ease-in-out" },
      );

      if (first) anim.currentTime = anim.effect.getTiming().duration * (i / 10);
      anim.onfinish = () => move();
    };

    move(true);
  }
}