"use client";

import { useEffect, useRef } from "react";
import { LogoMark } from "@/components/logo";
import s from "./landing.module.css";
import { createSky, skyAt, skyGradient } from "./sky";
import { trace } from "./trace";

const DAWN = 5 * 60 + 40; // Minutes after midnight. The page ends 1070 minutes later, at 11:30 pm.
const minutes = (p: number) => DAWN + p * 1070;
const TICKS = 96; // One per 15 minutes, like the ruler on the dashboard.
const WIN = "landing:win";

const LOGO_STAYS = 800; // Milliseconds. Once shown, the logo is never just a flash.

/** Leaves a green tick on the ruler, for something finished on the page. */
export const leaveTick = () => window.dispatchEvent(new Event(WIN));

/**
 * Turns scrolling into a day. Every section says what time it is with `data-at` (0 is dawn, 1 is night), and this
 * draws the sky for the point in between. It also moves the ruler and clock, reveals [data-rise] elements, and lifts
 * the loading screen once the page can be shown whole, wherever it is scrolled to.
 */
export function Day() {
  const veil = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = canvas.current!, page = el.parentElement!, now = clock.current!;
    const ticks = [...ruler.current!.children] as HTMLElement[];
    const sections = [...page.querySelectorAll<HTMLElement>("[data-at]")];
    const slots = sections.map((x) => Math.round(minutes(Number(x.dataset.at)) / 15)); // Each section's own tick.
    const tilt = page.querySelector<HTMLElement>("[data-tilt]")!;
    const headline = page.querySelector("h1")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = createSky(el);
    const off = new AbortController(), { signal } = off;

    let stops: [y: number, p: number][] = [], narrow = false;
    let letters = trace(headline), ink = 1, loading = true;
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
      letters = trace(headline);
      el.width = el.clientWidth * quality;
      el.height = el.clientHeight * quality;
    };

    const timeOfScroll = () => {
      // Past the last stop is still the last stretch: with zoom or a bounce, the page can scroll a little beyond its end.
      const i = Math.max(1, stops.findIndex(([y], n) => y >= scrollY || n === stops.length - 1));
      const [y0, p0] = stops[i - 1], [y1, p1] = stops[i];
      return p0 + (p1 - p0) * Math.min(1, Math.max(0, (scrollY - y0) / (y1 - y0 || 1)));
    };

    const paint = (t: number) => {
      const goal = timeOfScroll();
      p = p < 0 || still ? goal : p + (goal - p) * 0.09;
      mouse.forEach((v, i) => (eased[i] += (v - eased[i]) * 0.05));

      const sky = skyAt(p);
      if (p < 0.1) sky.horizon += (1 - letters.baseline / el.clientHeight - sky.horizon) * (1 - p / 0.1); // The headline stands on the water.
      if (narrow && p > 0.9) { sky.x -= 0.09; sky.y *= 0.34; } // No room for the moon beside the words, so it stays below them.
      if (!still && p < 0.05) sky.y -= 0.24 * Math.pow(1 - Math.min(1, (t - born) / 2600), 4); // First sunrise.
      ink += ((page.hasAttribute("data-day") ? 0.1 : 1) - ink) * (still || loading ? 1 : 0.06);
      const { left, top, width, height } = letters;
      const box = [left / el.clientWidth, 1 - (top + height - scrollY) / el.clientHeight, width / el.clientWidth, height / el.clientHeight] as [number, number, number, number];
      if (draw) draw(sky, eased, still ? 0 : t / 1000, { letters: letters.canvas, box, ink });
      else page.style.background = `${skyGradient(sky)} fixed`;

      page.toggleAttribute("data-day", p > 0.05 && p < 0.675);
      page.toggleAttribute("data-scrolled", scrollY > 80);

      const m = minutes(p), at = Math.round(m / 15), shown = Math.round(m / 5) * 5, hour = Math.floor(shown / 60);
      if (at !== passed) {
        passed = at;
        ticks.forEach((tick, i) => tick.toggleAttribute("data-past", i < at));
        // Going past a section finishes it.
        sections.forEach((x, i) => ticks[slots[i]].toggleAttribute("data-done", goal >= Number(x.dataset.at) - 0.01));
      }
      now.textContent = `${(hour + 11) % 12 + 1}:${String(shown % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
      now.style.translate = `${Math.min(innerWidth - 42, Math.max(38, 24 + ((innerWidth - 48) * m) / 1440))}px`;

      if (still) return;
      const seen = Math.min(1, Math.max(0, (innerHeight - tilt.getBoundingClientRect().top) / (innerHeight * 0.85)));
      tilt.style.transform = seen === 1 ? "" : `rotateX(${(1 - seen) * 26}deg) scale(${0.86 + 0.14 * seen})`;
    };

    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      if (loading) born = t;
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

    // Fonts, every picture and the scroll position are ready after this. A slow file holds the page back for 6 seconds at most.
    const loaded = document.readyState === "complete" ? null : new Promise((done) => addEventListener("load", done, { once: true, signal }));
    const pictures = [...page.querySelectorAll("img")].map((img) => img.decode().catch(() => {}));
    const frames = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    Promise.race([Promise.all([loaded, document.fonts.ready, ...pictures]), new Promise((done) => setTimeout(done, 6000))])
      .then(() => {
        const logo = veil.current!.firstElementChild as SVGElement;
        const [fade] = logo.getAnimations();
        const shown = Number(fade?.currentTime ?? 0) - Number(fade?.effect?.getTiming().delay ?? 0);
        if (shown < 0) logo.style.visibility = "hidden"; // Quick load: too late to start showing it now.
        else return new Promise((done) => setTimeout(done, LOGO_STAYS - shown));
      })
      .then(() => {
        measure();
        p = -1;
        if (still) paint(0);
        // Everything in view is already in place when the screen lifts. The observer may not have reported yet.
        page.querySelectorAll("[data-rise]").forEach((x) => { const { top, bottom } = x.getBoundingClientRect(); if (top < innerHeight && bottom > 0) x.setAttribute("data-risen", ""); });
        return frames();
      })
      .then(() => {
        if (signal.aborted) return;
        p = -1;
        loading = false;
        page.removeAttribute("data-loading");
      });

    return () => { cancelAnimationFrame(frame); off.abort(); resized.disconnect(); risen.disconnect(); };
  }, []);

  return (
    <>
      <div ref={veil} className={s.veil} aria-hidden><LogoMark className="size-11" /></div>
      <canvas ref={canvas} className={s.sky} aria-hidden />
      <div ref={ruler} className={s.ruler} aria-hidden>{Array.from({ length: TICKS + 1 }, (_, i) => <i key={i} />)}</div>
      <div ref={clock} className={s.clock} aria-hidden>5:40 am</div>
    </>
  );
}
