"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { DialogFrame, Disclosure } from "@/components/dialogs/frame";
import { Choice, FormField, NumberInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CategorySelect } from "@/components/category-select";
import { PlanFields } from "@/components/plan-fields";
import { newHabit } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { closeDialog, confirm } from "@/lib/ui";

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
            <Button type="button"
              variant="ghost"
              className="-ml-2 text-destructive hover:text-destructive"
              onClick={() => confirm({
                title: `Delete “${habit.name}”?`, label: "Delete habit",
                body: "Its day-by-day record will be deleted too. Points you earned stay. If you might come back to it, pause it instead.",
                run: () => { dispatch({ type: "habit/delete", id: habit.id }); closeDialog(); },
              })}
            ><Trash2 />Delete</Button>
          )}
          <Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="default">{habit ? "Save" : "Add habit"}</Button>
        </>
      }
    >
      {!habit && active >= 5 && (
        <p className="rounded-lg bg-muted px-3 py-2.5 text-[13px] text-soft">You have {active} active habits. Three to five is easier to keep up, so consider pausing one first.</p>
      )}
      <FormField label="Name" error={errors.name}>{(p) => <Input {...p} data-autofocus maxLength={100} placeholder="Something you can do on a bad day" value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</FormField>
      <div className="space-y-3">
        <Choice label="How often" options={FREQUENCY} value={draft.frequency} onChange={(frequency) => set({ frequency })} />
        {draft.frequency === "weekdays" && (
          <ToggleGroup type="multiple" variant="outline" spacing={1} aria-label="Days" value={draft.days.map(String)} onValueChange={(days) => set({ days: days.map(Number) })} className="w-full animate-rise">
            {DAYS.map(([n, short, long]) => <ToggleGroupItem key={n} value={String(n)} aria-label={long} className="flex-1 text-muted-foreground">{short}</ToggleGroupItem>)}
          </ToggleGroup>
        )}
        {errors.days && <FieldError>{errors.days}</FieldError>}
      </div>
      <Choice label="Effort" note={`${draft.xp} XP, ${draft.coins} coins`} options={SIZE} value={draft.size} onChange={(size) => set({ size, ...settings.points.habit[size] })} />
      <FormField label="Category">{(p) => <CategorySelect {...p} value={draft.category} onChange={(category) => set({ category })} />}</FormField>
      <Disclosure title="Make a plan" summary="Optional" open={Object.values(draft.plan).some(Boolean) || !habit}>
        <PlanFields plan={draft.plan} onChange={(plan) => set({ plan })} />
      </Disclosure>
      <Disclosure title="Notes and points" open={!!habit?.description}>
        <FormField label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="XP">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.xp} onChange={(xp) => set({ xp })} />}</FormField>
          <FormField label="Coins">{(p) => <NumberInput {...p} max={MAX_POINTS} value={draft.coins} onChange={(coins) => set({ coins })} />}</FormField>
        </div>
      </Disclosure>
    </DialogFrame>
  );
}
