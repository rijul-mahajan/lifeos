"use client";

import { AnimatePresence } from "motion/react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { DialogFrame } from "@/components/dialogs/frame";
import { Choice, Collapse, FormField, NumberInput, OptionSelect, Panel, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AREA_IDS, AREAS, upkeepIn } from "@/lib/areas";
import { formatDay } from "@/lib/dates";
import { newUpkeep } from "@/lib/defaults";
import { costOf, money, toAmount } from "@/lib/money";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { AreaId, Unit, Upkeep } from "@/lib/types";
import { closeDialog, openDialog } from "@/lib/ui";
import { doneLabel, everyLabel, nextDue, UNITS, upkeepNote } from "@/lib/upkeep";
import { cn } from "@/lib/utils";
import { finish } from "./needs-you";

export function UpkeepRow({ upkeep: u }: { upkeep: Upkeep }) {
  const state = useAppState();
  const today = useToday();
  const due = u.due <= today;
  return (
    <Collapse>
      <div className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-accent">
        <RowButton onClick={() => openDialog({ type: "upkeep", upkeep: u })} className="min-w-0 flex-1">
          <span className="block truncate font-medium">{u.title}</span>
          <span className={cn("block truncate text-[13px]", due ? "text-brand" : "text-muted-foreground")}>{due && !u.fixed && u.unit !== "once" && "Due. "}{upkeepNote(u, today)}{u.amount > 0 && `, ${money(state, costOf(state, u))}`}</span>
        </RowButton>
        <Button type="button" variant={due ? "outline" : "ghost"} size="sm" aria-label={`${doneLabel(u)}: ${u.title}`} onClick={() => finish(state, u, today)} className={cn(!due && "text-muted-foreground")}><Check />{doneLabel(u)}</Button>
      </div>
    </Collapse>
  );
}

/** What comes round again in one area, soonest first, with ideas for what's missing. */
export function UpkeepPanel({ area }: { area: AreaId }) {
  const state = useAppState();
  const today = useToday();
  const { title, empty, ideas } = AREAS[area].upkeep;
  const items = upkeepIn(state, area).filter((u) => !(area === "relationships" && u.spaceId)); // People have their own list.
  const open = ideas.filter((i) => !items.some((u) => u.title === i.title));
  return (
    <Panel title={title} action={<Button type="button" variant="ghost" size="sm" className="-mr-3 text-soft" onClick={() => openDialog({ type: "upkeep", defaults: { area } })}><Plus />Add</Button>}>
      {items.length > 0 ? <ul className="pb-2"><AnimatePresence initial={false}>{items.map((u) => <UpkeepRow key={u.id} upkeep={u} />)}</AnimatePresence></ul> : <p className="px-5 pb-3 text-[13px] text-muted-foreground">{empty}</p>}
      {items.length < 3 && open.length > 0 && (
        <div role="group" aria-label="Ideas" className="flex flex-wrap gap-2 px-5 pt-1 pb-5">
          {open.map((i) => <Button key={i.title} type="button" variant="outline" size="sm" className="font-normal text-soft" onClick={() => openDialog({ type: "upkeep", defaults: { area, lead: i.fixed || i.unit === "once" ? LEAD[i.unit] : 0, ...i } })}><Plus />{i.title}</Button>)}
        </div>
      )}
    </Panel>
  );
}

/** Usual warning for something with a date. Documents take longest to sort out. */
const LEAD: Record<Unit, number> = { day: 0, week: 0, month: 3, year: 30, once: 30 };
const LEADS = [[0, "On the day"], [1, "1 day before"], [3, "3 days before"], [7, "A week before"], [14, "2 weeks before"], [30, "A month before"], [90, "3 months before"]] as const;
const FROM = [{ value: "done", label: "When I last did it" }, { value: "fixed", label: "Fixed dates" }] as const;

