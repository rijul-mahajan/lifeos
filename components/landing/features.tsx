"use client";

import Image from "next/image";
import { Tabs } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import s from "./landing.module.css";
import habits from "./shots/habits.webp";
import home from "./shots/home.webp";
import journal from "./shots/journal.webp";
import money from "./shots/money.webp";
import people from "./shots/people.webp";
import planner from "./shots/planner.webp";

const FEATURES = [
  { name: "Planner", shot: planner, text: "Classes, tasks and reminders share one week. When a day is too full, LifeOS offers to move what can wait." },
  { name: "Habits", shot: habits, text: "Check off today, or a day you forgot. Gaps never cost you anything." },
  { name: "Money", shot: money, text: "What's safe to spend each day, with the bills still to come already set aside." },
  { name: "Relationships", shot: people, text: "Who you'd like to call, what you talked about last time, and whose birthday is next." },
  { name: "Home", shot: home, text: "Chores that come round again, and a shopping list that notices when the milk is running low." },
  { name: "Journal", shot: journal, text: "One page a day, with a question ready if the page feels too blank." },
];
const COUNT = FEATURES.length;

const OPACITY = [1, 0.85, 0.65, 0.45, 0]; // Farther cards fade into the sky, like hills do. The rest are out of sight.
const fade = (depth: number) => OPACITY[Math.min(depth, OPACITY.length - 1)];
const LIFT = 0.35; // Where in its trip from front to back a card is out of sight, and changes sides.

/**
 * How card `i` looks when the deck has turned `turn` cards forward. The deck is a loop: 0 is the front, 5 the rear, and
 * between 5 and 6 a card travels from one to the other. It slides off the front, solid until it is clear so two pages
 * never blur together, then comes up behind the rest. Everything follows from `turn`, so any jump, in either direction
 * and interrupted at any point, is the same movement.
 */
const look = (i: number, turn: number) => {
  const depth = (((i - turn) % COUNT) + COUNT) % COUNT;
  if (depth > COUNT - 1 + LIFT) {
    const off = (COUNT - depth) / (1 - LIFT), faded = Math.max(0, (off - 0.4) / 0.6);
    return { transform: `translateY(${off * 34}%) scale(${1 + off * 0.03})`, opacity: 1 - faded * faded * (3 - 2 * faded), zIndex: 50 };
  }
  const back = depth > COUNT - 1 ? COUNT - 1 + (depth - COUNT + 1) / LIFT : depth; // The rear card, sinking out of sight.
  const near = Math.min(COUNT - 1, Math.floor(back));
  return {
    transform: `translateY(calc(var(--peek) * ${-back})) scale(${1 - back * 0.05})`,
    opacity: fade(near) + (fade(near + 1) - fade(near)) * (back - near), zIndex: 40 - Math.round(back * 10),
  };
};
const START = FEATURES.map((_, i) => look(i, 0)); // One object per card for good, so React never moves a card itself.

export function Features() {
  const [open, setOpen] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const intent = useRef(0);
  const move = useRef({ turn: 0, goal: 0, speed: 0, pace: 0, frame: 0, last: 0 });
  useEffect(() => { const m = move.current; return () => { cancelAnimationFrame(m.frame); m.frame = 0; clearTimeout(intent.current); }; }, []);

  const step = (now: number) => {
    const m = move.current, t = Math.min(0.032, (now - m.last) / 1000);
    m.last = now;
    // A spring that never overshoots. It keeps its speed when the goal changes halfway.
    const gap = m.turn - m.goal, pull = m.speed + m.pace * gap, decay = Math.exp(-m.pace * t);
    m.turn = m.goal + (gap + pull * t) * decay;
    m.speed = (m.speed - m.pace * pull * t) * decay;
    const done = Math.abs(m.turn - m.goal) < 0.0005 && Math.abs(m.speed) < 0.005;
    if (done) { m.turn = m.goal; m.speed = 0; }
    m.frame = done ? 0 : requestAnimationFrame(step);
    [...deck.current!.children].forEach((card, i) => Object.assign((card as HTMLElement).style, look(i, m.turn)));
  };

  const show = (next: number) => {
    if (next === open) return;
    setOpen(next);
    const m = move.current;
    // The short way round from wherever the deck is heading, so last to first is one card, like any neighbour, and fast
    // clicks never pile up into extra laps.
    const from = m.turn + m.speed * 0.1;
    let by = (((next - from) % COUNT) + COUNT) % COUNT;
    if (by > COUNT / 2 || (by === COUNT / 2 && next < open)) by -= COUNT;
    m.goal = Math.round(from + by);
    m.pace = Math.abs(m.goal - m.turn) > 1.5 ? 4.8 : 7.2; // Two cards take longer than one, so each moves about as fast.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) m.turn = m.goal;
    if (!m.frame) { m.last = performance.now(); m.frame = requestAnimationFrame(step); }
  };

  return (
    <Tabs.Root value={FEATURES[open].name} onValueChange={(name) => show(FEATURES.findIndex((f) => f.name === name))} orientation="vertical" className={s.tabs}>
      <Tabs.List data-rise aria-label="Features" onPointerLeave={() => clearTimeout(intent.current)}>
        {FEATURES.map(({ name, text }, i) => (
          <Tabs.Trigger
            key={name} value={name}
            onMouseDown={(e) => { e.preventDefault(); if (e.button === 0) show(i); }} // Radix would focus it, and show the keyboard ring to a mouse.
            onPointerEnter={(e) => { // A short wait, so crossing the list doesn't riffle the whole deck.
              clearTimeout(intent.current);
              if (e.pointerType === "mouse") intent.current = window.setTimeout(() => show(i), 110);
            }}
          >
            <strong>{name}</strong><span><span>{text}</span></span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <div ref={deck} data-rise className={s.deck}>
        {FEATURES.map(({ name, shot }, i) => (
          <Tabs.Content key={name} value={name} forceMount tabIndex={-1} aria-hidden={i !== open} className={s.window} style={START[i]}>
            <div><Image src={shot} alt={`The ${name.toLowerCase()} page in LifeOS`} sizes="(width <= 860px) 170vw, 65vw" loading="eager" /></div>
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
