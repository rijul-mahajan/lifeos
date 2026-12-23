"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { tour } from "@/lib/guide";
import { TOUR, type TourStep } from "@/lib/help";
import { placeCard } from "@/lib/place";
import { useAppState } from "@/lib/store";
import { dialog, palette } from "@/lib/ui";
import { cn } from "@/lib/utils";

const PAD = 6;

const find = (step: TourStep) =>
  step.targets.flatMap((t) => [...document.querySelectorAll<HTMLElement>(`[data-tour="${t}"]`)]).find((e) => e.getClientRects().length > 0);

/** The whole screen with a rounded hole. A clipped element ignores clicks in the hole, so it also protects everything else. */
function around(hole: DOMRect | null) {
  const { innerWidth: w, innerHeight: h } = window;
  const box = hole ? { x: hole.x - PAD, y: hole.y - PAD, w: hole.width + 2 * PAD, h: hole.height + 2 * PAD, r: 14 } : { x: w / 2, y: h / 2, w: 0, h: 0, r: 0 };
  const { x, y, r } = box;
  return `path(evenodd, "M0 0H${w}V${h}H0Z M${x + r} ${y}h${box.w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${box.h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - box.w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - box.h}a${r} ${r} 0 0 1 ${r} ${-r}Z")`;
}

export function Tour() {
  const index = tour.use();
  return index === null ? null : <Running index={index} />;
}

function Running({ index }: { index: number }) {
  const step = TOUR[index];
  const path = usePathname();
  const router = useRouter();
  const card = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  // Step out of the way while something is open on top, such as search during its own step.
  const away = [dialog.use().open, palette.use()].some(Boolean);
  const last = index === TOUR.length - 1;
  const end = () => tour.set(null);
  const go = (n: number) => (n < 0 ? undefined : n >= TOUR.length ? end() : tour.set(n));

  useEffect(() => { if (path !== step.href) router.push(step.href); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps -- only a new step moves the page

  // Follow the target every frame: pages animate in, lists grow and people scroll. Writing styles directly skips a render each time.
  useEffect(() => {
    if (away) return;
    const started = performance.now();
    let seen: HTMLElement | undefined;
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const time = performance.now() - started;
      const target = location.pathname === step.href ? find(step) : undefined;
      // Give the next page a moment to arrive before settling for the middle of the screen.
      if ((!target && time < 700) || !card.current || !veil.current) return;
      if (target && target !== seen) {
        seen = target;
        if (target.closest("main")) scrollBy({ top: target.getBoundingClientRect().top - 88 });
        else target.scrollIntoView({ block: "nearest" });
      }
      const hole = target?.getBoundingClientRect() ?? null;
      const { offsetWidth: width, offsetHeight: height } = card.current;
      const spot = placeCard(hole, { width, height }, { width: innerWidth, height: innerHeight });
      card.current.style.translate = `${Math.round(spot.left)}px ${Math.round(spot.top)}px`;
      veil.current.style.clipPath = around(hole);
      // Glide between steps, then track exactly.
      for (const el of [card.current, veil.current]) {
        el.dataset.glide = String(time < 900 && el.style.opacity === "1");
        el.style.opacity = "1";
      }
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [step, away]);

  useEffect(() => { if (!away) card.current?.focus({ preventScroll: true }); }, [index, away]);
  useEffect(() => {
    if (away) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) end(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [away]);

  const glide = "opacity-0 motion-safe:data-[glide=true]:duration-400 motion-safe:data-[glide=true]:ease-out";
  return (
    <div className={cn("fixed inset-0 z-40", away && "hidden", "pointer-events-none")}>
      <div ref={veil} className={cn("pointer-events-auto absolute inset-0 bg-black/60 data-[glide=true]:transition-[clip-path]", glide)} />
      <div
        ref={card}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        tabIndex={-1}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(index + 1); if (e.key === "ArrowLeft") go(index - 1); }}
        className={cn("pointer-events-auto absolute top-0 left-0 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border bg-card p-5 shadow-float outline-none data-[glide=true]:transition-[translate]", glide)}
      >
        <div key={index} className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0">
          <div className="flex items-start justify-between gap-3">
            <h2 id="tour-title" className="text-[17px] font-semibold tracking-[-0.02em]">{step.title}</h2>
            <IconButton label="End tour" className="-mt-1.5 -mr-2" onClick={end}><X /></IconButton>
          </div>
          <p id="tour-text" className="mt-1.5 text-soft">{step.text}</p>
          {step.attempt && <Attempt {...step.attempt} />}
        </div>
        <div className="mt-5 flex items-center gap-1.5">
          <p className="mr-auto text-[13px] text-muted-foreground tabular-nums"><span className="sr-only">Step </span>{index + 1} of {TOUR.length}</p>
          {index > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => go(index - 1)}>Back</Button>}
          <Button type="button" variant="default" size="sm" onClick={() => go(index + 1)}>{last ? "Done" : <>Next<ArrowRight /></>}</Button>
        </div>
      </div>
    </div>
  );
}

function Attempt({ what, ask, done }: NonNullable<TourStep["attempt"]>) {
  const { tasks, notes } = useAppState();
  const searching = palette.use();
  const count = what === "task" ? tasks.length : what === "note" ? notes.length : 0;
  const [before] = useState(count);
  const [searched, setSearched] = useState(false);
  if (searching && !searched) setSearched(true);
  const tried = count > before || (what === "search" && searched);
  return (
    <p aria-live="polite" className={cn("mt-3.5 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors", tried ? "bg-brand-soft text-brand" : "bg-muted")}>
      <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-full", tried ? "bg-brand text-brand-foreground" : "border-[1.5px] border-current opacity-60")}>{tried && <Check className="size-2.5 stroke-[3.5]" />}</span>
      {tried ? done : ask}
    </p>
  );
}
