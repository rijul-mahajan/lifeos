"use client";

import { AnimatePresence } from "motion/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { DialogFrame } from "@/components/dialogs/frame";
import { Choice, Collapse, FormField, OptionSelect, Panel, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AREAS, EXPENSE_GROUPS, money, RECORDS, toAmount } from "@/lib/areas";
import { formatDay, formatMinutes, relativeDay } from "@/lib/dates";
import { newRecord } from "@/lib/defaults";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { AreaId, LifeRecord, RecordKind, State } from "@/lib/types";
import { closeDialog, openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

const GROUPS = [{ value: "", label: "No type" }, ...EXPENSE_GROUPS.map((g) => ({ value: g, label: g }))];

function amountText(state: State, r: LifeRecord) {
  if (r.kind === "expense") return money(state, r.amount);
  if (r.kind === "income") return `+${money(state, r.amount)}`;
  if (r.kind === "weight") return `${r.amount} ${state.settings.weightUnit}`;
  return r.amount ? formatMinutes(Math.round(r.amount)) : "";
}

/** What's missing, or null when it can be saved. */
function problem(r: LifeRecord, amount: string) {
  const meta = RECORDS[r.kind];
  if (meta.amount && !toAmount(amount)) return `Enter ${meta.amount.toLowerCase()} as a number.`;
  return !meta.amount && !r.label.trim() ? "Say what it was." : null;
}

/** Write something down in a few seconds, and see the latest ones. */
export function LogPanel({ area }: { area: AreaId }) {
  const state = useAppState();
  const today = useToday();
  const kinds = AREAS[area].records;
  const [kind, setKind] = useState<RecordKind>(kinds[0]);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [group, setGroup] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!kinds.length) return null;
  const meta = RECORDS[kind];
  const recent = state.records.filter((r) => r.area === area && r.kind !== "done").sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  return (
    <Panel title={kinds.length > 1 ? "Write it down" : meta.noun}>
      <form
        noValidate
        className="space-y-3 px-5 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          const record = newRecord(today, { area, kind, amount: toAmount(amount) ?? 0, label, group: kind === "expense" ? group : "" });
          const missing = problem(record, amount);
          setError(missing);
          if (missing) return;
          dispatch({ type: "record/save", record });
          setAmount(""); setLabel("");
          e.currentTarget.querySelector("input")?.focus();
        }}
      >
        {kinds.length > 1 && <Choice label="What to add" options={kinds.map((k) => ({ value: k, label: RECORDS[k].noun }))} value={kind} onChange={(k) => { setKind(k); setError(null); }} />}
        <div className="flex gap-2">
          {meta.amount && <Input aria-label={kind === "weight" ? `Weight in ${state.settings.weightUnit}` : meta.amount} placeholder={kind === "weight" ? state.settings.weightUnit : meta.amount} inputMode="decimal" maxLength={12} value={amount} aria-invalid={!!error || undefined} onChange={(e) => { setAmount(e.target.value); setError(null); }} className={cn("tabular-nums", meta.label && "w-24 shrink-0")} />}
          {meta.label && <Input aria-label={meta.label} placeholder={meta.example} maxLength={120} value={label} onChange={(e) => { setLabel(e.target.value); setError(null); }} />}
          {kind !== "expense" && <Button type="submit" variant="outline">Add</Button>}
        </div>
        {kind === "expense" && <div className="flex gap-2"><OptionSelect aria-label="Type of spending" value={group} onChange={setGroup} options={GROUPS} /><Button type="submit" variant="outline">Add</Button></div>}
        {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
      </form>
      {recent.length > 0 && (
        <ul className="border-t py-2">
          <AnimatePresence initial={false}>
            {recent.map((r) => (
              <Collapse key={r.id}>
                <RowButton onClick={() => openDialog({ type: "record", record: r })} className="flex w-full items-baseline gap-3 rounded-none! px-5 py-1.5 hover:bg-accent! dark:hover:bg-accent!">
                  <span className="min-w-0 flex-1 truncate">{r.label || r.group || RECORDS[r.kind].noun}<span className="ml-2 text-[13px] text-muted-foreground">{relativeDay(r.date, today)}</span></span>
                  <span className={cn("shrink-0 tabular-nums", r.kind === "income" && "text-brand")}>{amountText(state, r)}</span>
                </RowButton>
              </Collapse>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  );
}

export function RecordForm({ record }: { record: LifeRecord }) {
  const today = useToday();
  const [draft, setDraft] = useState(record);
  const [amount, setAmount] = useState(record.amount ? String(record.amount) : "");
  const [error, setError] = useState<string | null>(null);
  const meta = RECORDS[record.kind];
  const set = (patch: Partial<LifeRecord>) => { setDraft((d) => ({ ...d, ...patch })); setError(null); };
  const save = () => {
    const missing = problem(draft, amount);
    if (missing) return setError(missing);
    dispatch({ type: "record/save", record: { ...draft, amount: toAmount(amount) ?? 0 } });
    closeDialog();
  };
  const remove = () => {
    dispatch({ type: "record/delete", id: record.id });
    closeDialog();
    toast("Deleted", { description: record.label || meta.noun, action: { label: "Undo", onClick: () => dispatch({ type: "record/save", record }) } });
  };
  return (
    <DialogFrame
      title={`Edit ${meta.noun.toLowerCase()}`}
      onSubmit={save}
      footer={<><Button type="button" variant="ghost" onClick={remove} className="-ml-2 text-destructive hover:text-destructive"><Trash2 />Delete</Button><Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button><Button type="submit" variant="default">Save</Button></>}
    >
      {meta.amount && <FormField label={meta.amount} error={error ?? undefined}>{(p) => <Input {...p} data-autofocus inputMode="decimal" maxLength={12} value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} className="tabular-nums" />}</FormField>}
      {meta.label && <FormField label={meta.label} error={meta.amount ? undefined : error ?? undefined}>{(p) => <Input {...p} maxLength={120} value={draft.label} onChange={(e) => set({ label: e.target.value })} />}</FormField>}
      {record.kind === "expense" && <FormField label="Type of spending">{(p) => <OptionSelect {...p} value={draft.group} onChange={(group) => set({ group })} options={GROUPS} />}</FormField>}
      <FormField label="Date">{(p) => <DatePicker {...p} value={draft.date} max={today} today={today} onChange={(date) => set({ date })}>{formatDay(draft.date, { weekday: "short", month: "long", day: "numeric" })}</DatePicker>}</FormField>
    </DialogFrame>
  );
}
