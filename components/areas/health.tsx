"use client";

import { Disclosure } from "@/components/dialogs/frame";
import { Bar, FormField, NumberInput, OptionSelect, Panel, Tip } from "@/components/shared";
import { formatClock, formatDay, formatMinutes, relativeDay } from "@/lib/dates";
import { bedtime, exercise, nights } from "@/lib/health";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Settings } from "@/lib/types";
import { cn } from "@/lib/utils";

const set = (settings: Partial<Settings>) => dispatch({ type: "settings/set", settings });
const HOURS = [{ value: "", label: "No target" }, ...[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((h) => ({ value: String(h), label: formatMinutes(h * 60) }))];

/** Exercise and sleep against what the person wants for themselves. */
export function Week() {
  const state = useAppState();
  const today = useToday();
  const { exerciseTarget, sleepTarget } = state.settings;
  const move = exercise(state, today), week = nights(state, today), bed = bedtime(state, today);
  const slept = week.some((n) => n.hours !== null);
  const top = Math.max(10, ...week.map((n) => n.hours ?? 0));
  return (
    <Panel title="Your week">
      <div className="space-y-6 px-5 pb-5">
        <section>
          <h3 className="mb-2 flex justify-between gap-3 text-[13px]"><span className="font-medium">Exercise</span><span className="text-muted-foreground tabular-nums">{formatMinutes(move.minutes)}{exerciseTarget > 0 && ` of ${formatMinutes(exerciseTarget)}`}</span></h3>
          {exerciseTarget > 0
            ? <><Bar value={move.minutes / exerciseTarget} label="Exercise this week" className="h-1.5" /><p className="mt-2 text-[13px] text-muted-foreground">{move.left ? `About ${formatMinutes(move.perDay)} a day until Sunday.` : "You've reached it. Anything more is a bonus."}</p></>
            : <p className="text-[13px] text-muted-foreground">Set a target below to see how the week is going.</p>}
        </section>
        <section>
          <h3 className="mb-2 flex justify-between gap-3 text-[13px]"><span className="font-medium">Sleep</span>{sleepTarget > 0 && <span className="text-muted-foreground">Target {formatMinutes(sleepTarget * 60)}</span>}</h3>
          {slept ? (
            <div className="relative">
              {sleepTarget > 0 && <span aria-hidden style={{ bottom: `${24 + (sleepTarget / top) * 96}px` }} className="absolute inset-x-0 border-t border-dashed border-tick-past" />}
              <ul className="grid grid-cols-7 gap-2">
                {week.map(({ date, hours }) => (
                  <li key={date} className="flex h-[138px] flex-col items-center justify-end">
                    <span className={cn("relative mb-1 rounded-sm bg-card px-0.5 text-xs tabular-nums", hours === null && "text-muted-foreground")}>{hours === null ? <><span aria-hidden>–</span><span className="sr-only">No answer</span></> : `${Math.round(hours * 10) / 10}h`}</span>
                    <span aria-hidden style={{ height: hours === null ? 0 : `${(hours / top) * 96}px` }} className="w-full max-w-6 shrink-0 rounded-t-sm bg-brand transition-[height] duration-300" />
                    <span className="h-6 shrink-0 pt-1.5 text-xs text-muted-foreground"><span aria-hidden>{formatDay(date, { weekday: "short" })}</span><span className="sr-only">{relativeDay(date, today)}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="text-[13px] text-muted-foreground">Add when you slept and woke to a check-in and your nights show up here.</p>}
          {bed && <p className="mt-3 text-[13px] text-muted-foreground">You usually wake around {formatClock(bed.wake)}, so aim to be asleep by {formatClock(bed.time)}.</p>}
        </section>
        <Disclosure title="Targets" open={!exerciseTarget && !sleepTarget}>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField label="Exercise, minutes a week" hint="0 turns it off. 150 is a common recommendation for adults.">{(p) => <NumberInput {...p} max={5000} value={exerciseTarget} onChange={(n) => set({ exerciseTarget: n })} />}</FormField>
            <FormField label="Sleep a night">{(p) => <OptionSelect {...p} value={sleepTarget ? String(sleepTarget) : ""} onChange={(v) => set({ sleepTarget: Number(v) })} options={HOURS} />}</FormField>
          </div>
        </Disclosure>
      </div>
    </Panel>
  );
}

/** The last dozen weights as a line. The numbers themselves are in the list beside it. */
export function Weight() {
  const state = useAppState();
  const today = useToday();
  const unit = state.settings.weightUnit;
  const points = state.records.filter((r) => r.kind === "weight").sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).slice(-12);
  if (points.length < 3) return null;
  const values = points.map((p) => p.amount), low = Math.min(...values), high = Math.max(...values);
  const first = +new Date(points[0].date), span = +new Date(points.at(-1)!.date) - first;
  // At least two units tall, so ordinary ups and downs look as small as they are.
  const room = Math.max(high - low, 2), base = (high + low - room) / 2;
  const at = points.map((p, i) => ({ ...p, x: span ? ((+new Date(p.date) - first) / span) * 100 : (i / (points.length - 1)) * 100, y: 100 - ((p.amount - base) / room) * 100 }));
  return (
    <Panel title="Weight">
      <div className="px-5 pb-5">
        <div className="relative mx-2 my-3 h-24">
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible"><polyline points={at.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--brand)" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
          {at.map((p) => (
            <Tip key={p.id} label={`${p.amount} ${unit}, ${relativeDay(p.date, today)}`}>
              <button type="button" aria-label={`${p.amount} ${unit}, ${relativeDay(p.date, today)}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} className="absolute grid size-6 -translate-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="size-2 rounded-full bg-brand ring-2 ring-card" /></button>
            </Tip>
          ))}
        </div>
        <p className="flex justify-between text-[13px] text-muted-foreground"><span>{values[0]} {unit}, {relativeDay(points[0].date, today)}</span><span className="text-foreground">{values.at(-1)} {unit}, {relativeDay(points.at(-1)!.date, today)}</span></p>
      </div>
    </Panel>
  );
}
