"use client";

import { Bell, ChevronLeft, ChevronRight, ListTodo, Plus } from "lucide-react";
import Link from "next/link";
import { type ComponentProps, useState } from "react";
import { AdviceList } from "@/components/areas/needs-you";
import { DatePicker } from "@/components/date-picker";
import { Check, Dot, EmptyState, IconButton, PageHeader, Panel, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { advise } from "@/lib/advisor";
import { type AgendaItem, agendaFor, deadlines, tasksOn } from "@/lib/agenda";
import { addDays, formatClock, formatDay, range, weekStart } from "@/lib/dates";
import { spaceHref } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Day, Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { DeadlineList } from "./agenda";
import { RemindersPanel } from "./reminders-panel";

const SOMEDAY = "someday";

export function PlannerView() {
  const state = useAppState();
  const today = useToday();
  const [start, setStart] = useState(() => weekStart(today));
  const [over, setOver] = useState<string | null>(null);
  const end = addDays(start, 6);
  const someday = state.tasks.filter((t) => !t.due && t.status !== "done");
  const busy = advise(state, today).filter((a) => a.action.type === "move");
  const horizon = deadlines(state, end < today ? today : addDays(end, 1), 42);

  /** Makes a day, or the Someday list, accept a dragged task. The task's own form does the same without a mouse. */
  const drop = (key: string): ComponentProps<"div"> => ({
    onDragOver: (e) => { e.preventDefault(); if (over !== key) setOver(key); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); },
    onDrop: (e) => {
      e.preventDefault();
      setOver(null);
      const task = state.tasks.find((t) => t.id === e.dataTransfer.getData("text/plain"));
      if (task) dispatch({ type: "tasks/schedule", due: { [task.id]: { due: key === SOMEDAY ? null : key, status: task.status } } });
    },
  });

  return (
    <>
      <PageHeader title="Planner" note={`${formatDay(start, { month: "long", day: "numeric" })} to ${formatDay(end, { month: "long", day: "numeric" })}`}>
        <div className="flex items-center gap-1">
          {start !== weekStart(today) && <Button type="button" variant="ghost" onClick={() => setStart(weekStart(today))}>This week</Button>}
          <IconButton label="Previous week" size="icon" onClick={() => setStart(addDays(start, -7))}><ChevronLeft /></IconButton>
          <DatePicker value={start} today={today} onChange={(d) => setStart(weekStart(d))}>Go to date</DatePicker>
          <IconButton label="Next week" size="icon" onClick={() => setStart(addDays(start, 7))}><ChevronRight /></IconButton>
        </div>
      </PageHeader>

      {busy.length > 0 && <Panel className="mb-5 pt-2"><AdviceList items={busy} /></Panel>}
      <Panel className="mb-5 overflow-clip">
        <div className="grid divide-y xl:grid-cols-7 xl:divide-x xl:divide-y-0">
          {range(start, 7).map((day) => (
            <DayColumn key={day} day={day} today={today} items={agendaFor(state, day)} tasks={tasksOn(state, day, today)} active={over === day} {...drop(day)} />
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Panel title="Someday" {...drop(SOMEDAY)} className={cn("transition-colors", over === SOMEDAY && "bg-accent")} action={<IconButton label="Add task for someday" className="-mr-2" onClick={() => openDialog({ type: "task" })}><Plus /></IconButton>}>
          {someday.length ? (
            <>
              <p className="px-5 pb-2 text-[13px] text-muted-foreground max-xl:hidden">Drag a task onto a day when you're ready for it.</p>
              <ul className="space-y-0.5 px-3 pb-3">{someday.map((t) => <PlannedTask key={t.id} task={t} />)}</ul>
            </>
          ) : <EmptyState title="Tasks without a date wait here." />}
        </Panel>
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <RemindersPanel />
          {horizon.length > 0 && <Panel title="Further ahead"><DeadlineList items={horizon} /></Panel>}
        </div>
      </div>
    </>
  );
}

function DayColumn({ day, today, items, tasks, active, ...props }: ComponentProps<"div"> & { day: Day; today: Day; items: AgendaItem[]; tasks: Task[]; active: boolean }) {
  const name = formatDay(day, { weekday: "long" });
  const nothing = !items.length && !tasks.length;
  return (
    <section {...props} data-tour={day === today ? "planner" : undefined} aria-label={formatDay(day, { weekday: "long", month: "long", day: "numeric" })} aria-current={day === today ? "date" : undefined} className={cn("group/day min-w-0 px-2 pt-2 pb-2.5 transition-colors xl:min-h-72 xl:pb-4", active && "bg-accent")}>
      <header className="flex items-center justify-between pl-2">
        <h2 className={cn("flex items-baseline gap-1.5 text-[13px] font-medium", day === today ? "text-brand" : "text-muted-foreground")}>
          <span className="xl:hidden">{name}</span><span aria-hidden className="max-xl:hidden">{name.slice(0, 3)}</span>
          <span className={cn("tabular-nums", day > today && "text-foreground")}>{Number(day.slice(8))}</span>
        </h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><IconButton label={`Add to ${name}`} disabled={day < today}><Plus /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => openDialog({ type: "task", defaults: { due: day } })}><ListTodo />Task</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ type: "reminder", defaults: { date: day } })}><Bell />Reminder</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      {nothing ? <p className="px-2 pt-0.5 pb-1 text-[13px] text-muted-foreground xl:hidden">Free</p> : (
        <ul className="mt-1 space-y-0.5">
          {items.map((i) => <Timed key={i.key} item={i} />)}
          {tasks.map((t) => <PlannedTask key={t.id} task={t} />)}
        </ul>
      )}
    </section>
  );
}

function Timed({ item }: { item: AgendaItem }) {
  const time = <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">{"course" in item ? <Dot color={item.course.color} /> : <Bell aria-label="Reminder" className="size-3" />}{formatClock(item.time)}</span>;
  const box = "block w-full rounded-lg px-2 py-1.5 transition-colors hover:bg-accent!";
  const title = <span className="line-clamp-2 text-[13px] leading-snug font-medium wrap-anywhere">{item.title}</span>;
  return (
    <li>
      {"course" in item
        ? <Link href={spaceHref(item.course)} className={box}>{time}{title}{item.place && <span className="block truncate text-xs text-muted-foreground">{item.place}</span>}</Link>
        : <RowButton onClick={() => openDialog({ type: "reminder", reminder: item.reminder })} className={cn(box, "rounded-lg px-2 py-1.5")}>{time}{title}</RowButton>}
    </li>
  );
}

function PlannedTask({ task }: { task: Task }) {
  const { spaces } = useAppState();
  const done = task.status === "done";
  const space = spaces.find((s) => s.id === task.spaceId);
  return (
    <li draggable={!done} onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }} className={cn("flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent", !done && "pointer-fine:cursor-grab")}>
      <span className="-ml-0.5 origin-top-left scale-[0.8]"><Check checked={done} label={`Complete ${task.title}`} onChange={() => dispatch({ type: "task/status", id: task.id, status: done ? "todo" : "done" })} /></span>
      <RowButton className="-ml-1 min-w-0 flex-1" onClick={() => openDialog({ type: "task", task })}>
        <span className={cn("line-clamp-3 text-[13px] leading-snug wrap-anywhere", task.kind !== "task" && "font-medium", done && "text-muted-foreground line-through")}>{task.title}</span>
        {(space || task.kind === "exam") && <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">{space && <Dot color={space.color} />}<span className="truncate">{[task.kind === "exam" && "Exam", space?.name].filter(Boolean).join(", ")}</span></span>}
      </RowButton>
    </li>
  );
}
