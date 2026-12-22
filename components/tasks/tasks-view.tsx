"use client";

import { AnimatePresence } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button, Empty, PageHeader, Panel, Segmented, Select } from "@/components/ui";
import { formatDay, relativeDay } from "@/lib/dates";
import { completedOn, openToday } from "@/lib/engine";
import { useAppState, useToday } from "@/lib/store";
import type { Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { QuickAdd } from "./quick-add";
import { TaskRow } from "./task-row";

const VIEWS = [{ value: "today", label: "Today" }, { value: "upcoming", label: "Upcoming" }, { value: "all", label: "All" }, { value: "completed", label: "Completed" }] as const;
type View = (typeof VIEWS)[number]["value"];

const EMPTY: Record<View, string> = {
  today: "Nothing for today. Add one small thing you want to accomplish.",
  upcoming: "Nothing coming up.",
  all: "Add one small thing you want to accomplish.",
  completed: "Finished tasks will be kept here.",
};

export function TasksView() {
  const state = useAppState();
  const today = useToday();
  const [view, setView] = useState<View>("today");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const latest = (a: Task, b: Task) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "");
  const soonest = (a: Task, b: Task) => (a.due ?? "9999").localeCompare(b.due ?? "9999");
  const doneTasks = state.tasks.filter((t) => t.status === "done").sort(latest);
  const nowOpen = openToday(state, today);
  const later = state.tasks.filter((t) => t.status !== "done" && !nowOpen.includes(t)).sort(soonest);

  const groups: { title: string; tasks: Task[]; hideDue?: boolean }[] = [];
  if (view === "today" || view === "all") groups.push({ title: "To do today", tasks: nowOpen });
  if (view === "today") groups.push({ title: "Done today", tasks: doneTasks.filter((t) => completedOn(state, t, today)) });
  if (view === "upcoming" || view === "all") {
    for (const due of new Set(later.map((t) => t.due))) {
      const tasks = later.filter((t) => t.due === due);
      if (due === null) groups.push({ title: "Someday", tasks });
      else groups.push({ title: `${relativeDay(due, today)}${relativeDay(due, today) === "Tomorrow" ? "" : `, ${formatDay(due, { month: "short", day: "numeric" })}`}`, tasks, hideDue: true });
    }
  }
  if (view === "all" || view === "completed") groups.push({ title: "Completed", tasks: doneTasks });

  const match = (t: Task) => (!category || t.category === category) && (!status || t.status === status);
  const shown = groups.map((g) => ({ ...g, tasks: g.tasks.filter(match) })).filter((g) => g.tasks.length);
  const filtered = !!(category || status);

  return (
    <>
      <PageHeader title="Tasks">
        <Button variant="primary" onClick={() => openDialog({ type: "task", defaults: view === "today" ? { due: today } : undefined })}><Plus />New task</Button>
      </PageHeader>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="View" options={VIEWS} value={view} onChange={(v) => { setView(v); setStatus(""); }} className="max-sm:w-full" />
        <div className="flex gap-2 max-sm:w-full">
          <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="sm:w-44">
            <option value="">All categories</option>
            {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          {view !== "completed" && (
            <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-36">
              <option value="">Any status</option>
              <option value="todo">Not started</option>
              <option value="doing">In progress</option>
              <option value="done">Completed</option>
            </Select>
          )}
        </div>
      </div>
      <Panel key={view} className="animate-rise overflow-clip">
        {view !== "completed" && <div className="border-b border-line"><QuickAdd due={view === "today" ? today : null} placeholder={view === "today" ? "Add something for today" : "Add something for later"} /></div>}
        <AnimatePresence initial={false}>
          {shown.map((g) => (
            <section key={g.title} className="border-line not-last:border-b">
              <h2 className="flex justify-between px-5 pt-4 pb-1 text-[13px] font-medium text-ink-3">{g.title}<span className="tabular-nums">{g.tasks.length}</span></h2>
              <ul className="pb-2"><AnimatePresence initial={false} propagate>{g.tasks.map((t) => <TaskRow key={t.id} task={t} today={today} hideDue={g.hideDue} />)}</AnimatePresence></ul>
            </section>
          ))}
        </AnimatePresence>
        {shown.length === 0 && (
          <Empty title={filtered ? "No tasks match these filters." : EMPTY[view]}>
            {filtered && <Button onClick={() => { setCategory(""); setStatus(""); }}>Clear filters</Button>}
          </Empty>
        )}
      </Panel>
    </>
  );
}
