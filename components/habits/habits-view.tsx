"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Bar, CategoryTag, Check, EmptyState, IconButton, PageHeader, plural, Panel, RowButton, Tip } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { addDays, formatDay, range, weekStart } from "@/lib/dates";
import { habitsDue, habitStats, hasLog, isDue } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { frequencyLabel } from "./habit-detail";

const COLUMNS = "grid grid-cols-7 md:w-[322px]";

export function HabitsView() {
  const state = useAppState();
  const today = useToday();
  const [back, setBack] = useState(0); // weeks before this one
  const start = addDays(weekStart(today), -7 * back);
  const days = range(start, 7);
  const active = state.habits.filter((h) => h.active);
  const paused = state.habits.filter((h) => !h.active);
  const title = back === 0 ? "This week" : back === 1 ? "Last week" : `${formatDay(start, { month: "short", day: "numeric" })} to ${formatDay(days[6], { month: "short", day: "numeric" })}`;

  return (
    <>
      <PageHeader title="Habits" note="A few small things, most days.">
        <Button type="button" variant="default" onClick={() => openDialog({ type: "habit" })}><Plus />New habit</Button>
      </PageHeader>

      {active.length === 0 ? (
        <Panel><EmptyState title="Start with one habit you can realistically maintain."><Button type="button" variant="outline" onClick={() => openDialog({ type: "habit" })}><Plus />Add habit</Button></EmptyState></Panel>
      ) : (
        <Panel className="overflow-clip">
          <div className="flex flex-wrap items-center justify-between gap-y-2 border-b border-border py-3 pr-3 pl-5 md:pr-5">
            <div className="flex items-center gap-1">
              <h2 className="mr-1 text-[15px] font-semibold tracking-[-0.01em]" aria-live="polite">{title}</h2>
              <IconButton label="Previous week" onClick={() => setBack(back + 1)}><ChevronLeft /></IconButton>
              <IconButton label="Next week" disabled={back === 0} onClick={() => setBack(back - 1)}><ChevronRight /></IconButton>
            </div>
            <div className={cn(COLUMNS, "w-full")}>
              {days.map((d) => {
                const due = habitsDue(state, d);
                const done = due.filter((h) => hasLog(state, h.id, d)).length;
                return (
                  <div key={d} className="text-center" aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}${d <= today ? `, ${done} of ${due.length} done` : ""}`} role="group">
                    <p className={cn("text-xs", d === today ? "text-brand" : "text-muted-foreground")}>{formatDay(d, { weekday: "narrow" })}</p>
                    <p className={cn("font-medium tabular-nums", d > today && "text-muted-foreground", d === today && "text-brand")}>{formatDay(d, { day: "numeric" })}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <ul className="divide-y divide-border">
            {active.map((h) => {
              const stats = habitStats(state, h, today);
              return (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 pr-3 pl-5 transition-colors hover:bg-accent md:pr-5">
                  <RowButton onClick={() => openDialog({ type: "habit-detail", id: h.id })} className="min-w-0 flex-1 rounded text-left max-md:w-full max-md:flex-none">
                    <span className="block truncate font-medium">{h.name}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-muted-foreground"><CategoryTag categories={state.categories} id={h.category} /><span>{frequencyLabel(h)}</span></span>
                  </RowButton>
                  <div className="w-32 max-lg:hidden">
                    <Bar value={stats.recentTotal ? stats.recentDone / stats.recentTotal : 0} label={`${h.name} consistency`} />
                    <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">{stats.recentTotal ? `${stats.recentDone} of last ${plural(stats.recentTotal, h.frequency === "weekly" ? "week" : "day")}` : "Just started"}</p>
                  </div>
                  <div className={cn(COLUMNS, "w-full")}>
                    {days.map((d) => {
                      const done = hasLog(state, h.id, d);
                      const open = done || (d <= today && isDue(state, h, d));
                      if (!open) return <div key={d} className="grid h-8 place-items-center"><span aria-hidden className="size-1 rounded-full bg-tick" /></div>;
                      const day = d === today ? "today" : formatDay(d, { weekday: "long" });
                      return (
                        // On the cell, not the checkbox: both set data-state, and the checkbox needs its own for the green fill.
                        <Tip key={d} label={`Mark ${day} ${done ? "not done" : "done"}`}>
                          <div className="grid h-8 place-items-center">
                            <Check checked={done} label={`${h.name}, ${formatDay(d, { weekday: "long" })}`} onChange={() => dispatch({ type: "habit/toggle", id: h.id, date: d })} />
                          </div>
                        </Tip>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {active.length > 0 && <p className="mt-3 px-1 text-[13px] text-muted-foreground">Forgot to mark something? Check any earlier day. Gaps never cost you anything.</p>}

      {paused.length > 0 && (
        <Panel title="Paused" className="mt-5">
          <ul className="pb-3">
            {paused.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-4 px-5 py-2 transition-colors hover:bg-accent">
                <RowButton onClick={() => openDialog({ type: "habit-detail", id: h.id })} className="min-w-0 flex-1 rounded text-left">
                  <span className="block truncate font-medium text-soft">{h.name}</span>
                  <span className="text-[13px] text-muted-foreground">{frequencyLabel(h)}</span>
                </RowButton>
                <Button type="button" variant="outline" onClick={() => dispatch({ type: "habit/save", habit: { ...h, active: true } })}>Resume</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
