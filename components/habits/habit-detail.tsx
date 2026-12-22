"use client";

import { Pause, Pencil, Play } from "lucide-react";
import { DialogFrame } from "@/components/dialogs/frame";
import { Button, CategoryTag, cx, plural } from "@/components/ui";
import { addDays, formatDay, range, weekStart } from "@/lib/dates";
import { habitStats, hasLog, isDue } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { openDialog } from "@/lib/ui";

const WEEKS = 12;

export function frequencyLabel(h: Habit) {
  if (h.frequency === "daily") return "Every day";
  if (h.frequency === "weekly") return "Once a week";
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => h.days.includes(d))
    .map((d) => formatDay(addDays("2024-01-07", d), { weekday: "short" })).join(", ");
}

export function HabitDetail({ id }: { id: string }) {
  const state = useAppState();
  const today = useToday();
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return null;
  const stats = habitStats(state, habit, today);
  const start = addDays(weekStart(today), -7 * (WEEKS - 1));
  const unit = habit.frequency === "weekly" ? "week" : "day";
  const plan = [
    ["When", habit.plan.cue], ["Smallest version", habit.plan.minimum], ["Might get in the way", habit.plan.obstacle], ["Then", habit.plan.fallback],
  ].filter(([, v]) => v);

  return (
    <DialogFrame
      title={habit.name}
      footer={
        <>
          <Button onClick={() => dispatch({ type: "habit/save", habit: { ...habit, active: !habit.active } })}>{habit.active ? <><Pause />Pause</> : <><Play />Resume</>}</Button>
          <Button variant="primary" className="ml-auto" onClick={() => openDialog({ type: "habit", habit })}><Pencil />Edit</Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-ink-2">
        <CategoryTag categories={state.categories} id={habit.category} />
        <span>{frequencyLabel(habit)}</span>
        {!habit.active && <span>Paused</span>}
      </div>
      {habit.description && <p className="text-ink-2">{habit.description}</p>}
      <div>
        <p className="text-[32px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
          {stats.recentDone}<span className="text-ink-3"> of {stats.recentTotal}</span>
        </p>
        <p className="mt-2 text-ink-2">
          recent {stats.recentTotal === 1 ? unit : `${unit}s`} done, {stats.total.toLocaleString("en-US")} all time
          {state.settings.showStreaks && stats.streak > 1 && `, ${plural(stats.streak, unit)} in a row`}
        </p>
      </div>
      <figure>
        <div role="img" aria-label={`${stats.recentDone} of the last ${stats.recentTotal} ${unit}s done`} className="grid grid-flow-col grid-rows-7 gap-1">
          {range(start, WEEKS * 7).map((d) => {
            const done = hasLog(state, habit.id, d);
            return (
              <span
                key={d}
                title={d <= today ? `${formatDay(d, { weekday: "short", month: "short", day: "numeric" })}${done ? ": done" : ""}` : undefined}
                className={cx("h-4 rounded-[4px]", d > today ? "invisible" : done ? "bg-accent" : isDue(state, habit, d) && habit.frequency !== "weekly" ? "bg-tick" : "bg-hover")}
              />
            );
          })}
        </div>
        <figcaption className="mt-2 flex justify-between text-[13px] text-ink-3">
          <span>{formatDay(start, { month: "short", day: "numeric" })}</span><span>This week</span>
        </figcaption>
      </figure>
      {plan.length > 0 && (
        <dl className="space-y-2 border-t border-line pt-4">
          {plan.map(([k, v]) => <div key={k} className="flex gap-4"><dt className="w-36 shrink-0 text-ink-3">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
    </DialogFrame>
  );
}
