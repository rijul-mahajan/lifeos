"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Choice, FormField, IconButton, TimeInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { addDays, formatDay, relativeDay } from "@/lib/dates";
import { MEALS, newCheckIn } from "@/lib/defaults";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { CheckIn, Day } from "@/lib/types";
import { closeDialog } from "@/lib/ui";
import { DialogFrame } from "./frame";

const SCALE = ["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }));

export function CheckInDialog({ date: initial }: { date?: Day }) {
  const state = useAppState();
  const today = useToday();
  const [date, setDate] = useState(initial ?? today);
  const saved = state.checkIns.find((c) => c.date === date);
  const c = saved ?? newCheckIn(date);
  const set = (patch: Partial<CheckIn>) => dispatch({ type: "checkin/save", checkIn: { ...c, ...patch } });

  return (
    <DialogFrame
      title="Daily check-in"
      onSubmit={closeDialog}
      footer={
        <>
          <p className="text-[13px] text-muted-foreground">{saved ? "Saved" : "Saves as you go. Skip anything."}</p>
          <Button asChild variant="ghost" className="ml-auto"><Link href={`/dashboard/journal?day=${date}`} onClick={closeDialog}>Open journal</Link></Button>
          <Button type="submit" variant="default">Done</Button>
        </>
      }
    >
      <div className="flex items-center justify-between rounded-lg bg-muted p-1">
        <IconButton label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft /></IconButton>
        <DatePicker variant="ghost" value={date} today={today} max={today} onChange={setDate} className="font-medium">
          {date === today ? "Today" : relativeDay(date, today)}, {formatDay(date, { month: "long", day: "numeric" })}
        </DatePicker>
        <IconButton label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><ChevronRight /></IconButton>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Fell asleep">{(p) => <TimeInput {...p} value={c.sleep} onChange={(e) => set({ sleep: e.target.value })} />}</FormField>
        <FormField label="Woke up">{(p) => <TimeInput {...p} value={c.wake} onChange={(e) => set({ wake: e.target.value })} />}</FormField>
      </div>
      <Choice label="Energy" note="5 is best" options={SCALE} value={String(c.energy ?? "")} onChange={(v) => set({ energy: Number(v) })} />
      <Choice label="Mood" note="5 is best" options={SCALE} value={String(c.mood ?? "")} onChange={(v) => set({ mood: Number(v) })} />
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Food and water</FieldLegend>
        <div className="grid grid-cols-2 gap-2">
          {MEALS.map((m) => (
            <FieldLabel key={m.id} className="[&>*]:data-[slot=field]:p-2.5">
              <Field orientation="horizontal">
                <Checkbox aria-label={m.label} checked={c.meals.includes(m.id)} onCheckedChange={(on) => set({ meals: on ? [...c.meals, m.id] : c.meals.filter((x) => x !== m.id) })} />
                <FieldTitle className="font-normal">{m.label}</FieldTitle>
              </Field>
            </FieldLabel>
          ))}
        </div>
      </FieldSet>
      <Choice label="Moved your body" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Not today" }]} value={c.activity === null ? "" : c.activity ? "yes" : "no"} onChange={(v) => set({ activity: v === "yes" })} />
      <FormField label="Journal" hint="The same page as in Journal, where there's more room.">{(p) => <Textarea {...p} value={c.notes} onChange={(e) => set({ notes: e.target.value })} />}</FormField>
    </DialogFrame>
  );
}
