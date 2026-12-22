"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Choice, FormField, IconButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addDays, formatDay, relativeDay } from "@/lib/dates";
import { MEALS } from "@/lib/defaults";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { CheckIn, Day } from "@/lib/types";
import { closeDialog } from "@/lib/ui";
import { DialogFrame, Disclosure } from "./frame";

const blank = (date: Day): CheckIn => ({
  date, sleep: "", wake: "", energy: null, mood: null, meals: [], activity: null, notes: "", wentWell: "", wentBadly: "", improve: "",
});
// shadcn's time picker: its Input without the browser's own clock button.
const TIME = "appearance-none tabular-nums [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none";
const SCALE = ["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }));

export function CheckInDialog({ date: initial }: { date?: Day }) {
  const state = useAppState();
  const today = useToday();
  const [date, setDate] = useState(initial ?? today);
  const saved = state.checkIns.find((c) => c.date === date);
  const c = saved ?? blank(date);
  const set = (patch: Partial<CheckIn>) => dispatch({ type: "checkin/save", checkIn: { ...c, ...patch } });

  return (
    <DialogFrame
      title="Daily check-in"
      onSubmit={closeDialog}
      footer={
        <>
          <p className="text-[13px] text-muted-foreground">{saved ? "Saved" : "Saves as you go. Skip anything."}</p>
          <Button type="submit" variant="default" className="ml-auto">Done</Button>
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
        <FormField label="Fell asleep">{(p) => <Input {...p} type="time" className={TIME} value={c.sleep} onChange={(e) => set({ sleep: e.target.value })} />}</FormField>
        <FormField label="Woke up">{(p) => <Input {...p} type="time" className={TIME} value={c.wake} onChange={(e) => set({ wake: e.target.value })} />}</FormField>
      </div>
      <Choice label="Energy" note="1 is low, 5 is high" options={SCALE} value={String(c.energy ?? "")} onChange={(v) => set({ energy: Number(v) })} />
      <Choice label="Mood" note="1 is low, 5 is high" options={SCALE} value={String(c.mood ?? "")} onChange={(v) => set({ mood: Number(v) })} />
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Food and water</FieldLegend>
        <div className="grid grid-cols-2 gap-2">
          {MEALS.map((m) => (
            <FieldLabel key={m.id} className="[&>*]:data-[slot=field]:p-2.5">
              <Field orientation="horizontal">
                <Checkbox checked={c.meals.includes(m.id)} onCheckedChange={(on) => set({ meals: on ? [...c.meals, m.id] : c.meals.filter((x) => x !== m.id) })} />
                <FieldTitle className="font-normal">{m.label}</FieldTitle>
              </Field>
            </FieldLabel>
          ))}
        </div>
      </FieldSet>
      <Choice label="Moved your body" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Not today" }]} value={c.activity === null ? "" : c.activity ? "yes" : "no"} onChange={(v) => set({ activity: v === "yes" })} />
      <FormField label="Notes">{(p) => <Textarea {...p} value={c.notes} onChange={(e) => set({ notes: e.target.value })} />}</FormField>
      <Disclosure title="Look back on the day" summary="Optional" open={!!(c.wentWell || c.wentBadly || c.improve)}>
        <FormField label="What went well?">{(p) => <Textarea {...p} value={c.wentWell} onChange={(e) => set({ wentWell: e.target.value })} />}</FormField>
        <FormField label="What was hard?">{(p) => <Textarea {...p} value={c.wentBadly} onChange={(e) => set({ wentBadly: e.target.value })} />}</FormField>
        <FormField label="One thing to try tomorrow">{(p) => <Textarea {...p} value={c.improve} onChange={(e) => set({ improve: e.target.value })} />}</FormField>
      </Disclosure>
    </DialogFrame>
  );
}
