"use client";

import { useState } from "react";
import s from "./landing.module.css";

const LIST: [text: string, basic?: true][] = [
  ["Brush teeth", true], ["Prepare for Friday's presentation"], ["Eat a proper meal", true], ["Call the dentist"], ["Tidy the room"], ["Drink water", true],
  ["Reply to messages"], ["Pay the electricity bill"], ["Move for five minutes", true], ["Pick up groceries"], ["Do one small thing", true],
];

export function LowEnergy() {
  const [low, setLow] = useState(false);
  return (
    <div className={s.today} data-rise data-low={low || undefined}>
      <p aria-live="polite"><b>{low ? LIST.filter(([, basic]) => basic).length : LIST.length}</b> <span>{low ? "things, and that's enough" : "things today"}</span></p>
      <ul>{LIST.map(([text, basic]) => <li key={text} data-extra={!basic || undefined} aria-hidden={low && !basic}><div><span>{text}</span></div></li>)}</ul>
      <button type="button" className={s.button} aria-pressed={low} onClick={() => setLow(!low)}>{low ? "Show the full day" : "Just the minimum"}</button>
    </div>
  );
}
