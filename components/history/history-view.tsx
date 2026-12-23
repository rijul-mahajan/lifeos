"use client";

import { Check, Gift, NotebookPen, Repeat2, Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState, PageHeader, Panel, plural, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addDays, formatClock, formatDay, formatTime, range, relativeDay } from "@/lib/dates";
import { MEALS } from "@/lib/defaults";
import { useAppState, useToday } from "@/lib/store";
import type { CheckIn, Day, LedgerEntry } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

const FILTERS = [{ value: "all", label: "All" }, { value: "task", label: "Tasks" }, { value: "habit", label: "Habits" }, { value: "check-in", label: "Check-ins" }, { value: "rewards", label: "Rewards" }] as const;
type Filter = (typeof FILTERS)[number]["value"];
const ICONS = { task: Check, habit: Repeat2, milestone: Sparkles, redemption: Gift };
const WINDOW = 28;
const PAGE = 7;

export function HistoryView() {
  const { ledger, checkIns, settings } = useAppState();
  const today = useToday();
  const show = useSearchParams().get("show");
  const [filter, setFilter] = useState<Filter>(FILTERS.find((f) => f.value === show)?.value ?? "all");
  const [picked, setPicked] = useState<Day | null>(null);
  const [hovered, setHovered] = useState<Day | null>(null);
  const [pages, setPages] = useState(1);

  const matches = (e: LedgerEntry) => filter === "all" || e.type === filter || (filter === "rewards" && (e.type === "milestone" || e.type === "redemption"));
  const byDay = new Map<Day, LedgerEntry[]>();
  for (const e of ledger) if (matches(e)) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const showCheckIns = filter === "all" || filter === "check-in";
  const checkInOn = (d: Day) => (showCheckIns ? checkIns.find((c) => c.date === d) : undefined);

  const allDays = [...new Set([...byDay.keys(), ...(showCheckIns ? checkIns.map((c) => c.date) : [])])].sort().reverse();
  const days = picked ? allDays.filter((d) => d === picked) : allDays.slice(0, pages * PAGE);

  const start = addDays(today, 1 - WINDOW);
  const bars = range(start, WINDOW).map((date) => {
    const done = ledger.filter((e) => e.date === date && (e.type === "task" || e.type === "habit"));
    return { date, count: done.length, xp: done.reduce((n, e) => n + e.xp, 0) };
  });
  const top = Math.max(1, ...bars.map((b) => b.count));
  const focus = bars.find((b) => b.date === (hovered ?? picked));
  const total = bars.reduce((n, b) => n + b.count, 0);

  return (
    <>
      <PageHeader title="History" note="Proof that things got done." />
      <Panel className="mb-5 p-5 sm:p-7">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">
            {(focus?.count ?? total).toLocaleString("en-US")}<span className="text-sm font-normal tracking-normal text-soft"> finished {focus ? (focus.date === today ? "today" : `on ${formatDay(focus.date, { weekday: "short", month: "short", day: "numeric" })}`) : `in the last ${WINDOW} days`}</span>
          </p>
          {focus && <p className="text-soft tabular-nums">{focus.xp} XP</p>}
        </div>
        <div className="flex h-28" onPointerLeave={() => setHovered(null)}>
          {bars.map((b) => (
            <button
              key={b.date}
              type="button"
              aria-label={`${formatDay(b.date, { month: "long", day: "numeric" })}: ${b.count} finished`}
              aria-pressed={picked === b.date}
              onPointerEnter={() => setHovered(b.date)}
              onFocus={() => setHovered(b.date)}
              onBlur={() => setHovered(null)}
              onClick={() => setPicked(picked === b.date ? null : b.date)}
              className="group/bar flex h-full flex-1 items-end justify-center rounded"
            >
              <span
                style={{ height: b.count ? `${(b.count / top) * 100}%` : 3 }}
                className={cn("w-1/2 max-w-3 rounded-t-[4px] transition-all duration-300 group-hover/bar:opacity-100", b.count ? "bg-brand" : "rounded-full bg-tick", picked && picked !== b.date ? "opacity-30" : "opacity-85")}
              />
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>{formatDay(start, { month: "short", day: "numeric" })}</span><span>Today</span></div>
      </Panel>

      <Tabs value={filter} onValueChange={(f) => { setFilter(f as Filter); setPages(1); }} className="block">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <TabsList aria-label="Show" className="max-sm:w-full">{FILTERS.map((f) => <TabsTrigger key={f.value} value={f.value} className="px-3 max-sm:px-1">{f.label}</TabsTrigger>)}</TabsList>
        {picked && <Button type="button" variant="ghost" onClick={() => setPicked(null)}>Show every day</Button>}
      </div>

      <TabsContent value={filter}>
      {days.length === 0 ? (
        <Panel><EmptyState title={picked ? "Nothing recorded that day, and that's fine." : "What you finish will collect here."} /></Panel>
      ) : (
        <div className="space-y-4">
          {days.map((d) => {
            const checkIn = checkInOn(d);
            const entries = [...(byDay.get(d) ?? [])].sort((a, b) => b.at.localeCompare(a.at));
            const xp = entries.reduce((n, e) => n + e.xp, 0);
            return (
              <Panel key={d} title={<>{d >= addDays(today, -1) ? relativeDay(d, today) : formatDay(d, { weekday: "long" })} <span className="font-normal text-muted-foreground">{formatDay(d, { month: "short", day: "numeric" })}</span></>} action={xp > 0 && <span className="text-[13px] text-muted-foreground tabular-nums">{xp} XP</span>}>
                <ul className="pb-3">
                  {checkIn && <CheckInRow checkIn={checkIn} />}
                  {entries.map((e) => {
                    const Icon = ICONS[e.type];
                    return (
                      <li key={e.key} className="flex items-center gap-3.5 px-5 py-2">
                        <Icon aria-hidden className={cn("size-4 shrink-0", e.type === "milestone" || e.type === "redemption" ? "text-coin" : "text-brand")} />
                        <span className="min-w-0 flex-1 truncate">{e.type === "milestone" && <span className="text-muted-foreground">Milestone: </span>}{e.type === "redemption" && <span className="text-muted-foreground">Redeemed: </span>}{e.title}</span>
                        <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{e.type === "redemption" ? plural(-e.coins, "coin") + " spent" : `+${e.xp} XP`}</span>
                        <time dateTime={e.at} className="w-16 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums max-sm:hidden">{formatTime(e.at, settings.timeZone)}</time>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            );
          })}
          {!picked && allDays.length > days.length && <div className="text-center"><Button type="button" variant="outline" onClick={() => setPages(pages + 1)}>Show earlier days</Button></div>}
        </div>
      )}
      </TabsContent>
      </Tabs>
    </>
  );
}

function CheckInRow({ checkIn: c }: { checkIn: CheckIn }) {
  const meals = c.meals.filter((m) => m !== "water").length;
  const facts = [
    c.sleep && c.wake ? `Slept ${formatClock(c.sleep)} to ${formatClock(c.wake)}` : c.sleep ? `Asleep ${formatClock(c.sleep)}` : c.wake && `Up ${formatClock(c.wake)}`,
    c.energy && `Energy ${c.energy}`,
    c.mood && `Mood ${c.mood}`,
    meals > 0 && plural(meals, "meal"),
    c.meals.includes("water") && MEALS.find((m) => m.id === "water")!.label,
    c.activity && "Moved",
  ].filter(Boolean);
  const words = [["", c.notes], ["Went well: ", c.wentWell], ["Was hard: ", c.wentBadly], ["Try next: ", c.improve]].filter(([, v]) => v);
  return (
    <li>
      <RowButton onClick={() => openDialog({ type: "check-in", date: c.date })} className="flex w-full items-start justify-start gap-3.5 rounded-none px-5 py-2 font-normal hover:bg-accent has-[>svg]:px-5 dark:hover:bg-accent">
        <NotebookPen aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap gap-x-4">{facts.length ? facts.map((f) => <span key={String(f)}>{f}</span>) : "Checked in"}</span>
          {words.map(([k, v]) => <span key={k} className="mt-0.5 line-clamp-4 whitespace-pre-line text-soft">{k && <span className="text-muted-foreground">{k}</span>}{v}</span>)}
        </span>
      </RowButton>
    </li>
  );
}
