"use client";

import { useEffect, useRef, useState } from "react";
import { leaveTick } from "./day";
import s from "./landing.module.css";

const WINS = ["You did the dishes.", "You drank water.", "You sent that email.", "You wore clean socks.", "You went outside."];
const COINS = 12, PRICE = COINS * WINS.length;

/** One small win at a time, in type as big as it feels. Ticking them all pays for a film. */
export function Wins() {
  const [done, setDone] = useState(0);
  const [ticked, setTicked] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const next = useRef(0);
  useEffect(() => () => clearTimeout(next.current), []);

  const earned = done === WINS.length;
  const coins = Math.min(PRICE, (done + (ticked ? 1 : 0)) * COINS);

  const press = () => {
    if (ticked) return;
    if (earned) return setDone(0);
    setTicked(true);
    leaveTick();
    throwCoins(button.current!, bar.current!, (coins + COINS) / PRICE);
    next.current = window.setTimeout(() => { setDone(done + 1); setTicked(false); }, 1000);
  };

  return (
    <div className={s.wins}>
      <h2 aria-live="polite" className={s.win}><span key={done}>{earned ? "Movie night is yours." : WINS[done]}</span></h2>
      <p className={s.lead}>Everything you finish earns coins, and you decide what they buy.</p>
      <div className={s.tickRow}>
        <button ref={button} type="button" className={s.tick} data-ticked={ticked || earned || undefined} onClick={press} aria-label={earned ? "Start again" : `Tick off: ${WINS[done]}`}>
          <svg viewBox="0 0 24 24" aria-hidden><path pathLength="1" d="m4.500 12.500 5 5L19.500 7" /></svg>
        </button>
        <span>{earned ? "Press to start again" : ticked ? "That counts." : "Go on, tick it off"}</span>
      </div>
      <div className={s.ticket}>
        <p><span>Movie night</span><span>{earned ? "Enjoy it" : `${coins} of ${PRICE} coins`}</span></p>
        <div ref={bar} className={s.bar}><i style={{ scale: `${coins / PRICE} 1` }} /></div>
      </div>
    </div>
  );
}

function throwCoins(from: HTMLElement, to: HTMLElement, fraction: number) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const x0 = a.left + a.width / 2 - 10, y0 = a.top + a.height / 2 - 10, x1 = b.left + b.width * fraction - 10, y1 = b.top - 5;
  for (let i = 0; i < 12; i++) {
    const coin = Object.assign(document.createElement("i"), { className: s.coin, ariaHidden: "true" });
    document.body.append(coin);
    const x = x0 + (i - 5.5) * 46, y = y0 - 130 - ((i * 37) % 90);
    coin.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(0.3)`, easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" },
      { transform: `translate(${x}px, ${y}px) scale(1.15)`, offset: 0.45, easing: "cubic-bezier(0.6, 0, 0.9, 0.6)" },
      { transform: `translate(${x1}px, ${y1}px) scale(0.5)` },
    ], { duration: 820 + i * 28, fill: "both" }).onfinish = () => coin.remove();
  }
}
