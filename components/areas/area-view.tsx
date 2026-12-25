"use client";

import { ArrowRight, Check, GraduationCap, NotebookPen, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Disclosure } from "@/components/dialogs/frame";
import { Bar, Dot, EmptyState, FormField, OptionSelect, Panel, plural } from "@/components/shared";
import { SpaceDetail } from "@/components/spaces/space-detail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { openTasksOf } from "@/lib/agenda";
import { goalsIn, money, moneyMonth, toAmount } from "@/lib/areas";
import { spaceHref } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { AreaId } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { upkeepNote } from "@/lib/upkeep";
import { cn } from "@/lib/utils";
import { AreaPage } from "./area-page";
import { finish } from "./needs-you";

/** The areas without a page of their own from before: Career and Goals are in components/spaces. */
export function AreaView({ area }: { area: AreaId }) {
  const { spaces } = useAppState();
  const id = useSearchParams().get("id");
  const person = area === "relationships" && spaces.find((s) => s.id === id && s.kind === "person");
  if (person) return <SpaceDetail key={person.id} space={person} />;
  const checkIn = <Button type="button" variant="default" onClick={() => openDialog({ type: "check-in" })}><NotebookPen />Check in</Button>;
  const action = area === "relationships" ? <Button type="button" variant="default" onClick={() => openDialog({ type: "space", kind: "person" })}><Plus />New person</Button>
    : area === "health" || area === "mind" ? checkIn
      : area === "growth" ? <Button asChild variant="outline"><Link href="/dashboard/study"><GraduationCap />Study</Link></Button> : undefined;
  return (
    <AreaPage area={area} action={action}>
      {area === "money" && <Spending />}
      {area === "relationships" && <People />}
      {area === "growth" && <Courses />}
      <GoalList area={area} />
    </AreaPage>
  );
}

function GoalList({ area }: { area: AreaId }) {
  const state = useAppState();
  const goals = goalsIn(state, area);
  if (!goals.length) return null;
  return (
    <Panel title="Goals">
      <ul className="pb-2">
        {goals.map((g) => (
          <li key={g.id}><Link href={spaceHref(g)} className="block px-5 py-2 transition-colors hover:bg-accent">
            <span className="flex items-center gap-2.5 font-medium"><Dot color={g.color} /><span className="truncate">{g.name}</span></span>
            <span className="flex items-center gap-1.5 pl-4 text-[13px] text-muted-foreground"><ArrowRight aria-hidden className="size-3.5 shrink-0 text-brand" /><span className="truncate">{openTasksOf(state, g.id)[0]?.title ?? "Choose the next step"}</span></span>
          </Link></li>
        ))}
      </ul>
    </Panel>
  );
}

function Courses() {
  const state = useAppState();
  const courses = state.spaces.filter((s) => s.kind === "course" && !s.archived);
  if (!courses.length) return null;
  return (
    <Panel title="Courses">
      <ul className="pb-2">
        {courses.map((c) => <li key={c.id}><Link href={spaceHref(c)} className="flex items-center gap-2.5 px-5 py-2 transition-colors hover:bg-accent"><Dot color={c.color} /><span className="min-w-0 flex-1 truncate font-medium">{c.name}</span><span className="text-[13px] text-muted-foreground">{openTasksOf(state, c.id).length || "Nothing"} to do</span></Link></li>)}
      </ul>
    </Panel>
  );
}

function People() {
  const state = useAppState();
  const today = useToday();
  const touch = (id: string) => state.upkeep.find((u) => u.spaceId === id && !u.fixed);
  const people = state.spaces.filter((s) => s.kind === "person").sort((a, b) => (touch(a.id)?.due ?? "9999").localeCompare(touch(b.id)?.due ?? "9999") || a.name.localeCompare(b.name));
  return (
    <Panel title="People">
      {people.length === 0 && <EmptyState title="Add someone you don't want to lose touch with. LifeOS remembers when you last talked."><Button type="button" variant="outline" onClick={() => openDialog({ type: "space", kind: "person" })}><Plus />Add person</Button></EmptyState>}
      <ul className={cn(people.length > 0 && "pb-2")}>
        {people.map((s) => {
          const u = touch(s.id), due = !!u && u.due <= today;
          return (
            <li key={s.id} className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-accent">
              <Link href={spaceHref(s)} className="min-w-0 flex-1 rounded-sm">
                <span className="flex items-center gap-2.5 font-medium"><Dot color={s.color} /><span className="truncate">{s.name}</span></span>
                <span className={cn("block truncate pl-4 text-[13px]", due ? "text-brand" : "text-muted-foreground")}>{u ? upkeepNote(u, today) : s.detail || "No rhythm set"}</span>
              </Link>
              {u && <Button type="button" variant={due ? "outline" : "ghost"} size="sm" aria-label={`Talked to ${s.name}`} className={cn(!due && "text-muted-foreground")} onClick={() => finish(state, u, today)}><Check />Talked</Button>}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

const names = new Intl.DisplayNames(undefined, { type: "currency" });
const CURRENCIES = [{ value: "", label: "Just numbers" }, ...Intl.supportedValuesOf("currency").map((c) => ({ value: c, label: `${c}, ${names.of(c)}` }))];

function Spending() {
  const state = useAppState();
  const today = useToday();
  const { budget, currency } = state.settings;
  const m = moneyMonth(state, today);
  const [draft, setDraft] = useState(budget ? String(budget) : "");
  const used = m.spent + m.bills;
  return (
    <Panel title="This month">
      <div className="px-5 pb-5">
        {budget > 0 ? (
          <>
            <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{money(state, Math.abs(m.left))}<span className="text-sm font-normal tracking-normal text-muted-foreground"> {m.left < 0 ? "over" : "left of"} {m.left < 0 ? "your budget of " : ""}{money(state, budget)}</span></p>
            <Bar value={used / budget} label="Budget used" tone={m.left < 0 ? "coin" : "brand"} className="mt-3 h-1.5" />
            <p className="mt-2.5 text-[13px] text-muted-foreground">{m.left < 0 ? "Counting bills still to come." : `About ${money(state, Math.floor(m.perDay))} a day for ${plural(m.daysLeft, "day")}, with bills already set aside.`}</p>
          </>
        ) : <p className="text-[13px] text-muted-foreground">Set a monthly budget below and LifeOS works out what's safe to spend each day, after bills.</p>}
        {m.groups.length > 0 && (
          <ul className="mt-5 space-y-3">
            {m.groups.map((g) => <li key={g.name}><p className="mb-1.5 flex justify-between gap-3 text-[13px]"><span>{g.name}</span><span className="text-muted-foreground tabular-nums">{money(state, g.amount)}</span></p><Bar value={g.amount / m.spent} label={`${g.name}, share of spending`} /></li>)}
          </ul>
        )}
        <div className="mt-5">
          <Disclosure title="Budget and currency" open={!budget}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Monthly budget">{(p) => <Input {...p} inputMode="decimal" maxLength={12} placeholder="None" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => { const next = toAmount(draft) ?? 0; setDraft(next ? String(next) : ""); if (next !== budget) dispatch({ type: "settings/set", settings: { budget: next } }); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="tabular-nums" />}</FormField>
              <FormField label="Currency">{(p) => <OptionSelect {...p} value={currency} onChange={(c) => dispatch({ type: "settings/set", settings: { currency: c } })} options={CURRENCIES} />}</FormField>
            </div>
          </Disclosure>
        </div>
      </div>
    </Panel>
  );
}
