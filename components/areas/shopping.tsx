"use client";

import { AnimatePresence } from "motion/react";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Collapse, IconButton, Panel, plural, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newRecord } from "@/lib/defaults";
import { money, toAmount } from "@/lib/money";
import { boughtOn, buyAgain, newItems, toBuy } from "@/lib/shopping";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { LifeRecord } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** What to buy, what usually runs out, and what the trip came to. */
export function Shopping() {
  const state = useAppState();
  const today = useToday();
  const [text, setText] = useState("");
  const open = toBuy(state), bought = boughtOn(state, today), again = buyAgain(state, today).slice(0, 6);
  const add = (what: string) => {
    const items = newItems(state, what, today);
    if (items.length) dispatch({ type: "shop/add", items });
    else if (what.trim()) toast("Already on the list");
  };
  const remove = (r: LifeRecord) => {
    dispatch({ type: "record/delete", id: r.id });
    toast("Removed from the list", { description: r.label, action: { label: "Undo", onClick: () => dispatch({ type: "record/save", record: r }) } });
  };
  const chips = (title: string, items: typeof again) => items.length > 0 && (
    <div className="px-5 pb-4">
      <p className="mb-2 text-[13px] text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">{items.map((x) => <Button key={x.label} type="button" variant="outline" size="sm" className="max-w-full font-normal text-soft" onClick={() => add(x.label)}><Plus /><span className="truncate">{x.label}</span></Button>)}</div>
    </div>
  );
  return (
    <Panel title="Shopping list" action={open.length > 0 && <span className="text-[13px] text-muted-foreground tabular-nums">{plural(open.length, "thing")} to buy</span>}>
      <form className="flex gap-2 px-5 pb-4" onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}>
        <Input
          aria-label="Add to the shopping list" placeholder="Milk, eggs, 2 kg rice" maxLength={500} value={text} enterKeyHint="done" onChange={(e) => setText(e.target.value)}
          // A list copied from a message has one thing on each line, which a text box would run together.
          onPaste={(e) => { const pasted = e.clipboardData.getData("text"); if (pasted.trim().includes("\n")) { e.preventDefault(); add(pasted); } }}
        />
        <Button type="submit" variant="outline">Add</Button>
      </form>
      {chips("Probably running low", again.filter((x) => x.low))}
      {chips("Buy again", again.filter((x) => !x.low))}
      {open.length + bought.length > 0 && (
        <ul className="border-t py-2">
          <AnimatePresence initial={false}>
            {[...open, ...bought].map((r) => {
              const done = r.kind === "bought";
              return (
                <Collapse key={r.id}>
                  <div className="flex items-center gap-2 pr-3 transition-colors hover:bg-accent">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 py-2.5 pl-5">
                      <Check checked={done} label={`Bought ${r.label}`} onChange={() => dispatch({ type: "shop/tick", id: r.id })} />
                      <span className={cn("min-w-0 wrap-anywhere", done && "text-muted-foreground line-through")}>{r.label}</span>
                    </label>
                    {!done && <IconButton label={`Remove ${r.label}`} onClick={() => remove(r)}><X /></IconButton>}
                  </div>
                </Collapse>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      {bought.length > 0 && !state.settings.pausedAreas.includes("money") && <Cost />}
    </Panel>
  );
}

const TRIP = "Groceries";
function Cost() {
  const state = useAppState();
  const today = useToday();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState(false);
  const paid = state.records.find((r) => r.kind === "expense" && r.date === today && r.label === TRIP);
  if (paid) return <p className="flex justify-between gap-3 border-t px-5 py-3 text-[13px] text-muted-foreground"><span>{money(state, paid.amount)} added to today&apos;s spending.</span><RowButton onClick={() => openDialog({ type: "record", record: paid })} className="text-foreground">Change</RowButton></p>;
  return (
    <form noValidate className="border-t px-5 py-4" onSubmit={(e) => {
      e.preventDefault();
      const value = toAmount(amount);
      setError(!value);
      if (value) dispatch({ type: "record/save", record: newRecord(today, { kind: "expense", area: "money", group: "Food", label: TRIP, amount: value }) });
    }}>
      <div className="flex items-center gap-2">
        <label htmlFor="trip-cost" className="min-w-0 flex-1 text-soft">What did it come to?</label>
        <Input id="trip-cost" inputMode="decimal" maxLength={12} placeholder="Amount" value={amount} aria-invalid={error || undefined} aria-describedby={error ? "trip-error" : undefined} onChange={(e) => { setAmount(e.target.value); setError(false); }} className="w-28 shrink-0 tabular-nums" />
        <Button type="submit" variant="outline">Add</Button>
      </div>
      {error && <p id="trip-error" role="alert" className="mt-2 text-[13px] text-destructive">Enter the amount as a number.</p>}
    </form>
  );
}
