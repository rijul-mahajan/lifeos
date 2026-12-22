"use client";

import { useIsPresent } from "motion/react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { CategoryTag, Check, Collapse, cx, IconButton, PRIORITIES, PriorityIcon } from "@/components/ui";
import { relativeDay } from "@/lib/dates";
import { dispatch, useAppState } from "@/lib/store";
import type { Day, Priority, Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";

function dueLabel(due: Day, today: Day) {
  const label = relativeDay(due, today);
  return due < today ? `From ${label === "Yesterday" ? "yesterday" : label}` : label;
}

export function TaskRow({ task, today, hideDue }: { task: Task; today: Day; hideDue?: boolean }) {
  const { categories } = useAppState();
  const present = useIsPresent();
  const [finishing, setFinishing] = useState(false);
  // A row leaving the list keeps its old task, so remember that it was just checked.
  const done = task.status === "done" || (!present && finishing);
  const next = done ? undefined : task.subtasks.find((s) => !s.done);

  const toggle = () => {
    setFinishing(!done);
    dispatch({ type: "task/status", id: task.id, status: done ? "todo" : "done" });
  };

  return (
    <Collapse delay={finishing ? 0.45 : 0}>
      <div className="group flex gap-3.5 px-5 py-3 transition-colors duration-200 hover:bg-hover">
        <div className="pt-px"><Check checked={done} onChange={toggle} label={`Complete ${task.title}`} /></div>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => openDialog({ type: "task", task })} className="block w-full rounded text-left">
            <span className={cx("font-medium decoration-ink-3 transition-colors duration-300", done && "text-ink-3 line-through")}>{task.title}</span>
          </button>
          {next && (
            <button
              type="button"
              onClick={() => dispatch({ type: "task/subtask", id: task.id, subtaskId: next.id })}
              title="Mark this step done"
              className="group/step -mx-1.5 mt-0.5 flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[13px] text-ink-2 transition-colors hover:bg-accent-soft hover:text-ink max-sm:py-1.5"
            >
              <ArrowRight className="size-3.5 shrink-0 text-accent transition-transform group-hover/step:translate-x-0.5" />
              <span key={next.id} className="animate-rise truncate">{next.title}</span>
              <span className="text-ink-3 tabular-nums">{task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}</span>
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-3">
            {task.status === "doing" && !done && <span className="flex items-center gap-1.5 text-accent"><span className="size-1.5 animate-pulse-soft rounded-full bg-current" />In progress</span>}
            <CategoryTag categories={categories} id={task.category} />
            {task.due && !hideDue && !done && <span>{dueLabel(task.due, today)}</span>}
            <span className="tabular-nums">{task.xp} XP</span>
          </div>
        </div>
        {!done && (
          <div className="flex shrink-0 items-start">
            <IconButton
              label={task.status === "doing" ? `Pause ${task.title}` : `Start ${task.title}`}
              onClick={() => dispatch({ type: "task/status", id: task.id, status: task.status === "doing" ? "todo" : "doing" })}
              className="transition-opacity focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
            >
              {task.status === "doing" ? <Pause /> : <Play />}
            </IconButton>
            <span className={cx("relative grid size-8 place-items-center rounded-lg transition-colors hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:size-10", task.priority === "high" ? "text-ink" : "text-ink-3")} title={`${PRIORITIES.find((p) => p.value === task.priority)!.label} priority`}>
              <PriorityIcon priority={task.priority} />
              <select
                aria-label={`Priority of ${task.title}`}
                value={task.priority}
                onChange={(e) => dispatch({ type: "task/save", task: { ...task, priority: e.target.value as Priority } })}
                className="absolute inset-0 cursor-pointer appearance-none opacity-0"
              >
                {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label} priority</option>)}
              </select>
            </span>
          </div>
        )}
      </div>
    </Collapse>
  );
}
