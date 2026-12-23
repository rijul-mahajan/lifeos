"use client";

import { Bell, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { DialogFrame, Disclosure } from "@/components/dialogs/frame";
import { Choice, FormField, IconButton, NumberInput, PRIORITIES } from "@/components/shared";
import { DateTimeFields, NotificationNote } from "@/components/planner/reminder-form";
import { SpaceSelect } from "@/components/spaces/space-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CategorySelect } from "@/components/category-select";
import { PlanFields } from "@/components/plan-fields";
import { addDays, formatClock, formatDay, relativeDay, stampOf } from "@/lib/dates";
import { newId, newReminder, newTask, SPACE_CATEGORY } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Day, Difficulty, Reminder, Status, Task, TaskKind } from "@/lib/types";
import { closeDialog } from "@/lib/ui";

const DIFFICULTY = [{ value: "easy", label: "Easy" }, { value: "moderate", label: "Moderate" }, { value: "difficult", label: "Difficult" }] as const;
const KINDS = [{ value: "task", label: "Task" }, { value: "assignment", label: "Assignment" }, { value: "exam", label: "Exam" }] as const;
const STATUS = [{ value: "todo", label: "Not started" }, { value: "doing", label: "In progress" }, { value: "done", label: "Completed" }] as const;

export function TaskForm({ task, defaults }: { task?: Task; defaults?: Partial<Task> }) {
  const { settings, spaces, reminders } = useAppState();
  const existing = reminders.find((r) => r.taskId === task?.id);
  const today = useToday();
  const [draft, setDraft] = useState<Task>(() => task ?? newTask(settings, defaults));
  const [status, setStatus] = useState<Status>(draft.status);
  const [step, setStep] = useState("");
  const [error, setError] = useState<string>();
  const [reminder, setReminder] = useState<Reminder | null>(existing ?? null);
  const [reminderError, setReminderError] = useState<string>();
  const course = spaces.find((s) => s.id === draft.spaceId)?.kind === "course";
  const set = (patch: Partial<Task>) => setDraft((d) => ({ ...d, ...patch }));

  const setDue = (due: Day | null) => {
    set({ due });
    // A reminder for the due date follows it.
    if (reminder && due && reminder.date === draft.due) setReminder({ ...reminder, date: due });
    setReminderError(undefined);
  };
  const setSpace = (id: string | null) => {
    const space = spaces.find((s) => s.id === id);
    set({ spaceId: id, ...(space && { category: SPACE_CATEGORY[space.kind] }), ...(space?.kind !== "course" && { kind: "task" as const }) });
  };

  const addStep = () => {
    if (!step.trim()) return;
    set({ subtasks: [...draft.subtasks, { id: newId(), title: step.trim(), done: false }] });
    setStep("");
  };
  const save = () => {
    if (!draft.title.trim()) return setError("Give the task a short name.");
    const moved = reminder && (reminder.date !== existing?.date || reminder.time !== existing.time);
    if (moved && (!reminder.time || `${reminder.date}T${reminder.time}` <= stampOf(new Date(), settings.timeZone))) return setReminderError("Choose a time that's still ahead.");
    // Include a step that was typed but not yet added.
    const subtasks = step.trim() ? [...draft.subtasks, { id: newId(), title: step.trim(), done: false }] : draft.subtasks;
    dispatch({ type: "task/save", task: { ...draft, subtasks: subtasks.filter((s) => s.title.trim()) } });
    if (status !== draft.status) dispatch({ type: "task/status", id: draft.id, status });
    if (existing && !reminder) dispatch({ type: "reminder/delete", id: existing.id });
    if (reminder && (moved || existing?.title !== draft.title.trim())) dispatch({ type: "reminder/save", reminder: { ...reminder, title: draft.title, taskId: draft.id } });
    closeDialog();
  };
  const remove = () => {
    dispatch({ type: "task/delete", id: draft.id });
    closeDialog();
    toast("Task deleted", { description: draft.title, action: { label: "Undo", onClick: () => {
      dispatch({ type: "task/save", task: task! });
      if (existing) dispatch({ type: "reminder/restore", reminder: existing });
    } } });
  };

  return (
    <DialogFrame
      title={task ? "Edit task" : "New task"}
      onSubmit={save}
      footer={
        <>
          {task && <Button type="button" variant="ghost" onClick={remove} className="-ml-2 text-destructive hover:text-destructive"><Trash2 />Delete</Button>}
          <Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="default">{task ? "Save" : "Add task"}</Button>
        </>
      }
    >
      <FormField label="What needs doing?" error={error}>
        {(p) => <Input {...p} data-autofocus maxLength={200} value={draft.title} onChange={(e) => { set({ title: e.target.value }); setError(undefined); }} />}
      </FormField>
      {task && (
        <Choice label="Status" options={STATUS} value={status} onChange={setStatus} />
      )}
      <FormField label="Due">
        {(p) => (
          <div className="flex gap-2 max-sm:flex-wrap">
            <DatePicker {...p} value={draft.due} today={today} onChange={setDue} className="flex-1 max-sm:basis-full">
              {draft.due ? formatDay(draft.due, { weekday: "short", month: "short", day: "numeric" }) : "No date"}
            </DatePicker>
            {([["Today", today], ["Tomorrow", addDays(today, 1)], ["Someday", null]] as const).map(([label, due]) => (
              <Button key={label} type="button" variant={draft.due === due ? "secondary" : "ghost"} aria-pressed={draft.due === due} onClick={() => setDue(due)} className="px-3 max-sm:flex-1">{label}</Button>
            ))}
          </div>
        )}
      </FormField>
      <Choice label="Priority" options={PRIORITIES} value={draft.priority} onChange={(priority) => set({ priority })} />
      <Choice label="Effort" note={`${draft.xp} XP, ${draft.coins} coins`} options={DIFFICULTY} value={draft.difficulty} onChange={(difficulty: Difficulty) => set({ difficulty, ...settings.points.task[difficulty] })} />
      {spaces.length > 0 && <FormField label="Part of">{(p) => <SpaceSelect {...p} value={draft.spaceId} onChange={setSpace} />}</FormField>}
      {(course || draft.kind !== "task") && <Choice label="Type" options={KINDS} value={draft.kind} onChange={(kind: TaskKind) => set({ kind })} />}
      <FormField label="Category">{(p) => <CategorySelect {...p} value={draft.category} onChange={(category) => set({ category })} />}</FormField>

      <Disclosure title="Remind me" summary={reminder?.time ? `${relativeDay(reminder.date, today)}, ${formatClock(reminder.time)}` : "Optional"} open={!!existing}>
        {reminder ? (
          <>
            <div className="flex items-center gap-2">
              <DateTimeFields date={reminder.date} time={reminder.time} today={today} onChange={(patch) => { setReminder({ ...reminder, ...patch }); setReminderError(undefined); }} />
              <IconButton label="Remove reminder" size="icon" onClick={() => { setReminder(null); setReminderError(undefined); }}><X /></IconButton>
            </div>
            <NotificationNote />
          </>
        ) : <Button type="button" variant="outline" onClick={() => setReminder(newReminder(today, draft.due && draft.due > today ? { date: draft.due } : {}))}><Bell />Add a reminder</Button>}
      </Disclosure>
      {reminderError && <FieldError>{reminderError}</FieldError>}
      <Disclosure title="Break it down" summary={draft.subtasks.length ? `${draft.subtasks.filter((s) => s.done).length} of ${draft.subtasks.length} done` : "Optional"} open={!!task?.subtasks.length}>
        {draft.subtasks.length > 0 && (
          <ul className="space-y-2">
            {draft.subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <Checkbox aria-label={`${s.title} done`} checked={s.done} onCheckedChange={() => set({ subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
                <Input aria-label="Step" value={s.title} onChange={(e) => set({ subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })} />
                <IconButton label={`Remove ${s.title}`} tip="Remove step" onClick={() => set({ subtasks: draft.subtasks.filter((x) => x.id !== s.id) })}><X /></IconButton>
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
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addStep(); } }}
          />
          <Button type="button" variant="outline" onClick={addStep} className="max-sm:h-11!"><Plus />Add</Button>
        </div>
      </Disclosure>
      <Disclosure title="Make a plan" summary="Optional" open={!!task && Object.values(task.plan).some(Boolean)}>
        <PlanFields plan={draft.plan} onChange={(plan) => set({ plan })} />
      </Disclosure>
      <Disclosure title="Notes and points" open={!!task?.description}>
        <FormField label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="XP">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.xp} onChange={(xp) => set({ xp })} />}</FormField>
          <FormField label="Coins">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.coins} onChange={(coins) => set({ coins })} />}</FormField>
        </div>
      </Disclosure>
    </DialogFrame>
  );
}
