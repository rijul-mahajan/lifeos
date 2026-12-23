"use client";

import { AnimatePresence } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { CategorySelect } from "@/components/category-select";
import { EmptyState, OptionSelect, PageHeader, Panel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDay, relativeDay } from "@/lib/dates";
import { completedOn, openToday } from "@/lib/engine";
import { useAppState, useToday } from "@/lib/store";
import type { Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { QuickAdd } from "./quick-add";
import { TaskRow } from "./task-row";

const VIEWS = [{ value: "today", label: "Today" }, { value: "upcoming", label: "Upcoming" }, { value: "all", label: "All" }, { value: "completed", label: "Completed" }] as const;
type View = (typeof VIEWS)[number]["value"];

const STATUSES = [{ value: "", label: "Any status" }, { value: "todo", label: "Not started" }, { value: "doing", label: "In progress" }, { value: "done", label: "Completed" }];

/** Finished tasks shown at first. Years of them would take seconds to draw. */
const PAGE = 50;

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
  const [limit, setLimit] = useState(PAGE);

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
    <Tabs value={view} onValueChange={(v) => { setView(v as View); setStatus(""); setLimit(PAGE); }} className="block">
      <PageHeader title="Tasks">
        <Button type="button" variant="default" onClick={() => openDialog({ type: "task", defaults: view === "today" ? { due: today } : undefined })}><Plus />New task</Button>
      </PageHeader>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <TabsList className="max-sm:w-full">{VIEWS.map((v) => <TabsTrigger key={v.value} value={v.value} className="px-3 max-sm:px-1.5">{v.label}</TabsTrigger>)}</TabsList>
        <div className="flex gap-2 max-sm:w-full">
          <CategorySelect aria-label="Filter by category" none="All categories" value={category || null} onChange={(id) => setCategory(id ?? "")} className="sm:w-48" />
          {view !== "completed" && (
            <OptionSelect aria-label="Filter by status" value={status} onChange={setStatus} className="sm:w-36" options={STATUSES} />
          )}
        </div>
      </div>
      <TabsContent key={view} value={view}>
      <Panel className="animate-rise overflow-clip">
        {view !== "completed" && <div data-tour="add-task" className="border-b border-border"><QuickAdd due={view === "today" ? today : null} placeholder={view === "today" ? "Add something for today" : "Add something for later"} /></div>}
        <AnimatePresence initial={false}>
          {shown.map((g) => (
            <section key={g.title} className="border-border not-last:border-b">
              <h2 className="flex justify-between px-5 pt-4 pb-1 text-[13px] font-medium text-muted-foreground">{g.title}<span className="tabular-nums">{g.tasks.length}</span></h2>
              <ul className="pb-2"><AnimatePresence initial={false} propagate>{(g.title === "Completed" ? g.tasks.slice(0, limit) : g.tasks).map((t) => <TaskRow key={t.id} task={t} today={today} hideDue={g.hideDue} />)}</AnimatePresence></ul>
              {g.title === "Completed" && g.tasks.length > limit && <div className="border-t p-2"><Button type="button" variant="ghost" size="sm" onClick={() => setLimit(limit + PAGE)}>Show older</Button></div>}
            </section>
          ))}
        </AnimatePresence>
        {shown.length === 0 && (
          <EmptyState title={filtered ? "No tasks match these filters." : EMPTY[view]}>
            {filtered && <Button type="button" variant="outline" onClick={() => { setCategory(""); setStatus(""); }}>Clear filters</Button>}
          </EmptyState>
        )}
      </Panel>
      </TabsContent>
    </Tabs>
  );
}
