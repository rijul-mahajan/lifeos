import { DatePicker } from "@/components/date-picker";
import { Choice, FormField } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { formatDay } from "@/lib/dates";
import { newRecord, newUpkeep } from "@/lib/defaults";
import { potIds, potOf, toAmount } from "@/lib/money";
import { dispatch, useToday } from "@/lib/store";
import type { Day, Space, State } from "@/lib/types";

const USES = [{ value: "save", label: "Saving up" }, { value: "debt", label: "Paying off" }, { value: "none", label: "Something else" }] as const;
type Draft = { use: (typeof USES)[number]["value"]; target: string; start: string; every: string; from: Day };

/** The money side of a goal, as typed. */
export function potDraft(state: State, space: Space, today: Day): Draft {
  const pot = potOf(state, space), start = state.records.find((r) => r.id === potIds(space.id).start);
  const isNew = !state.spaces.some((s) => s.id === space.id);
  const text = (n?: number) => (n ? String(n) : "");
  return { use: pot ? (pot.debt ? "debt" : "save") : isNew ? "save" : "none", target: text(pot?.target), start: text(start?.amount), every: text(pot?.pay?.amount), from: pot?.pay?.due ?? today };
}

const blankOr = (text: string) => (text.trim() && !toAmount(text) ? "Enter an amount, like 450 or 12.50." : undefined);
export const potProblems = (d: Draft) =>
  d.use === "none" ? {} : { target: toAmount(d.target) ? undefined : "Enter an amount, like 450 or 12.50.", start: d.use === "save" ? blankOr(d.start) : undefined, every: blankOr(d.every) };

/** Keeps the amounts beside the goal. The ids are fixed, so saving on two devices never makes two of anything. */
export function savePot(state: State, space: Space, d: Draft, today: Day) {
  const ids = potIds(space.id), kept = (id: string) => state.records.find((r) => r.id === id);
  const amounts = { target: toAmount(d.target), start: d.use === "save" ? toAmount(d.start) : null };
  const write = (id: string, amount: number | null, over: object) => {
    const before = kept(id);
    if (d.use !== "none" && amount) dispatch({ type: "record/save", record: { ...(before ?? newRecord(today, { id, spaceId: space.id })), amount, ...over } });
    else if (before) dispatch({ type: "record/delete", id });
  };
  write(ids.target, amounts.target, { kind: "target", group: d.use });
  write(ids.start, amounts.start, { kind: "saved", group: "start", label: "Already saved" });
  const pay = state.upkeep.find((u) => u.id === ids.pay), every = toAmount(d.every);
  if (d.use !== "none" && every) {
    const next = pay ?? newUpkeep(today, { id: ids.pay, area: "money", spaceId: space.id, fixed: true, unit: "month" });
    dispatch({ type: "upkeep/save", upkeep: { ...next, title: d.use === "debt" ? `Pay towards ${space.name}` : `Put aside for ${space.name}`, amount: every, due: d.from, start: d.from === pay?.due ? pay.start : d.from } });
  } else if (pay) dispatch({ type: "upkeep/delete", id: pay.id });
}

export function PotFields({ draft: d, errors, onChange }: { draft: Draft; errors: { target?: string; start?: string; every?: string }; onChange: (patch: Partial<Draft>) => void }) {
  const today = useToday();
  const amount = (key: "target" | "start" | "every", placeholder?: string) => (p: object) =>
    <Input {...p} inputMode="decimal" maxLength={12} placeholder={placeholder} value={d[key]} onChange={(e) => onChange({ [key]: e.target.value })} className="tabular-nums" />;
  return (
    <>
      <Choice label="This is for" options={USES} value={d.use} onChange={(use) => onChange({ use })} />
      {d.use !== "none" && (
        <div className="grid grid-cols-2 items-start gap-4">
          <FormField label={d.use === "debt" ? "Still owed" : "Amount needed"} error={errors.target}>{amount("target")}</FormField>
          {d.use === "save" && <FormField label="Already saved" error={errors.start}>{amount("start", "Nothing yet")}</FormField>}
          <FormField label="Every month" hint="LifeOS reminds you and sets it aside from your budget." error={errors.every}>{amount("every", "Optional")}</FormField>
          {d.every.trim() && <FormField label="Next one">{(p) => <DatePicker {...p} value={d.from} today={today} onChange={(from) => onChange({ from })}>{formatDay(d.from, { month: "short", day: "numeric" })}</DatePicker>}</FormField>}
        </div>
      )}
    </>
  );
}
