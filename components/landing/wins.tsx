"use client";

import { useEffect, useRef, useState } from "react";
import { leaveTick } from "./day";
import s from "./landing.module.css";
import { createPour, POUR_TIME } from "./pour";

const WINS = ["You did the dishes.", "You drank water.", "You sent that email.", "You wore clean socks.", "You went outside."];
const EACH = 12, PRICE = EACH * WINS.length;
const LEAVE = 260; // Milliseconds for a finished win to rise out of the way.

/** One small win at a time, in type as big as it feels. Ticking them all pays for a film. */
export function Wins() {
  const [done, setDone] = useState(0);
  const [step, setStep] = useState<"ready" | "ticked" | "leaving">("ready");
  const [coins, setCoins] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const water = useRef<ReturnType<typeof createPour>>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    water.current = createPour(canvas.current!, button.current!, bar.current!);
    return () => { water.current?.stop(); timers.current.forEach(clearTimeout); };
  }, []);

  const earned = done === WINS.length;
  const after = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  const press = () => {
    if (step !== "ready") return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (earned) {
      water.current!.set(0, still);
      setCoins(0);
      return setDone(0);
    }
    setStep("ticked");
    leaveTick();
    const had = done * EACH, wait = still ? 700 : POUR_TIME + 120;
    if (still) { water.current!.set((had + EACH) / PRICE, true); setCoins(had + EACH); }
    else water.current!.pour((had + EACH) / PRICE, (share) => setCoins(had + Math.round(EACH * share)));
    after(wait, () => setStep("leaving"));
    after(wait + LEAVE, () => { setDone(done + 1); setStep("ready"); });
  };

  return (
    <div className={s.wins}>
      <h2 aria-live="polite" className={s.win} data-leaving={step === "leaving" || undefined}><span key={done}>{earned ? "Movie night is yours." : WINS[done]}</span></h2>
      <p className={s.lead}>Everything you finish earns coins, and you decide what they buy.</p>
      <div className={s.pour}>
        <button ref={button} type="button" className={s.tick} data-ticked={step === "ticked" || earned || undefined} onClick={press} aria-label={earned ? "Start again" : `Tick off: ${WINS[done]}`}>
          <svg viewBox="0 0 24 24" aria-hidden><path pathLength="1" d="m4.5 12.5 5 5L19.5 7" /></svg>
        </button>
        <span className={s.hint}>{earned ? "Press to start again" : step === "ready" ? "Go on, tick it off" : "That counts."}</span>
        <div className={s.ticket}>
          <div ref={bar} className={s.bar} />
          <p><span>Movie night</span><span>{earned ? "Enjoy it" : `${coins} of ${PRICE} coins`}</span></p>
        </div>
        <canvas ref={canvas} aria-hidden />
      </div>
    </div>
  );
}
