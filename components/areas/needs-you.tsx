"use client";

import { AnimatePresence } from "motion/react";
import { CalendarDays, Check, Leaf, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { AREA_ICONS } from "@/components/layout/pages";
import { Collapse, IconButton, Panel, plural } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { type Advice, advise, MOST_ADVICE } from "@/lib/advisor";
import { addDays, relativeDay } from "@/lib/dates";
import { newTask } from "@/lib/defaults";
import { costOf, money } from "@/lib/money";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Day, State, Upkeep } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { inWords, isPay, isTalk, nextDue } from "@/lib/upkeep";

/** What the button on something that comes round again says. */
export const doneLabel = (u: Upkeep) => (isTalk(u) ? "Talked" : u.amount > 0 && !isPay(u) ? "Paid" : "Done");

/** Marks it done, says when it's next, and offers a way back. */
export function finish(state: State, u: Upkeep, today: Day, note?: string) {
  const next = nextDue(u, today), cost = costOf(state, u);
  dispatch({ type: "upkeep/done", id: u.id, note });
  toast.success(u.title, {
    description: [cost > 0 && (isPay(u) ? `${money(state, cost)} written down.` : `${money(state, cost)} added to spending.`), next ? `Next ${inWords(next, today)}.` : "That's finished."].filter(Boolean).join(" "),
    action: { label: "Undo", onClick: () => dispatch({ type: "upkeep/undo", upkeep: u }) },
  });
}

function Act({ advice }: { advice: Advice }) {
  const state = useAppState();
  const today = useToday();
  const { action } = advice;
  const button = { type: "button", variant: "outline", size: "sm" } as const;
  switch (action.type) {
    case "upkeep": {
      const u = state.upkeep.find((x) => x.id === action.id)!;
      return <Button {...button} aria-label={`${doneLabel(u)}: ${u.title}`} onClick={() => finish(state, u, today)}><Check />{doneLabel(u)}</Button>;
    }
    case "minimum": return <Button {...button} onClick={() => dispatch({ type: "day/gentle", on: true })}><Leaf />Just the minimum</Button>;
    case "move": {
      const { moves } = action;
      const set = (to: (m: (typeof moves)[number]) => Day | null) => dispatch({ type: "tasks/schedule", due: Object.fromEntries(moves.map((m) => [m.task.id, { due: to(m), status: m.task.status }])) });
      return (
        <Button {...button} onClick={() => {
          set((m) => m.to);
          toast.success(`${plural(moves.length, "task")} moved`, { description: moves.map((m) => `${m.task.title} to ${relativeDay(m.to, today).replace("Tomorrow", "tomorrow")}`).join(". "), action: { label: "Undo", onClick: () => set((m) => m.task.due) } });
        }}>Move {plural(moves.length, "task")}</Button>
      );
    }
    case "schedule": return <Button {...button} onClick={() => { dispatch({ type: "task/save", task: { ...action.task, due: today } }); toast.success("Added to today", { description: action.task.title }); }}>Do it today</Button>;
    case "new-task": return (
      <Button {...button} onClick={() => {
        if (!action.now) return openDialog({ type: "task", defaults: action.task });
        dispatch({ type: "task/save", task: newTask(state.settings, { ...action.task, due: today, difficulty: "easy" }) });
        toast.success("Added to today", { description: action.task.title });
      }}>{action.label}</Button>
    );
    case "reminder": return <Button {...button} onClick={() => openDialog({ type: "reminder", defaults: action.reminder })}>{action.label}</Button>;
    case "open": return <Button asChild variant="outline" size="sm"><Link href={action.href}>{action.label}</Link></Button>;
  }
}

/** `here` leaves out links to the page they're on. */
export function AdviceList({ items, here }: { items: Advice[]; here?: string }) {
  const today = useToday();
  return (
    <ul className="pb-2">
      <AnimatePresence initial={false}>
        {items.map((a) => {
          const Icon = a.area ? AREA_ICONS[a.area] : a.action.type === "minimum" ? Leaf : CalendarDays;
          // Something with a date shouldn't stay out of sight for long.
          const days = a.score >= 70 ? 1 : 3;
          return (
            <Collapse key={a.id}>
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-2.5">
                <Icon aria-hidden strokeWidth={1.8} className="size-[18px] shrink-0 text-brand max-sm:self-start max-sm:mt-0.5" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-medium wrap-anywhere">{a.title}</p>
                  <p className="text-[13px] text-muted-foreground">{a.reason}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 max-sm:w-full max-sm:pl-8">
                  {!(a.action.type === "open" && a.action.href === here) && <Act advice={a} />}
                  <IconButton label={`Not now: ${a.title}`} tip={days === 1 ? "Not now. Back tomorrow" : "Not now. Back in 3 days"} onClick={() => dispatch({ type: "advice/hush", id: a.id, until: addDays(today, days) })}><X /></IconButton>
                </div>
              </div>
            </Collapse>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

const SETUP = "setup";

/** The top of the dashboard: the few things that need the person, across every area. */
export function NeedsYou() {
  const state = useAppState();
  const today = useToday();
  const all = advise(state, today);
  if (all.length) {
    return (
      <Panel title="Needs you" className="mb-5" action={<Button asChild variant="ghost" size="sm" className="-mr-3 text-soft"><Link href="/dashboard/areas">All areas</Link></Button>}>
        <AdviceList items={all.slice(0, MOST_ADVICE)} />
      </Panel>
    );
  }
  if (state.upkeep.length || state.settings.hushed[SETUP] > today) return null;
  return (
    <aside className="mb-5 flex animate-rise flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border px-5 py-3.5">
      <p className="min-w-60 flex-1 text-soft"><span className="font-medium text-foreground">Let LifeOS do the remembering.</span> Add a bill, a chore or someone to keep in touch with, and it shows up here when it needs you.</p>
      <div className="flex gap-1">
        <Button type="button" variant="ghost" onClick={() => dispatch({ type: "advice/hush", id: SETUP, until: addDays(today, 30) })}>Not now</Button>
        <Button asChild variant="default"><Link href="/dashboard/areas">See your areas</Link></Button>
      </div>
    </aside>
  );
}
