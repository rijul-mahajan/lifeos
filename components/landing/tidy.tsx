"use client";

import { useRef, useState } from "react";
import s from "./landing.module.css";

const PLACES = ["Today", "This week", "Someday"];

/** x, y and turn of the messy pile, in percent of the desk and degrees. Tidy, three go under each place. */
const NOTES: { text: string; detail?: string; mess: [number, number, number] }[] = [
  { text: "Call the dentist", detail: "actually do it", mess: [58, 2, 7] },
  { text: "Drink water", mess: [5, 50, -8] },
  { text: "Open the slides", detail: "just open them", mess: [34, 30, 4] },
  { text: "Lab report", detail: "Thursday", mess: [13, 9, -5] },
  { text: "Pay the rent", detail: "before Friday", mess: [69, 46, -9] },
  { text: "Laundry", mess: [46, 66, 10] },
  { text: "Learn Spanish", detail: "one lesson?", mess: [36, -5, -11] },
  { text: "Print the photos", mess: [20, 70, 6] },
  { text: "New curtains", mess: [60, 25, 13] },
];

export function Tidy() {
  const [tidy, setTidy] = useState(false);
  const desk = useRef<HTMLUListElement>(null);
  const top = useRef(1);

  const press = () => {
    for (const note of desk.current!.children as Iterable<HTMLElement>) note.style.translate = ""; // Forget where it was dragged.
    setTidy(!tidy);
  };

  // Only for a mouse: on a phone a drag has to scroll the page. The button does the same job for everyone.
  const drag = (e: React.PointerEvent<HTMLLIElement>) => {
    if (e.pointerType !== "mouse" || e.button) return;
    e.preventDefault();
    const note = e.currentTarget, [x = 0, y = 0] = note.style.translate.split(" ").map(parseFloat);
    const from = [e.clientX - (x || 0), e.clientY - (y || 0)];
    note.setPointerCapture(e.pointerId);
    note.dataset.held = "";
    note.style.zIndex = String(++top.current);
    note.onpointermove = (m) => { note.style.translate = `${m.clientX - from[0]}px ${m.clientY - from[1]}px`; };
    note.onlostpointercapture = () => { note.onpointermove = null; delete note.dataset.held; };
  };

  return (
    <div className={s.desk} data-tidy={tidy || undefined}>
      <div className={s.places} aria-hidden={!tidy}>{PLACES.map((place) => <h3 key={place}>{place}</h3>)}</div>
      <ul ref={desk}>
        {NOTES.map(({ text, detail, mess: [x, y, turn] }, i) => (
          <li
            key={text} onPointerDown={drag}
            style={{ "--x": x, "--y": y, "--turn": `${turn}deg`, "--column": Math.floor(i / 3), "--row": i % 3, "--i": i } as React.CSSProperties}
          >
            <span>{text}{detail && <small>{detail}</small>}</span>
          </li>
        ))}
      </ul>
      <button type="button" className={`${s.button} ${s.solid}`} aria-pressed={tidy} onClick={press}><i />{tidy ? "Mess it up again" : "Tidy this up"}</button>
    </div>
  );
}
