"use client";

import { Pause, Pencil, Play } from "lucide-react";
import { DialogFrame } from "@/components/dialogs/frame";
import { CategoryTag, plural, Tip } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { addDays, formatDay, range, weekStart } from "@/lib/dates";
import { habitStats, hasLog, isDue } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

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
          <Button type="button" variant="outline" onClick={() => dispatch({ type: "habit/save", habit: { ...habit, active: !habit.active } })}>{habit.active ? <><Pause />Pause</> : <><Play />Resume</>}</Button>
          <Button type="button" variant="default" className="ml-auto" onClick={() => openDialog({ type: "habit", habit })}><Pencil />Edit</Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-soft">
        <CategoryTag categories={state.categories} id={habit.category} />
        <span>{frequencyLabel(habit)}</span>
        {!habit.active && <span>Paused</span>}
      </div>
      {habit.description && <p className="text-soft">{habit.description}</p>}
      {stats.recentTotal > 0 && <div>
        <p className="text-[32px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
          {stats.recentDone}<span className="text-muted-foreground"> of {stats.recentTotal}</span>
        </p>
        <p className="mt-2 text-soft">
          recent {stats.recentTotal === 1 ? unit : `${unit}s`} done, {stats.total.toLocaleString("en-US")} all time
          {state.settings.showStreaks && stats.streak > 1 && `, ${plural(stats.streak, unit)} in a row`}
        </p>
      </div>}
      <figure>
        <div role="img" aria-label={`${stats.recentDone} of the last ${stats.recentTotal} ${unit}s done`} className="grid grid-flow-col grid-rows-7 gap-1">
          {range(start, WEEKS * 7).map((d) => {
            const done = hasLog(state, habit.id, d);
            const square = (
              <span
                key={d}
                className={cn("h-4 rounded-[4px]", d > today ? "invisible" : done ? "bg-brand" : isDue(state, habit, d) && habit.frequency !== "weekly" ? "bg-tick" : "bg-accent")}
              />
            );
            return d > today ? square : <Tip key={d} label={`${formatDay(d, { weekday: "short", month: "short", day: "numeric" })}${done ? ": done" : ""}`}>{square}</Tip>;
          })}
        </div>
        <figcaption className="mt-2 flex justify-between text-[13px] text-muted-foreground">
          <span>{formatDay(start, { month: "short", day: "numeric" })}</span><span>This week</span>
        </figcaption>
      </figure>
      {plan.length > 0 && (
        <dl className="space-y-2 border-t border-border pt-4">
          {plan.map(([k, v]) => <div key={k} className="flex gap-4"><dt className="w-36 shrink-0 text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
    </DialogFrame>
  );
}
