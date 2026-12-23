"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ColorPicker } from "@/components/color-picker";
import { DatePicker } from "@/components/date-picker";
import { DialogFrame } from "@/components/dialogs/frame";
import { CATEGORY_COLORS, FormField, IconButton, OptionSelect, TimeInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { addDays, formatDay } from "@/lib/dates";
import { newSpace } from "@/lib/defaults";
import { SPACE_META, spaceHref, STAGES } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { ClassTime, Space, SpaceKind, Stage } from "@/lib/types";
import { closeDialog } from "@/lib/ui";

const FIELDS: Record<SpaceKind, { name: string; detail: string; detailHint?: string; due: string }> = {
  course: { name: "Course", detail: "Code or teacher", due: "" },
  application: { name: "Role", detail: "Company or organisation", due: "Apply by" },
  goal: { name: "Goal", detail: "Why it matters to you", detailHint: "Shown on the goal, for days when it feels far away.", due: "Aim for" },
};
// 1 January 2024 was a Monday.
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map((d, i) => ({ value: String(d), label: formatDay(addDays("2024-01-01", i), { weekday: "long" }) }));

export function SpaceForm({ kind, space }: { kind: SpaceKind; space?: Space }) {
  const { spaces } = useAppState();
  const today = useToday();
  const router = useRouter();
  const [draft, setDraft] = useState(() => space ?? newSpace(kind, { color: spaces.filter((s) => s.kind === kind).length % CATEGORY_COLORS.length }));
  const [errors, setErrors] = useState<{ name?: string; classes?: string }>({});
  const set = (patch: Partial<Space>) => { setDraft((d) => ({ ...d, ...patch })); setErrors({}); };
  const setClass = (i: number, patch: Partial<ClassTime>) => set({ classes: draft.classes.map((c, n) => (n === i ? { ...c, ...patch } : c)) });
  const f = FIELDS[kind];
  const { noun } = SPACE_META[kind];

  const save = () => {
    const next = {
      name: draft.name.trim() ? undefined : "Give it a name.",
      classes: draft.classes.some((c) => !c.start || c.end <= c.start) ? "Each class needs a start, and an end after it." : undefined,
    };
    if (next.name || next.classes) return setErrors(next);
    dispatch({ type: "space/save", space: draft });
    closeDialog();
    if (!space) router.push(spaceHref(draft));
  };

  return (
    <DialogFrame
      title={space ? `Edit ${noun}` : `New ${noun}`}
      onSubmit={save}
      footer={<><Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button><Button type="submit" variant="default">{space ? "Save" : `Add ${noun}`}</Button></>}
    >
      <FormField label={f.name} error={errors.name}>
        {(p) => (
          <div className="flex gap-2">
            <Input {...p} data-autofocus maxLength={120} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            <ColorPicker of={`this ${noun}`} value={draft.color} onChange={(color) => set({ color: color ?? 0 })} />
          </div>
        )}
      </FormField>
      <FormField label={f.detail} hint={f.detailHint}>{(p) => <Input {...p} maxLength={300} value={draft.detail} onChange={(e) => set({ detail: e.target.value })} />}</FormField>
      {kind === "application" && <FormField label="Stage">{(p) => <OptionSelect {...p} value={draft.stage} onChange={(stage) => set({ stage: stage as Stage })} options={STAGES} />}</FormField>}
      {kind !== "course" && (
        <FormField label={f.due}>
          {(p) => (
            <div className="flex gap-2">
              <DatePicker {...p} value={draft.due} today={today} onChange={(due) => set({ due })} className="flex-1">{draft.due ? formatDay(draft.due, { month: "long", day: "numeric", year: "numeric" }) : "No date"}</DatePicker>
              {draft.due && <Button type="button" variant="ghost" onClick={() => set({ due: null })}>Clear</Button>}
            </div>
          )}
        </FormField>
      )}
      {kind === "course" && (
        <FieldSet className="gap-0">
          <FieldLegend variant="label">Weekly classes</FieldLegend>
          <div className="space-y-2.5">
            {draft.classes.map((c, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-lg bg-muted p-2 sm:grid-cols-[1.3fr_1fr_1fr_auto]">
                <OptionSelect aria-label="Day" value={String(c.day)} onChange={(d) => setClass(i, { day: Number(d) })} options={WEEKDAYS} className="max-sm:col-span-2 bg-card" />
                <TimeInput aria-label="Starts" value={c.start} onChange={(e) => setClass(i, { start: e.target.value })} className="bg-card max-sm:order-1" />
                <TimeInput aria-label="Ends" value={c.end} onChange={(e) => setClass(i, { end: e.target.value })} className="bg-card max-sm:order-1" />
                <IconButton label="Remove class" size="icon" onClick={() => set({ classes: draft.classes.filter((_, n) => n !== i) })}><X /></IconButton>
                <Input aria-label="Place" placeholder="Room or link" maxLength={200} value={c.place} onChange={(e) => setClass(i, { place: e.target.value })} className="order-2 col-span-full bg-card" />
              </div>
            ))}
            {errors.classes && <FieldError>{errors.classes}</FieldError>}
            <Button type="button" variant="outline" onClick={() => { const last = draft.classes.at(-1); set({ classes: [...draft.classes, { day: last ? (last.day + 2) % 7 : 1, start: last?.start ?? "10:00", end: last?.end ?? "11:00", place: last?.place ?? "" }] }); }}><Plus />Add class</Button>
          </div>
        </FieldSet>
      )}
      <FormField label="Link">{(p) => <Input {...p} inputMode="url" placeholder={kind === "course" ? "Syllabus or course page" : kind === "application" ? "Job posting" : "Anything useful"} maxLength={2000} value={draft.link} onChange={(e) => set({ link: e.target.value.trim() })} />}</FormField>
    </DialogFrame>
  );
}
