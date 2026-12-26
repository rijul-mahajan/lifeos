"use client";

import { Check, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { leaveTick } from "./day";
import s from "./landing.module.css";

type Need = { id: string; icon: ReactNode; title: string; reason: string; label: string; result: string; later: string };
const MOST = 3; // As in the app.

/** The app's "Needs you" panel, to try. Dealing with one brings up the next. */
export function Needs({ items }: { items: Need[] }) {
  const [gone, setGone] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const left = items.filter((x) => !gone.includes(x.id));
  const deal = (item: Need, done: boolean) => {
    setGone([...gone, item.id]);
    setSaid(done ? item.result : `Not now. ${item.later}`);
    if (done) leaveTick();
    list.current!.focus({ preventScroll: true }); // The pressed button is about to go.
  };
  return (
    <div className={s.needs} data-rise>
      <h3>Needs you</h3>
      <ul ref={list} tabIndex={-1} aria-label="Needs you">
        {left.slice(0, MOST).map((x) => (
          <li key={x.id}>
            {x.icon}
            <div><strong>{x.title}</strong><span>{x.reason}</span></div>
            <button type="button" aria-label={`${x.label}: ${x.title}`} onClick={() => deal(x, true)}>{["Paid", "Talked", "Done"].includes(x.label) && <Check aria-hidden />}{x.label}</button>
            <button type="button" aria-label={`Not now: ${x.title}`} onClick={() => deal(x, false)}><X aria-hidden /></button>
          </li>
        ))}
        {!left.length && <li className={s.clear}><div><strong>Nothing needs you.</strong><span>Go and enjoy your day.</span></div><button type="button" onClick={() => { setGone([]); setSaid(""); }}>Start again</button></li>}
      </ul>
      <p role="status">{said || "Go on, press one."}</p>
    </div>
  );
}
