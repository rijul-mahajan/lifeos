"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { DialogFrame, Disclosure } from "@/components/dialogs/frame";
import { Button, cx, Field, Input, NumberInput, Segmented, Textarea } from "@/components/ui";
import { CategorySelect } from "@/components/ui/category-select";
import { PlanFields } from "@/components/ui/plan-fields";
import { newHabit } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { closeDialog, openDialog } from "@/lib/ui";

const FREQUENCY = [{ value: "daily", label: "Every day" }, { value: "weekdays", label: "Some days" }, { value: "weekly", label: "Once a week" }] as const;
const SIZE = [{ value: "small", label: "Small" }, { value: "moderate", label: "Moderate" }] as const;
const DAYS: [n: number, short: string, long: string][] = [
  [1, "M", "Monday"], [2, "T", "Tuesday"], [3, "W", "Wednesday"], [4, "T", "Thursday"], [5, "F", "Friday"], [6, "S", "Saturday"], [0, "S", "Sunday"],
];

export function HabitForm({ habit }: { habit?: Habit }) {
  const { settings, habits } = useAppState();
  const [draft, setDraft] = useState<Habit>(() => habit ?? newHabit(settings));
  const [errors, setErrors] = useState<{ name?: string; days?: string }>({});
  const set = (patch: Partial<Habit>) => { setDraft((d) => ({ ...d, ...patch })); setErrors({}); };
  const active = habits.filter((h) => h.active).length;

  const save = () => {
    const next = {
      name: draft.name.trim() ? undefined : "Give the habit a name.",
      days: draft.frequency === "weekdays" && !draft.days.length ? "Pick at least one day." : undefined,
    };
    if (next.name || next.days) return setErrors(next);
    dispatch({ type: "habit/save", habit: draft });
    closeDialog();
  };

  return (
    <DialogFrame
      title={habit ? "Edit habit" : "New habit"}
      onSubmit={save}
      footer={
        <>
          {habit && (
            <Button
              variant="danger"
              className="-ml-2"
              onClick={() => openDialog({
                type: "confirm", title: `Delete “${habit.name}”?`, label: "Delete habit",
                body: "Its day-by-day record will be deleted too. Points you earned stay. If you might come back to it, pause it instead.",
                run: () => dispatch({ type: "habit/delete", id: habit.id }),
              })}
            ><Trash2 />Delete</Button>
          )}
          <Button className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="primary">{habit ? "Save" : "Add habit"}</Button>
        </>
      }
    >
      {!habit && active >= 5 && (
        <p className="rounded-lg bg-sunken px-3 py-2.5 text-[13px] text-ink-2">You have {active} active habits. Three to five is easier to keep up, so consider pausing one first.</p>
      )}
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} data-autofocus maxLength={100} placeholder="Something you can do on a bad day" value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">How often</p>
        <Segmented label="How often" options={FREQUENCY} value={draft.frequency} onChange={(frequency) => set({ frequency })} />
        {draft.frequency === "weekdays" && (
          <div className="mt-3 flex animate-rise justify-between gap-1.5">
            {DAYS.map(([n, short, long]) => {
              const on = draft.days.includes(n);
              return (
                <button key={n} type="button" aria-label={long} aria-pressed={on} onClick={() => set({ days: on ? draft.days.filter((d) => d !== n) : [...draft.days, n] })}
                  className={cx("size-10 rounded-full border text-[13px] font-medium transition duration-200 active:scale-90", on ? "border-accent bg-accent text-on-accent" : "border-line text-ink-2 hover:border-line-strong")}>{short}</button>
              );
            })}
          </div>
        )}
        {errors.days && <p role="alert" className="mt-1.5 text-[13px] text-danger">{errors.days}</p>}
      </div>
      <div>
        <p className="mb-1.5 flex justify-between text-[13px] font-medium text-ink-2">Effort<span className="font-normal text-ink-3 tabular-nums">{draft.xp} XP, {draft.coins} coins</span></p>
        <Segmented label="Effort" options={SIZE} value={draft.size} onChange={(size) => set({ size, ...settings.points.habit[size] })} />
      </div>
      <Field label="Category">{(p) => <CategorySelect {...p} value={draft.category} onChange={(category) => set({ category })} />}</Field>
      <Disclosure title="Make a plan" summary="Optional" open={Object.values(draft.plan).some(Boolean) || !habit}>
        <PlanFields plan={draft.plan} onChange={(plan) => set({ plan })} />
      </Disclosure>
      <Disclosure title="Notes and points" open={!!habit?.description}>
        <Field label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="XP">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.xp} onChange={(xp) => set({ xp })} />}</Field>
          <Field label="Coins">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.coins} onChange={(coins) => set({ coins })} />}</Field>
        </div>
      </Disclosure>
    </DialogFrame>
  );
}
