"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Disclosure } from "@/components/dialogs/frame";
import { Bar, Dot, FormField, OptionSelect, Panel, plural } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXPENSE_GROUPS, goalsIn } from "@/lib/areas";
import { afford, money, moneyMonth, potNote, potOf, toAmount } from "@/lib/money";
import { spaceHref } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Settings } from "@/lib/types";
import { openDialog } from "@/lib/ui";

const names = new Intl.DisplayNames(undefined, { type: "currency" });
const CURRENCIES = [{ value: "", label: "Just numbers" }, ...Intl.supportedValuesOf("currency").map((c) => ({ value: c, label: `${c}, ${names.of(c)}` }))];
const set = (settings: Partial<Settings>) => dispatch({ type: "settings/set", settings });

/** An amount that saves when you leave it. Empty is 0. */
function AmountInput({ label, value, onSave }: { label: string; value: number; onSave: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <FormField label={label}>
      {(p) => (
        <Input
          {...p} inputMode="decimal" maxLength={12} placeholder="None" className="tabular-nums"
          value={draft ?? (value ? String(value) : "")} onChange={(e) => setDraft(e.target.value)}
          onBlur={() => { if (draft !== null) { const next = draft.trim() ? toAmount(draft) ?? value : 0; if (next !== value) onSave(next); } setDraft(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        />
      )}
    </FormField>
  );
}

export function Spending() {
  const state = useAppState();
  const today = useToday();
  const [price, setPrice] = useState("");
  const { budget, currency, limits } = state.settings;
  const m = moneyMonth(state, today), cost = toAmount(price), answer = cost && afford(state, today, cost);
  const setLimit = (name: string, n: number) => { const { [name]: _, ...rest } = limits; set({ limits: n ? { ...rest, [name]: n } : rest }); };
  return (
    <Panel title="This month">
      <div className="px-5 pb-5">
        {budget > 0 ? (
          <>
            <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{money(state, Math.abs(m.left))}<span className="text-sm font-normal tracking-normal text-muted-foreground"> {m.left < 0 ? "over your budget of" : "left of"} {money(state, budget)}</span></p>
            <Bar value={m.used / budget} label="Budget used" tone={m.left < 0 ? "coin" : "brand"} className="mt-3 h-1.5" />
            <p className="mt-2.5 text-[13px] text-muted-foreground">
              {m.left < 0 ? "Counting bills still to come." : `About ${money(state, Math.floor(m.perDay))} a day for ${plural(m.daysLeft, "day")}, with bills already set aside.`}
              {m.aside > 0 && ` ${money(state, m.aside)} went towards your savings and debts.`}
            </p>
          </>
        ) : <p className="text-[13px] text-muted-foreground">Set a monthly budget below and LifeOS works out what's safe to spend each day, after bills.</p>}
        {m.groups.length > 0 && (
          <ul className="mt-5 space-y-3">
            {m.groups.map((g) => (
              <li key={g.name}>
                <p className="mb-1.5 flex justify-between gap-3 text-[13px]"><span>{g.name}</span><span className="text-muted-foreground tabular-nums">{money(state, g.amount)}{g.limit > 0 && ` of ${money(state, g.limit)}`}{g.limit > 0 && g.amount > g.limit && <span className="text-coin">, over</span>}</span></p>
                <Bar value={g.amount / (g.limit || m.spent || 1)} label={g.limit ? `${g.name}, share of its limit` : `${g.name}, share of spending`} tone={g.limit && g.amount > g.limit ? "coin" : "brand"} />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 space-y-2.5">
          {budget > 0 && (
            <Disclosure title="Can I afford it?">
              <FormField label="What it costs">{(p) => <Input {...p} inputMode="decimal" maxLength={12} value={price} onChange={(e) => setPrice(e.target.value)} className="tabular-nums" />}</FormField>
              <p role="status" className="min-h-5 text-[13px] text-soft">{answer ? answer.text : "Type a price to see what it does to your month. Nothing is saved."}</p>
            </Disclosure>
          )}
          <Disclosure title="Budget and currency" open={!budget}>
            <div className="grid gap-4 sm:grid-cols-2">
              <AmountInput label="Monthly budget" value={budget} onSave={(n) => set({ budget: n })} />
              <FormField label="Currency">{(p) => <OptionSelect {...p} value={currency} onChange={(c) => set({ currency: c })} options={CURRENCIES} />}</FormField>
            </div>
          </Disclosure>
          <Disclosure title="Limits by type" summary={Object.keys(limits).length ? `${Object.keys(limits).length} set` : undefined}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{EXPENSE_GROUPS.map((g) => <AmountInput key={g} label={g} value={limits[g] ?? 0} onSave={(n) => setLimit(g, n)} />)}</div>
          </Disclosure>
        </div>
      </div>
    </Panel>
  );
}

/** Every money goal: what's being saved for and what's being paid off. */
export function Pots() {
  const state = useAppState();
  const today = useToday();
  const goals = goalsIn(state, "money");
  return (
    <Panel title="Savings and debts" action={<Button type="button" variant="ghost" size="sm" className="-mr-3 text-soft" onClick={() => openDialog({ type: "space", kind: "goal", defaults: { area: "money" } })}><Plus />Add</Button>}>
      {!goals.length && <p className="px-5 pb-5 text-[13px] text-muted-foreground">Add something you're saving for or paying off. LifeOS works out what it takes each month and keeps that money out of what's safe to spend.</p>}
      <ul className={goals.length ? "pb-2" : undefined}>
        {goals.map((g) => {
          const pot = potOf(state, g);
          return (
            <li key={g.id}>
              <Link href={spaceHref(g)} className="block px-5 py-2.5 transition-colors hover:bg-accent">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5 font-medium"><Dot color={g.color} /><span className="truncate">{g.name}</span></span>
                  {pot && <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{money(state, pot.done)} of {money(state, pot.target)}</span>}
                </span>
                {pot && <Bar value={pot.done / pot.target} label={`${g.name}, ${pot.debt ? "paid off" : "saved"}`} className="my-2" />}
                <span className="block text-[13px] text-muted-foreground">{pot ? potNote(state, pot, today) : "No amount yet"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
