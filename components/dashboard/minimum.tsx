"use client";

import { Plus, X } from "lucide-react";
import { DialogFrame } from "@/components/dialogs/frame";
import { Check, IconButton, OptionSelect } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newId } from "@/lib/defaults";
import { minimumDone, minimumItems } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import type { Day, MinimumItem } from "@/lib/types";
import { closeDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

export function MinimumList({ today, large }: { today: Day; large?: boolean }) {
  const state = useAppState();
  return (
    <ul className={large ? "divide-y divide-border" : "pb-3"}>
      {minimumItems(state).map((m) => {
        const done = minimumDone(state, m, today);
        return (
          <li key={m.id} className={cn("flex items-center gap-3.5 px-5 transition-colors hover:bg-accent", large ? "py-4 text-base" : "py-2")}>
            <Check checked={done} label={m.label} onChange={() => dispatch({ type: "minimum/toggle", id: m.id, date: today })} />
            <span className={cn("transition-colors duration-300", done && "text-muted-foreground")}>{m.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function MinimumEditor() {
  const { minimum, habits } = useAppState();
  const set = (items: MinimumItem[]) => dispatch({ type: "minimum/set", items });
  const patch = (id: string, change: Partial<MinimumItem>) => set(minimum.map((m) => (m.id === id ? { ...m, ...change } : m)));
  return (
    <div className="space-y-2">
      {minimum.map((m) => (
        <div key={m.id} className="flex items-center gap-2">
          <Input aria-label="Name" value={m.label} maxLength={100} placeholder="Something small" onChange={(e) => patch(m.id, { label: e.target.value })} />
          <OptionSelect aria-label={`Habit linked to ${m.label || "this item"}`} value={m.habitId ?? ""} onChange={(v) => patch(m.id, { habitId: v || null })} className="w-44 shrink-0 max-sm:w-32" options={[{ value: "", label: "No habit" }, ...habits.map((h) => ({ value: h.id, label: h.name }))]} />
          <IconButton label={`Remove ${m.label || "item"}`} tip="Remove item" onClick={() => set(minimum.filter((x) => x.id !== m.id))}><X /></IconButton>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => set([...minimum, { id: newId(), label: "", habitId: null }])}><Plus />Add</Button>
      <p className="pt-1 text-[13px] text-muted-foreground">When an item is linked to a habit, checking one checks the other.</p>
    </div>
  );
}

export function MinimumDialog() {
  const { minimum } = useAppState();
  return (
    <DialogFrame
      title="Daily minimum"
      onSubmit={() => {
        dispatch({ type: "minimum/set", items: minimum.filter((m) => m.label.trim()) });
        closeDialog();
      }}
      footer={<Button type="submit" variant="default" className="ml-auto">Done</Button>}
    >
      <p className="text-soft">The few things that keep a hard day afloat. Keep it short enough to finish when you have nothing left.</p>
      <MinimumEditor />
    </DialogFrame>
  );
}
