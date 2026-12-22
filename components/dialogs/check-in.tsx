"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button, cx, Field, IconButton, Input, Segmented, Textarea } from "@/components/ui";
import { addDays, formatDay, relativeDay } from "@/lib/dates";
import { MEALS } from "@/lib/defaults";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { CheckIn, Day } from "@/lib/types";
import { closeDialog } from "@/lib/ui";
import { DialogFrame, Disclosure } from "./frame";

const blank = (date: Day): CheckIn => ({
  date, sleep: "", wake: "", energy: null, mood: null, meals: [], activity: null, notes: "", wentWell: "", wentBadly: "", improve: "",
});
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
          <p className="text-[13px] text-ink-3">{saved ? "Saved" : "Saves as you go. Skip anything."}</p>
          <Button type="submit" variant="primary" className="ml-auto">Done</Button>
        </>
      }
    >
      <div className="flex items-center justify-between rounded-lg bg-sunken p-1">
        <IconButton label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft /></IconButton>
        <p className="font-medium" aria-live="polite">
          {date === today ? "Today" : relativeDay(date, today)}
          <span className="font-normal text-ink-3">, {formatDay(date, { month: "long", day: "numeric" })}</span>
        </p>
        <IconButton label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><ChevronRight /></IconButton>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Fell asleep">{(p) => <Input {...p} type="time" value={c.sleep} onChange={(e) => set({ sleep: e.target.value })} />}</Field>
        <Field label="Woke up">{(p) => <Input {...p} type="time" value={c.wake} onChange={(e) => set({ wake: e.target.value })} />}</Field>
      </div>
      {(["energy", "mood"] as const).map((key) => (
        <div key={key}>
          <div className="mb-1.5 flex justify-between text-[13px]">
            <span className="font-medium text-ink-2">{key === "energy" ? "Energy" : "Mood"}</span>
            <span className="text-ink-3">1 is low, 5 is high</span>
          </div>
          <Segmented label={key === "energy" ? "Energy" : "Mood"} options={SCALE} value={String(c[key] ?? "")} onChange={(v) => set({ [key]: Number(v) })} />
        </div>
      ))}
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-ink-2">Food and water</legend>
        <div className="grid grid-cols-2 gap-2">
          {MEALS.map((m) => {
            const on = c.meals.includes(m.id);
            return (
              <label key={m.id} className={cx("flex h-10 items-center gap-2.5 rounded-lg border px-3 transition duration-200 has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:h-11", on ? "border-accent/40 bg-accent-soft" : "border-line hover:border-line-strong")}>
                <input type="checkbox" checked={on} className="size-4 accent-(--accent)" onChange={() => set({ meals: on ? c.meals.filter((x) => x !== m.id) : [...c.meals, m.id] })} />
                {m.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Moved your body</p>
        <Segmented label="Moved your body" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Not today" }]} value={c.activity === null ? "" : c.activity ? "yes" : "no"} onChange={(v) => set({ activity: v === "yes" })} />
      </div>
      <Field label="Notes">{(p) => <Textarea {...p} value={c.notes} onChange={(e) => set({ notes: e.target.value })} />}</Field>
      <Disclosure title="Look back on the day" summary="Optional" open={!!(c.wentWell || c.wentBadly || c.improve)}>
        <Field label="What went well?">{(p) => <Textarea {...p} value={c.wentWell} onChange={(e) => set({ wentWell: e.target.value })} />}</Field>
        <Field label="What was hard?">{(p) => <Textarea {...p} value={c.wentBadly} onChange={(e) => set({ wentBadly: e.target.value })} />}</Field>
        <Field label="One thing to try tomorrow">{(p) => <Textarea {...p} value={c.improve} onChange={(e) => set({ improve: e.target.value })} />}</Field>
      </Disclosure>
    </DialogFrame>
  );
}
