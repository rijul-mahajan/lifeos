"use client";

import Image from "next/image";
import { Tabs } from "radix-ui";
import { useLayoutEffect, useRef, useState } from "react";
import s from "./landing.module.css";
import habits from "./shots/habits.webp";
import journal from "./shots/journal.webp";
import notes from "./shots/notes.webp";
import planner from "./shots/planner.webp";

const FEATURES = [
  { name: "Planner", shot: planner, text: "Classes, tasks and reminders share one week. Drag things to where they fit." },
  { name: "Habits", shot: habits, text: "Check off today, or a day you forgot. Gaps never cost you anything." },
  { name: "Notes", shot: notes, text: "Ideas and links, kept beside the course or goal they belong to." },
  { name: "Journal", shot: journal, text: "One page a day, with a question ready if the page feels too blank." },
];
const COUNT = FEATURES.length;

/** How a card looks `depth` places behind the front one. Farther cards fade into the sky, like hills do. */
const place = (depth: number) => ({
  transform: `translateY(calc(var(--peek) * ${-depth})) scale(${1 - depth * 0.05})`, opacity: [1, 0.85, 0.65, 0.45][depth], zIndex: COUNT - depth,
});
/** Slid off the front of the deck, on its way out or in. It stays solid until it is clear, so two pages never blur together. */
const SLIDING = { transform: "translateY(16%) scale(1.02)", opacity: 0.95, zIndex: COUNT + 1 };
const LIFTED = { transform: "translateY(34%) scale(1.03)", opacity: 0, zIndex: COUNT + 1 };
/** Out of sight behind the deck. */
const BEHIND = { transform: `translateY(calc(var(--peek) * ${-COUNT})) scale(${1 - COUNT * 0.05})`, opacity: 0, zIndex: 0 };
const EASE = "cubic-bezier(0.3, 0.1, 0.2, 1)";

export function Features() {
  const [open, setOpen] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const before = useRef<{ open: number; looks: Keyframe[] }>(null);
  const intent = useRef(0);

  // Notes where every card is now, even halfway through a move, because React moves them before the effect runs.
  const show = (next: number) => {
    if (next === open) return;
    before.current = { open, looks: [...deck.current!.children].map((card) => { const { transform, opacity, zIndex } = getComputedStyle(card); return { transform, opacity, zIndex }; }) };
    setOpen(next);
  };

  // Cards in front of the chosen one lift off and come back in at the rear. Going back up the list is the reverse.
  useLayoutEffect(() => {
    if (!before.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { open: from, looks } = before.current;
    before.current = null;
    [...deck.current!.children].forEach((card, i) => {
      card.getAnimations().forEach((a) => a instanceof CSSTransition || a.cancel());
      const start = { ...looks[i], easing: EASE }, end = place((i - open + COUNT) % COUNT);
      const leaves = i >= from && i < open, returns = i >= open && i < from;
      const order = leaves ? i - from : returns ? from - 1 - i : 0;
      card.animate(
        leaves ? [{ ...start, easing: "ease-in" }, { ...SLIDING, offset: 0.26 }, { ...LIFTED, offset: 0.45 }, { ...BEHIND, offset: 0.46, easing: EASE }, end]
          : returns ? [start, { ...BEHIND, offset: 0.35 }, { ...LIFTED, offset: 0.36 }, { ...SLIDING, offset: 0.6, easing: "ease-out" }, end]
          : [start, end],
        { duration: 760, delay: order * 60, fill: "backwards" },
      );
    });
  }, [open]);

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
          <Tabs.Content key={name} value={name} forceMount tabIndex={-1} aria-hidden={i !== open} className={s.window} style={place((i - open + COUNT) % COUNT)}>
            <div><Image src={shot} alt={`The ${name.toLowerCase()} page in LifeOS`} sizes="(width <= 860px) 170vw, 65vw" loading="eager" /></div>
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
