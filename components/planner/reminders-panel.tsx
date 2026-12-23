"use client";

import { CalendarPlus, Plus, Repeat } from "lucide-react";
import { EmptyState, IconButton, Panel, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { dayOf, formatClock, formatTime, relativeDay } from "@/lib/dates";
import { nextRing, REPEATS, waitingReminders } from "@/lib/reminders";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Reminder } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { downloadCalendar } from "./reminder-form";

export function RemindersPanel() {
  const state = useAppState();
  const today = useToday();
  const { timeZone } = state.settings;
  const waiting = waitingReminders(state);

  const at = (r: Reminder) => {
    if (!r.snoozed) return nextRing(r);
    const time = new Date(r.snoozed);
    return `${dayOf(time, timeZone)}T${new Intl.DateTimeFormat("en-GB", { timeZone: timeZone ?? undefined, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(time)}`;
  };
  // A reminder for a finished task won't ring, so it isn't listed.
  const ahead = state.reminders
    .filter((r) => !r.waiting && state.tasks.find((t) => t.id === r.taskId)?.status !== "done")
    .flatMap((r) => { const next = at(r); return next ? [{ r, next }] : []; })
    .sort((a, b) => a.next.localeCompare(b.next));

  return (
    <Panel
      data-tour="reminders"
      title="Reminders"
      action={
        <div className="-mr-2 flex">
          {ahead.length > 0 && <IconButton label="Export to calendar app" onClick={() => downloadCalendar(ahead.map((x) => x.r))}><CalendarPlus /></IconButton>}
          <IconButton label="Add reminder" onClick={() => openDialog({ type: "reminder" })}><Plus /></IconButton>
        </div>
      }
    >
      {!waiting.length && !ahead.length && <EmptyState title="Nothing to be reminded of."><Button type="button" variant="outline" onClick={() => openDialog({ type: "reminder" })}><Plus />Add reminder</Button></EmptyState>}
      <ul className="pb-2">
        {waiting.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2">
            <RowButton className="min-w-0 flex-1" onClick={() => openDialog({ type: "reminder", reminder: r })}>
              <span className="block truncate font-medium">{r.title}</span>
              <span className="block text-[13px] text-brand">Waiting since {relativeDay(r.last.slice(0, 10), today) === "Today" ? formatClock(r.last.slice(11)) : relativeDay(r.last.slice(0, 10), today)}</span>
            </RowButton>
            <Button type="button" variant="ghost" size="sm" onClick={() => dispatch({ type: "reminder/snooze", id: r.id, minutes: 60 })}>In an hour</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: "reminder/done", id: r.id })}>Done</Button>
          </li>
        ))}
        {ahead.map(({ r, next }) => (
          <li key={r.id}>
            <RowButton onClick={() => openDialog({ type: "reminder", reminder: r })} className="w-full rounded-none! px-5 py-2 hover:bg-accent! focus-visible:ring-inset">
              <span className="block truncate font-medium">{r.title}</span>
              <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                {r.snoozed ? `Snoozed until ${formatTime(r.snoozed, timeZone)}` : `${relativeDay(next.slice(0, 10), today)}, ${formatClock(next.slice(11))}`}
                {r.repeat !== "none" && <><Repeat aria-hidden className="ml-1.5 size-3" />{REPEATS.find((x) => x.value === r.repeat)?.label}</>}
              </span>
            </RowButton>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