export function UpkeepForm({ upkeep, defaults }: { upkeep?: Upkeep; defaults?: Partial<Upkeep> }) {
  const today = useToday();
  const [draft, setDraft] = useState(() => upkeep ?? newUpkeep(today, defaults));
  const [cost, setCost] = useState(upkeep?.amount ? String(upkeep.amount) : "");
  const [errors, setErrors] = useState<{ title?: string; cost?: string }>({});
  const set = (patch: Partial<Upkeep>) => { setDraft((d) => ({ ...d, ...patch })); setErrors({}); };
  const dated = draft.fixed || draft.unit === "once";
  const date = (day: string) => formatDay(day, { month: "long", day: "numeric", year: "numeric" });

  const save = () => {
    const amount = cost.trim() ? toAmount(cost) : 0;
    const next = { title: draft.title.trim() ? undefined : "Say what it is.", cost: amount === null ? "Enter an amount, like 450 or 12.50." : undefined };
    if (next.title || next.cost) return setErrors(next);
    const fresh = { ...draft, amount: amount!, ...(draft.unit === "once" && { every: 1, fixed: false }) };
    dispatch({
      type: "upkeep/save",
      upkeep: dated
        // A new date starts its own series. An untouched one keeps counting from the original.
        ? { ...fresh, start: upkeep?.fixed && fresh.due === upkeep.due && fresh.every === upkeep.every && fresh.unit === upkeep.unit ? upkeep.start : fresh.due }
        : { ...fresh, lead: 0, due: draft.last ? nextDue(fresh, draft.last)! : upkeep?.due ?? today },
    });
    closeDialog();
  };
  const remove = () => {
    dispatch({ type: "upkeep/delete", id: draft.id });
    closeDialog();
    toast("Deleted", { description: draft.title, action: { label: "Undo", onClick: () => dispatch({ type: "upkeep/save", upkeep: upkeep! }) } });
  };

  return (
    <DialogFrame
      title={upkeep ? "Edit" : "Something that comes round again"}
      onSubmit={save}
      footer={
        <>
          {upkeep && <Button type="button" variant="ghost" onClick={remove} className="-ml-2 text-destructive hover:text-destructive"><Trash2 />Delete</Button>}
          <Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="default">{upkeep ? "Save" : "Add"}</Button>
        </>
      }
    >
      <FormField label="What is it?" error={errors.title}>{(p) => <Input {...p} data-autofocus maxLength={120} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}</FormField>
      <div className="space-y-2">
        <FieldTitle>How often</FieldTitle>
        <div className="flex gap-2">
          {draft.unit !== "once" && <NumberInput aria-label="Every how many" min={1} max={365} value={draft.every} onChange={(every) => set({ every })} className="w-20" />}
          <OptionSelect
            aria-label="How often"
            value={draft.unit}
            onChange={(unit) => set({ unit: unit as Unit, ...((draft.fixed || unit === "once") && { lead: LEAD[unit as Unit] }) })}
            options={[...UNITS.map((u) => ({ value: u.value, label: draft.every === 1 ? u.one : u.many })), { value: "once", label: "Just once" }]}
          />
        </div>
        <p className="text-[13px] text-muted-foreground">{draft.unit === "once" ? "For an expiry date or appointment." : `${everyLabel(draft)}.`}</p>
      </div>
      {draft.unit !== "once" && <Choice label="Counted from" options={FROM} value={draft.fixed ? "fixed" : "done"} onChange={(v) => set({ fixed: v === "fixed", lead: v === "fixed" ? LEAD[draft.unit] : 0 })} />}
      {dated ? (
        <div className="grid grid-cols-2 gap-4">
          <FormField label={draft.unit === "once" ? "Date" : "Next date"}>{(p) => <DatePicker {...p} years value={draft.due} today={today} onChange={(due) => set({ due })}>{date(draft.due)}</DatePicker>}</FormField>
          <FormField label="Tell me">{(p) => <OptionSelect {...p} value={String(draft.lead)} onChange={(lead) => set({ lead: Number(lead) })} options={LEADS.map(([value, label]) => ({ value: String(value), label }))} />}</FormField>
        </div>
      ) : (
        <FormField label="Last done" hint={draft.last || upkeep ? undefined : "Without a date it counts as due now."}>
          {(p) => (
            <div className="flex gap-2">
              <DatePicker {...p} value={draft.last} max={today} today={today} onChange={(last) => set({ last })} className="flex-1">{draft.last ? date(draft.last) : "Not sure"}</DatePicker>
              {draft.last !== today && <Button type="button" variant="ghost" onClick={() => set({ last: today })}>Today</Button>}
            </div>
          )}
        </FormField>
      )}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Cost" error={errors.cost} hint="Added to spending when it's done.">{(p) => <Input {...p} inputMode="decimal" maxLength={12} placeholder="Optional" value={cost} onChange={(e) => { setCost(e.target.value); setErrors({}); }} className="tabular-nums" />}</FormField>
        <FormField label="Area">{(p) => <OptionSelect {...p} value={draft.area} onChange={(area) => set({ area: area as AreaId })} options={AREA_IDS.map((id) => ({ value: id, label: AREAS[id].title }))} />}</FormField>
      </div>
    </DialogFrame>
  );
}
