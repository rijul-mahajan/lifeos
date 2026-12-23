"use client";

import { useIsPresent } from "motion/react";
import { ArrowRight, Pause, Play, Timer } from "lucide-react";
import { useState } from "react";
import { CategoryTag, Check, Collapse, Dot, IconButton, PRIORITIES, PriorityIcon, RowButton, Tip } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { relativeDay } from "@/lib/dates";
import { dispatch, useAppState } from "@/lib/store";
import type { Day, Priority, Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

function dueLabel(due: Day, today: Day) {
  const label = relativeDay(due, today);
  return due < today ? `From ${label === "Yesterday" ? "yesterday" : label}` : label;
}

export function TaskRow({ task, today, hideDue, hideSpace }: { task: Task; today: Day; hideDue?: boolean; hideSpace?: boolean }) {
  const { categories, spaces } = useAppState();
  const space = spaces.find((s) => s.id === task.spaceId);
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
      <div className="group flex gap-3.5 px-5 py-3 transition-colors duration-200 hover:bg-accent">
        <div className="pt-px"><Check checked={done} onChange={toggle} label={`Complete ${task.title}`} /></div>
        <div className="min-w-0 flex-1">
          <RowButton onClick={() => openDialog({ type: "task", task })} className="block w-full rounded text-left">
            <span className={cn("font-medium decoration-muted-foreground transition-colors duration-300", done && "text-muted-foreground line-through")}>{task.title}</span>
          </RowButton>
          {next && (
            <Tip label="Mark step done" align="start">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => dispatch({ type: "task/subtask", id: task.id, subtaskId: next.id })}
                className="group/step -mx-1.5 mt-0.5 h-7 max-w-full justify-start gap-1.5 px-1.5 text-[13px] font-normal text-soft hover:bg-brand-soft has-[>svg]:px-1.5 max-sm:h-9 dark:hover:bg-brand-soft"
              >
                <ArrowRight className="size-3.5 shrink-0 text-brand transition-transform group-hover/step:translate-x-0.5" />
                <span key={next.id} className="animate-rise truncate">{next.title}</span>
                <span className="text-muted-foreground tabular-nums">{task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}</span>
              </Button>
            </Tip>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted-foreground">
            {task.status === "doing" && !done && <span className="flex items-center gap-1.5 text-brand"><span className="size-1.5 animate-pulse-soft rounded-full bg-current" />In progress</span>}
            {task.kind === "exam" && <span className="text-soft">Exam</span>}
            {space ? !hideSpace && <span className="inline-flex min-w-0 items-center gap-1.5"><Dot color={space.color} /><span className="truncate">{space.name}</span></span> : <CategoryTag categories={categories} id={task.category} />}
            {task.due && !hideDue && !done && <span>{dueLabel(task.due, today)}</span>}
            <span className="tabular-nums">{task.xp} XP</span>
          </div>
        </div>
        {!done && (
          <div className="flex shrink-0 items-start">
            <IconButton label={`Focus on ${task.title}`} tip="Focus on this" onClick={() => openDialog({ type: "focus", taskId: task.id })} className="transition-opacity focus-visible:opacity-100 max-sm:hidden pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"><Timer /></IconButton>
            <IconButton
              label={task.status === "doing" ? `Pause ${task.title}` : `Start ${task.title}`}
              tip={task.status === "doing" ? "Pause task" : "Start task"}
              onClick={() => dispatch({ type: "task/status", id: task.id, status: task.status === "doing" ? "todo" : "doing" })}
              className="transition-opacity focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
            >
              {task.status === "doing" ? <Pause /> : <Play />}
            </IconButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton
                  label={`Priority of ${task.title}: ${task.priority}`}
                  tip={`Priority: ${PRIORITIES.find((p) => p.value === task.priority)?.label}`}
                  className={cn(task.priority === "high" && "text-foreground")}
                >
                  <PriorityIcon priority={task.priority} />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Priority</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={task.priority} onValueChange={(priority) => dispatch({ type: "task/save", task: { ...task, priority: priority as Priority } })}>
                  {PRIORITIES.map((p) => <DropdownMenuRadioItem key={p.value} value={p.value}>{p.label}<span className="ml-auto text-muted-foreground"><PriorityIcon priority={p.value} /></span></DropdownMenuRadioItem>)}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </Collapse>
  );
}
