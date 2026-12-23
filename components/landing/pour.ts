const GOLD = [255, 223, 156], GREEN = [116, 211, 166]; // The button's green turns to gold on the way down.
const COINS = 8, RADIUS = 6.5, GAP = 58, FALL = 840; // Milliseconds between coins, and for one coin to arrive.

export const POUR_TIME = (COINS - 1) * GAP + FALL;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const tint = (gold: number, alpha = 1) => `rgb(${GOLD.map((v, i) => Math.round(GREEN[i] + (v - GREEN[i]) * gold)).join(" ")} / ${alpha})`;

/**
 * Coins that behave like water. They drip from the button, joined by a thread that thins as they part, and raise the
 * level in the bar as each one lands, sending a small wave back along it. Coins and level share one canvas, so they
 * really do join.
 */
export function createPour(canvas: HTMLCanvasElement, button: HTMLElement, bar: HTMLElement) {
  const pen = canvas.getContext("2d")!;
  let level = 0, speed = 0, goal = 0; // The level follows its goal like a spring, so it surges a little.
  let stream: { at: number; from: number; to: number; landed: number; onLand: (share: number) => void } | null = null;
  let waves: number[] = []; // When each coin landed.
  let frame = 0, last = 0;

  const draw = (now: number) => {
    const area = canvas.getBoundingClientRect(), b = button.getBoundingClientRect(), t = bar.getBoundingClientRect();
    const density = Math.min(2, devicePixelRatio), w = Math.round(area.width * density), h = Math.round(area.height * density);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.clearRect(0, 0, area.width, area.height);

    const left = t.left - area.left, middle = t.top - area.top + t.height / 2, half = t.height / 2;
    const tip = left + Math.max(0, Math.min(1, level)) * t.width;

    if (stream) {
      const age = now - stream.at;
      // Straight down out of the button, across, and straight down into the end of the level.
      const x0 = b.left - area.left + b.width / 2, y0 = b.bottom - area.top - RADIUS - 6, x1 = Math.max(left + half, tip - half);
      const coins = Array.from({ length: COINS }, (_, i) => {
        const v = clamp((age - i * GAP) / FALL), s = v * v * (1.7 - 0.7 * v), r = 1 - s; // Slow to let go, then falling.
        const swing = 3 * s * s * r + s ** 3, drop = 3 * s * r * r * 0.5 + 3 * s * s * r * 0.55 + s ** 3;
        return { s, x: x0 + (x1 - x0) * swing, y: y0 + (middle - y0) * drop };
      });
      const gold = (s: number) => clamp(s / 0.4);
      const flying = coins.filter(({ s }) => s < 1);
      flying.forEach(({ s, x, y }, i) => {
        const next = flying[i + 1], apart = next && Math.hypot(x - next.x, y - next.y);
        if (next && apart > 1) {
          // The thread: as wide as a coin while they touch, gone by the time they are far apart.
          const nx = -(y - next.y) / apart, ny = (x - next.x) / apart, close = clamp(1 - apart / (RADIUS * 5.5)), thick = RADIUS * 0.85 * Math.min(1, close * 2.5), waist = 2 * RADIUS * 0.85 * close ** 0.6 - thick; // The curve passes halfway to its control point.
          const mx = (x + next.x) / 2, my = (y + next.y) / 2;
          if (close > 0) {
            pen.fillStyle = tint(gold((s + next.s) / 2));
            pen.beginPath();
            pen.moveTo(x + nx * thick, y + ny * thick);
            pen.quadraticCurveTo(mx + nx * waist, my + ny * waist, next.x + nx * thick, next.y + ny * thick);
            pen.lineTo(next.x - nx * thick, next.y - ny * thick);
            pen.quadraticCurveTo(mx - nx * waist, my - ny * waist, x - nx * thick, y - ny * thick);
            pen.fill();
          }
        }
      });
      for (const { s, x, y } of flying) {
        pen.fillStyle = tint(gold(s));
        pen.beginPath();
        pen.arc(x, y, RADIUS, 0, Math.PI * 2);
        pen.fill();
        pen.strokeStyle = `rgb(150 96 20 / ${0.4 * clamp((s - 0.2) / 0.3) * clamp((1 - s) / 0.12)})`; // A coin's rim, until it melts in.
        pen.lineWidth = 1.2;
        pen.beginPath();
        pen.arc(x, y, RADIUS * 0.55, 0, Math.PI * 2);
        pen.stroke();
      }

      const landed = coins.length - flying.length;
      if (landed > stream.landed) {
        stream.landed = landed;
        waves.push(now);
        goal = stream.from + ((stream.to - stream.from) * landed) / COINS;
        stream.onLand(landed / COINS);
      }
      if (landed === COINS) stream = null;
    }

    if (tip - left > 0.5) {
      waves = waves.filter((at) => now - at < 900);
      const cap = Math.min(half, (tip - left) / 2);
      const swell = (x: number) => waves.reduce((sum, at) => sum + 2.6 * (1 - (now - at) / 900) ** 2 * Math.exp(-(((x - tip + cap + (now - at) * 0.22) / 15) ** 2)), 0);
      pen.fillStyle = tint(1);
      pen.beginPath();
      pen.arc(left + cap, middle, cap + swell(left + cap), Math.PI / 2, Math.PI * 1.5);
      for (let x = left + cap; x < tip - cap; x += 3) pen.lineTo(x, middle - cap - swell(x));
      pen.arc(tip - cap, middle, cap + swell(tip - cap), -Math.PI / 2, Math.PI / 2);
      for (let x = tip - cap; x > left + cap; x -= 3) pen.lineTo(x, middle + cap + swell(x));
      pen.fill();
    }
  };

  const loop = (now: number) => {
    const step = Math.min(0.032, (now - last) / 1000);
    last = now;
    speed += ((goal - level) * 90 - speed * 15) * step;
    level += speed * step;
    if (!stream && !waves.length && Math.abs(goal - level) < 0.0005 && Math.abs(speed) < 0.002) { level = goal; speed = 0; frame = 0; }
    else frame = requestAnimationFrame(loop);
    draw(now);
  };
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } };

  const resized = new ResizeObserver(() => draw(performance.now()));
  resized.observe(canvas);
  return {
    /** Sends one win's worth of coins. `onLand` hears how much of it has arrived, from 0 to 1. */
    pour(to: number, onLand: (share: number) => void) { stream = { at: performance.now(), from: goal, to, landed: 0, onLand }; wake(); },
    set(to: number, now = false) { goal = to; if (now) { level = to; draw(0); } else wake(); },
    stop() { cancelAnimationFrame(frame); resized.disconnect(); },
  };
}
