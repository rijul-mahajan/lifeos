"use client";

import { Bell, BookOpen } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Dot, plural, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { type AgendaItem, type Deadline, revisionFor } from "@/lib/agenda";
import { AREAS } from "@/lib/areas";
import { daysBetween, formatClock, formatDay } from "@/lib/dates";
import { newTask } from "@/lib/defaults";
import { spaceHref } from "@/lib/spaces";
import { play } from "@/lib/sound";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** One timed thing in a day: a class or a reminder. */
export function AgendaRow({ item, past }: { item: AgendaItem; past: boolean }) {
  const content = (
    <>
      <span className="w-17 shrink-0 text-[13px] text-muted-foreground tabular-nums">{formatClock(item.time)}</span>
      <span className={cn("min-w-0 flex-1 truncate font-medium", past && "text-muted-foreground")}>{item.title}</span>
      {"course" in item
        ? <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground"><Dot color={item.course.color} />{item.place || "Class"}</span>
        : <Bell aria-label="Reminder" className="size-3.5 shrink-0 text-muted-foreground" />}
    </>
  );
  const row = "flex w-full items-center gap-3 px-5 py-2 transition-colors hover:bg-accent!";
  return (
    <li>
      {"course" in item
        ? <Link href={spaceHref(item.course)} className={row}>{content}</Link>
        : <RowButton className={cn(row, "rounded-none! py-2")} onClick={() => openDialog({ type: "reminder", reminder: item.reminder })}>{content}</RowButton>}
    </li>
  );
}

function planRevision(exam: Task, state: ReturnType<typeof useAppState>, sessions: ReturnType<typeof revisionFor>) {
  const tasks = sessions.map((s) => newTask(state.settings, { ...s, spaceId: exam.spaceId, category: exam.category, priority: "high" }));
  for (const task of tasks) dispatch({ type: "task/save", task });
  play("done");
  toast.success(`${plural(tasks.length, "revision session")} added`, {
    description: tasks.map((t) => formatDay(t.due!, { weekday: "short", month: "short", day: "numeric" })).join(", "),
    action: { label: "Undo", onClick: () => tasks.forEach((t) => dispatch({ type: "task/delete", id: t.id })) },
  });
}

export function DeadlineList({ items }: { items: Deadline[] }) {
  const state = useAppState();
  const today = useToday();
  return (
    <ul className="pb-2">
      {items.map((d) => {
        const days = d.due === null ? null : daysBetween(today, d.due);
        const sessions = d.task ? revisionFor(state, d.task, today) : [];
        const content = (
          <>
            <span className="block truncate font-medium">{d.title}</span>
            <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
              {d.space && <Dot color={d.space.color} />}
              <span className="truncate">{[d.task ? d.space?.name : d.space?.detail, d.task?.kind === "exam" && "Exam", d.upkeep && AREAS[d.upkeep.area].title, d.due && formatDay(d.due, { month: "short", day: "numeric" })].filter(Boolean).join(", ")}</span>
            </span>
          </>
        );
        return (
          <li key={d.key} className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-accent">
            {d.task || d.upkeep
              ? <RowButton className="min-w-0 flex-1" onClick={() => openDialog(d.upkeep ? { type: "upkeep", upkeep: d.upkeep } : { type: "task", task: d.task })}>{content}</RowButton>
              : <Link href={spaceHref(d.space!)} className="min-w-0 flex-1 rounded-sm">{content}</Link>}
            {sessions.length > 0 && <Button type="button" variant="outline" size="sm" onClick={() => planRevision(d.task!, state, sessions)}><BookOpen />Plan revision</Button>}
            <span className={cn("shrink-0 text-right text-[13px] tabular-nums", days !== null && days <= 3 ? "text-foreground" : "text-muted-foreground")}>{days === null ? "No date" : days === 0 ? "Today" : days < 0 ? `${plural(-days, "day")} ago` : plural(days, "day")}</span>
          </li>
        );
      })}
    </ul>
  );
}
