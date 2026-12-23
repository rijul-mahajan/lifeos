"use client";

import Image from "next/image";
import { Tabs } from "radix-ui";
import { useState } from "react";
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

export function Features() {
  const [open, setOpen] = useState(FEATURES[0].name);
  return (
    <Tabs.Root value={open} onValueChange={setOpen} orientation="vertical" className={s.tabs}>
      <Tabs.List data-rise aria-label="Features">
        {FEATURES.map(({ name, text }) => (
          <Tabs.Trigger key={name} value={name} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(name)}>
            <strong>{name}</strong><span><span>{text}</span></span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <div data-rise className={`${s.window} ${s.screens}`}>
        {FEATURES.map(({ name, shot }) => (
          <Tabs.Content key={name} value={name} forceMount tabIndex={-1}><Image src={shot} alt={`The ${name.toLowerCase()} page in LifeOS`} sizes="(width <= 860px) 170vw, 65vw" /></Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
