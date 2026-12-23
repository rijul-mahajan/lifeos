"use client";

import { AnimatePresence } from "motion/react";
import { useToday } from "@/lib/store";
import type { Task } from "@/lib/types";
import { TaskRow } from "./task-row";

export function TaskList({ tasks, hideSpace }: { tasks: Task[]; hideSpace?: boolean }) {
  const today = useToday();
  return <ul><AnimatePresence initial={false}>{tasks.map((t) => <TaskRow key={t.id} task={t} today={today} hideSpace={hideSpace} />)}</AnimatePresence></ul>;
}
