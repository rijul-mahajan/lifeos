"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { DialogFrame, Disclosure } from "@/components/dialogs/frame";
import { Button, cx, Field, IconButton, Input, NumberInput, PRIORITIES, Segmented, Textarea } from "@/components/ui";
import { CategorySelect } from "@/components/ui/category-select";
import { PlanFields } from "@/components/ui/plan-fields";
import { addDays } from "@/lib/dates";
import { newId, newTask } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Difficulty, Status, Task } from "@/lib/types";
import { closeDialog, toast } from "@/lib/ui";

const DIFFICULTY = [{ value: "easy", label: "Easy" }, { value: "moderate", label: "Moderate" }, { value: "difficult", label: "Difficult" }] as const;
const STATUS = [{ value: "todo", label: "Not started" }, { value: "doing", label: "In progress" }, { value: "done", label: "Completed" }] as const;

export function TaskForm({ task, defaults }: { task?: Task; defaults?: Partial<Task> }) {
  const { settings } = useAppState();
  const today = useToday();
  const [draft, setDraft] = useState<Task>(() => task ?? newTask(settings, defaults));
  const [status, setStatus] = useState<Status>(draft.status);
  const [step, setStep] = useState("");
  const [error, setError] = useState<string>();
  const set = (patch: Partial<Task>) => setDraft((d) => ({ ...d, ...patch }));

  const addStep = () => {
    if (!step.trim()) return;
    set({ subtasks: [...draft.subtasks, { id: newId(), title: step.trim(), done: false }] });
    setStep("");
  };
  const save = () => {
    if (!draft.title.trim()) return setError("Give the task a short name.");
    // Include a step that was typed but not yet added.
    const subtasks = step.trim() ? [...draft.subtasks, { id: newId(), title: step.trim(), done: false }] : draft.subtasks;
    dispatch({ type: "task/save", task: { ...draft, subtasks: subtasks.filter((s) => s.title.trim()) } });
    if (status !== draft.status) dispatch({ type: "task/status", id: draft.id, status });
    closeDialog();
  };
  const remove = () => {
    dispatch({ type: "task/delete", id: draft.id });
    closeDialog();
    toast({ title: "Task deleted", detail: draft.title, action: { label: "Undo", run: () => dispatch({ type: "task/save", task: task! }) } });
  };

  return (
    <DialogFrame
      title={task ? "Edit task" : "New task"}
      onSubmit={save}
      footer={
        <>
          {task && <Button variant="danger" onClick={remove} className="-ml-2"><Trash2 />Delete</Button>}
          <Button className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="primary">{task ? "Save" : "Add task"}</Button>
        </>
      }
    >
      <Field label="What needs doing?" error={error}>
        {(p) => <Input {...p} data-autofocus maxLength={200} value={draft.title} onChange={(e) => { set({ title: e.target.value }); setError(undefined); }} />}
      </Field>
      {task && (
        <div><p className="mb-1.5 text-[13px] font-medium text-ink-2">Status</p><Segmented label="Status" options={STATUS} value={status} onChange={setStatus} /></div>
      )}
      <Field label="Due">
        {(p) => (
          <div className="flex gap-2 max-sm:flex-wrap">
            <Input {...p} type="date" value={draft.due ?? ""} onChange={(e) => set({ due: e.target.value || null })} className="min-w-0 max-sm:basis-full" />
            {([["Today", today], ["Tomorrow", addDays(today, 1)], ["Someday", null]] as const).map(([label, due]) => (
              <Button key={label} aria-pressed={draft.due === due} onClick={() => set({ due })} className={cx("max-sm:h-11! max-sm:flex-1", draft.due === due && "border-accent/50! bg-accent-soft!")}>{label}</Button>
            ))}
          </div>
        )}
      </Field>
      <div><p className="mb-1.5 text-[13px] font-medium text-ink-2">Priority</p><Segmented label="Priority" options={PRIORITIES} value={draft.priority} onChange={(priority) => set({ priority })} /></div>
      <div>
        <p className="mb-1.5 flex justify-between text-[13px] font-medium text-ink-2">Effort<span className="font-normal text-ink-3 tabular-nums">{draft.xp} XP, {draft.coins} coins</span></p>
        <Segmented label="Effort" options={DIFFICULTY} value={draft.difficulty} onChange={(difficulty: Difficulty) => set({ difficulty, ...settings.points.task[difficulty] })} />
      </div>
      <Field label="Category">{(p) => <CategorySelect {...p} value={draft.category} onChange={(category) => set({ category })} />}</Field>

      <Disclosure title="Break it down" summary={draft.subtasks.length ? `${draft.subtasks.filter((s) => s.done).length} of ${draft.subtasks.length} done` : "Optional"} open={!!task?.subtasks.length}>
        {draft.subtasks.length > 0 && (
          <ul className="space-y-2">
            {draft.subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <input type="checkbox" aria-label={`${s.title} done`} checked={s.done} className="size-4 accent-(--accent)" onChange={() => set({ subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
                <Input aria-label="Step" value={s.title} onChange={(e) => set({ subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })} />
                <IconButton label={`Remove ${s.title}`} onClick={() => set({ subtasks: draft.subtasks.filter((x) => x.id !== s.id) })}><X /></IconButton>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Input
            aria-label="New step"
            placeholder={draft.subtasks.length ? "And then…" : "What's the very first thing to do?"}
            value={step}
            onChange={(e) => setStep(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStep(); } }}
          />
          <Button onClick={addStep} className="max-sm:h-11!"><Plus />Add</Button>
        </div>
      </Disclosure>
      <Disclosure title="Make a plan" summary="Optional" open={!!task && Object.values(task.plan).some(Boolean)}>
        <PlanFields plan={draft.plan} onChange={(plan) => set({ plan })} />
      </Disclosure>
      <Disclosure title="Notes and points" open={!!task?.description}>
        <Field label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="XP">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.xp} onChange={(xp) => set({ xp })} />}</Field>
          <Field label="Coins">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.coins} onChange={(coins) => set({ coins })} />}</Field>
        </div>
      </Disclosure>
    </DialogFrame>
  );
}
