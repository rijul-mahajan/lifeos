"use client";

import { useEffect, useRef } from "react";
import s from "./landing.module.css";
import { createSky, skyAt, skyGradient } from "./sky";

const DAWN = 5 * 60 + 40; // Minutes after midnight. The page ends 1070 minutes later, at 11:30 pm.
const minutes = (p: number) => DAWN + p * 1070;
const TICKS = 96; // One per 15 minutes, like the ruler on the dashboard.
const WIN = "landing:win";

/** Leaves a green tick on the ruler, for something finished on the page. */
export const leaveTick = () => window.dispatchEvent(new Event(WIN));

/**
 * Turns scrolling into a day. Every section says what time it is with `data-at` (0 is dawn, 1 is night), and this
 * draws the sky for the point in between. It also moves the ruler and clock, and reveals [data-rise] elements.
 */
export function Day() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = canvas.current!, page = el.parentElement!, now = clock.current!;
    const ticks = [...ruler.current!.children] as HTMLElement[];
    const sections = [...page.querySelectorAll<HTMLElement>("[data-at]")];
    const slots = sections.map((x) => Math.round(minutes(Number(x.dataset.at)) / 15)); // Each section's own tick.
    const tilt = page.querySelector<HTMLElement>("[data-tilt]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = createSky(el);
    const off = new AbortController(), { signal } = off;

    let stops: [y: number, p: number][] = [], narrow = false;
    let quality = 0.75, slow = 0;
    let p = -1, passed = -1, frame = 0, last = 0, born = 0;
    const mouse = [0, 0], eased: [number, number] = [0, 0];

    const measure = () => {
      narrow = innerWidth <= 860;
      const end = document.documentElement.scrollHeight - innerHeight;
      stops = sections.map((section, i) => {
        const middle = section.getBoundingClientRect().top + scrollY + (section.offsetHeight - innerHeight) / 2;
        return [i === 0 ? 0 : i === sections.length - 1 ? end : middle, Number(section.dataset.at)];
      });
      el.width = el.clientWidth * quality;
      el.height = el.clientHeight * quality;
    };

    const timeOfScroll = () => {
      const i = Math.max(1, stops.findIndex(([y]) => y >= scrollY));
      const [y0, p0] = stops[i - 1], [y1, p1] = stops[i];
      return p0 + (p1 - p0) * Math.min(1, Math.max(0, (scrollY - y0) / (y1 - y0 || 1)));
    };

    const paint = (t: number) => {
      const goal = timeOfScroll();
      p = p < 0 || still ? goal : p + (goal - p) * 0.09;
      mouse.forEach((v, i) => (eased[i] += (v - eased[i]) * 0.05));

      const sky = skyAt(p);
      if (narrow && p < 0.1) sky.horizon += (0.46 - 0.36) * (1 - p / 0.1); // The headline takes two lines there.
      if (!still && p < 0.05) sky.y -= 0.24 * Math.pow(1 - Math.min(1, (t - born) / 2600), 4); // First sunrise.
      if (draw) draw(sky, eased, still ? 0 : t / 1000);
      else page.style.background = `${skyGradient(sky)} fixed`;

      page.toggleAttribute("data-day", p > 0.05 && p < 0.675);
      page.toggleAttribute("data-scrolled", scrollY > 80);

      const m = minutes(p), at = Math.round(m / 15), hour = Math.floor(m / 60);
      if (at !== passed) {
        passed = at;
        ticks.forEach((tick, i) => tick.toggleAttribute("data-past", i < at));
        // Going past a section finishes it.
        sections.forEach((x, i) => ticks[slots[i]].toggleAttribute("data-done", goal >= Number(x.dataset.at) - 0.01));
      }
      now.textContent = `${(hour + 11) % 12 + 1}:${String(Math.floor((m % 60) / 5) * 5).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
      now.style.translate = `${Math.min(innerWidth - 42, Math.max(38, 24 + ((innerWidth - 48) * m) / 1440))}px`;

      if (still) return;
      const seen = Math.min(1, Math.max(0, (innerHeight - tilt.getBoundingClientRect().top) / (innerHeight * 0.85)));
      tilt.style.transform = seen === 1 ? "" : `rotateX(${(1 - seen) * 26}deg) scale(${0.86 + 0.14 * seen})`;
    };

    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      born ||= t;
      // Weak graphics chip: draw fewer pixels rather than fewer frames.
      if (last && t - last < 500) slow = slow * 0.95 + (t - last) * 0.05;
      last = t;
      if (slow > 26 && quality > 0.4) { quality *= 0.7; slow = 0; measure(); }
      paint(t);
    };

    measure();
    const resized = new ResizeObserver(() => { measure(); if (still) paint(0); });
    resized.observe(page);
    resized.observe(el);
    if (still) addEventListener("scroll", () => paint(0), { signal, passive: true });
    else frame = requestAnimationFrame(loop);
    addEventListener("pointermove", (e) => { mouse[0] = e.clientX / innerWidth - 0.5; mouse[1] = 0.5 - e.clientY / innerHeight; }, { signal, passive: true });
    // Wins have their own mark and keep off the sections' ticks, so scrolling back never takes one away.
    addEventListener(WIN, () => ticks.findLast((tick, i) => i < passed && !slots.includes(i) && !tick.hasAttribute("data-won"))?.setAttribute("data-won", ""), { signal });

    const risen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.setAttribute("data-risen", "");
      risen.unobserve(e.target);
    }), { threshold: 0.15 });
    page.querySelectorAll("[data-rise]").forEach((x) => risen.observe(x));

    return () => { cancelAnimationFrame(frame); off.abort(); resized.disconnect(); risen.disconnect(); };
  }, []);

  return (
    <>
      <canvas ref={canvas} className={s.sky} aria-hidden />
      <div ref={ruler} className={s.ruler} aria-hidden>{Array.from({ length: TICKS + 1 }, (_, i) => <i key={i} />)}</div>
      <div ref={clock} className={s.clock} aria-hidden>5:40 am</div>
    </>
  );
}
