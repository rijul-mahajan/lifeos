"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check as CheckIcon, Gift, Leaf, Pencil, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { CategoryTag, AnimatedNumber, Bar, Button, Check, cx, Empty, IconButton, Panel, plural } from "@/components/ui";
import { Coins, ThemeButton } from "@/components/layout/shell";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskRow } from "@/components/tasks/task-row";
import { formatDay, minutesOf } from "@/lib/dates";
import { daySummary, habitsDue, habitStats, hasLog, minimumDone, openToday, progression } from "@/lib/engine";
import { away, dispatch, useAppState, useNow, useToday } from "@/lib/store";
import type { Day } from "@/lib/types";
import { openDialog, toast } from "@/lib/ui";
import { DayLine } from "./day-line";
import { MinimumList } from "./minimum";

function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Still up";
  if (minutes < 12 * 60) return "Good morning";
  return minutes < 18 * 60 ? "Good afternoon" : "Good evening";
}

/** Moves everything unfinished off today, with a way back. */
function restart(tasks: ReturnType<typeof openToday>) {
  const before = Object.fromEntries(tasks.map((t) => [t.id, { due: t.due, status: t.status }]));
  dispatch({ type: "day/restart" });
  toast({
    title: "Today is clear",
    detail: `${plural(tasks.length, "task")} moved to Someday.`,
    action: { label: "Undo", run: () => dispatch({ type: "tasks/schedule", due: before }) },
  });
}

export function Dashboard() {
  const state = useAppState();
  const now = useNow();
  const today = useToday();
  const { name, timeZone } = state.settings;
  const gentle = state.gentleDay === today;
  const checkedIn = state.checkIns.some((c) => c.date === today);

  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em] sm:text-[32px]">{greeting(minutesOf(now, timeZone))}{name && `, ${name}`}</h1>
          <p className="mt-1 text-ink-2">{formatDay(today, { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-4">
          <Button onClick={() => openDialog({ type: "task", defaults: { due: today } })}><Plus />Task</Button>
          <Button onClick={() => openDialog({ type: "habit" })}><Plus />Habit</Button>
          <Button onClick={() => openDialog({ type: "check-in" })} className="max-sm:px-2">{checkedIn && <CheckIcon className="text-accent" />}Check-in</Button>
          <Link href="/dashboard/rewards" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-raised px-3 text-[13px] font-medium shadow-panel transition duration-200 hover:border-line-strong hover:bg-sunken active:scale-[0.97] max-sm:h-10 max-sm:px-2"><Gift className="size-4 max-sm:hidden" />Rewards</Link>
          <span className="flex items-center max-md:hidden"><ThemeButton /></span>
        </div>
      </header>

      <Notices today={today} />
      <Progress today={today} gentle={gentle} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={gentle ? "gentle" : "full"}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {gentle ? <GentleDay today={today} /> : <FullDay today={today} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Notices({ today }: { today: Day }) {
  const state = useAppState();
  const days = away.use();
  const open = openToday(state, today);
  const box = "mb-5 flex animate-rise flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-line px-5 py-3.5";
  return (
    <>
      {state.sample && (
        <aside className={box}>
          <p className="text-ink-2"><span className="font-medium text-ink">This is sample data.</span> Look around, then make it yours.</p>
          <div className="flex gap-1">
            <Button variant="ghost" onClick={() => dispatch({ type: "replace", state: { ...state, sample: false } })}>Keep it</Button>
            <Button variant="primary" onClick={() => openDialog({ type: "fresh" })}>Start fresh</Button>
          </div>
        </aside>
      )}
      {days >= 2 && (
        <aside className={box}>
          <p className="text-ink-2"><span className="font-medium text-ink">Good to see you.</span> Everything you built is still here, and there's nothing to catch up on.</p>
          <div className="flex gap-1">
            <Button variant="ghost" onClick={() => away.set(0)}>Carry on</Button>
            {open.length > 0 && <Button variant="primary" onClick={() => { restart(open); away.set(0); }}>Clear today</Button>}
          </div>
        </aside>
      )}
    </>
  );
}

function Progress({ today, gentle }: { today: Day; gentle: boolean }) {
  const state = useAppState();
  const s = daySummary(state, today);
  const { taskTarget, habitTarget } = state.settings;
  const minDone = state.minimum.filter((m) => minimumDone(state, m, today)).length;
  const percent = gentle ? Math.round((minDone / Math.max(1, state.minimum.length)) * 100) : s.percent;

  return (
    <Panel aria-label="Today's progress" className="mb-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <p className="text-[64px] leading-[0.9] font-semibold tracking-[-0.055em] sm:text-[80px]">
            <AnimatedNumber value={percent} /><span className="ml-1 text-[0.45em] font-medium tracking-normal text-ink-3">%</span>
          </p>
          <p className="mt-3 text-ink-2">{gentle ? "of your daily minimum" : "of today done"}</p>
        </div>
        <div className="flex items-end gap-8 max-sm:w-full max-sm:gap-5">
          {!gentle && (
            <>
              <Target label="Tasks" done={s.tasksDone} rest={`${s.tasksOpen} left`} target={taskTarget} />
              <Target label="Habits" done={s.habitsDone} rest={`${s.habitsTotal - s.habitsDone} left`} target={habitTarget} />
            </>
          )}
        </div>
      </div>
      <div className="mt-8"><DayLine today={today} /></div>
      <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
        <p className="text-[13px] text-ink-3">{gentle ? "Just the basics today. That's enough, and it counts." : "Low on energy? Narrow today to the basics."}</p>
        <Button aria-pressed={gentle} onClick={() => dispatch({ type: "day/gentle", on: !gentle })}><Leaf className={cx(gentle && "text-accent")} />{gentle ? "Show full day" : "Just the minimum"}</Button>
      </div>
    </Panel>
  );
}

function Target({ label, done, rest, target }: { label: string; done: number; rest: string; target: number }) {
  const reached = done >= target;
  return (
    <div className="w-36 max-sm:flex-1">
      <div className="flex items-baseline justify-between"><span className="font-medium">{label}</span><span className="text-[13px] text-ink-3 tabular-nums">{rest}</span></div>
      <p className="mt-1 text-2xl font-semibold tracking-[-0.03em]"><AnimatedNumber value={done} /><span className="text-sm font-normal tracking-normal text-ink-3"> done</span></p>
      <Bar value={target ? done / target : 1} label={`${label} target`} className="mt-2.5" />
      <p className={cx("mt-2 text-[13px]", reached ? "text-accent" : "text-ink-3")}>{reached ? "Target reached" : `${target - done} to today's target`}</p>
    </div>
  );
}

function FullDay({ today }: { today: Day }) {
  const state = useAppState();
  const open = openToday(state, today);
  const habits = habitsDue(state, today);
  const p = progression(state);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel
          title="Priorities"
          action={open.length > 0 && <Button variant="ghost" className="-mr-3" onClick={() => restart(open)} title="Move everything unfinished to Someday"><RotateCcw />Reset today</Button>}
        >
          <ul><AnimatePresence initial={false}>{open.slice(0, 3).map((t) => <TaskRow key={t.id} task={t} today={today} />)}</AnimatePresence></ul>
          {open.length === 0 && (
            <Empty title={state.tasks.some((t) => t.status === "done") ? "Nothing left for today. Rest, or add one small thing." : "Add one small thing you want to accomplish."} />
          )}
          <div className="border-t border-line"><QuickAdd due={today} placeholder="Add something for today" /></div>
          {open.length > 3 && (
            <Link href="/dashboard/tasks" className="block rounded-b-2xl border-t border-line px-5 py-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-hover hover:text-ink">
              {open.length - 3} more for today, when you're ready
            </Link>
          )}
        </Panel>

        <Panel title="Progression" action={<Link href="/dashboard/rewards" className="rounded text-[13px] font-medium text-ink-2 transition-colors hover:text-ink">See rewards</Link>}>
          <div className="px-5 pt-1 pb-5">
            <div className="mb-3 flex items-baseline justify-between">
              <p className="text-2xl font-semibold tracking-[-0.03em]">Level {p.level}</p>
              <p className="font-medium"><Coins value={p.coins} /></p>
            </div>
            <Bar value={p.fraction} label="Progress to next level" className="h-1.5" />
            <p className="mt-2.5 text-[13px] text-ink-3 tabular-nums">{p.xp.toLocaleString("en-US")} of {p.next.toLocaleString("en-US")} XP. {(p.next - p.xp).toLocaleString("en-US")} to level {p.level + 1}.</p>
          </div>
        </Panel>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel title="Habits" action={<Link href="/dashboard/habits" className="rounded text-[13px] font-medium text-ink-2 transition-colors hover:text-ink">This week</Link>}>
          {habits.length === 0 ? (
            <Empty title={state.habits.length ? "No habits scheduled today." : "Start with one habit you can realistically maintain."}>
              {!state.habits.length && <Button onClick={() => openDialog({ type: "habit" })}><Plus />Add habit</Button>}
            </Empty>
          ) : (
            <ul className="pb-3">
              {habits.map((h) => {
                const done = hasLog(state, h.id, today);
                const { streak } = habitStats(state, h, today);
                return (
                  <li key={h.id} className="flex items-center gap-3.5 px-5 py-2 transition-colors hover:bg-hover">
                    <Check checked={done} label={h.name} onChange={() => dispatch({ type: "habit/toggle", id: h.id, date: today })} />
                    <button type="button" onClick={() => openDialog({ type: "habit-detail", id: h.id })} className="min-w-0 flex-1 rounded text-left">
                      <span className={cx("block truncate font-medium transition-colors duration-300", done && "text-ink-3")}>{h.name}</span>
                      {h.plan.cue && !done && <span className="block truncate text-[13px] text-ink-3">{h.plan.cue}</span>}
                    </button>
                    <span className="shrink-0 text-right text-[13px] text-ink-3 tabular-nums">
                      {state.settings.showStreaks && streak > 1 && <span className="mr-3 max-sm:hidden">{streak} in a row</span>}{h.xp} XP
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Daily minimum" action={<IconButton label="Edit daily minimum" className="-mr-2" onClick={() => openDialog({ type: "minimum" })}><Pencil /></IconButton>}>
          {state.minimum.length ? <MinimumList today={today} /> : <Empty title="Add the few things that keep a hard day afloat." />}
        </Panel>
      </div>
    </div>
  );
}

function GentleDay({ today }: { today: Day }) {
  const state = useAppState();
  return (
    <Panel title="Daily minimum" className="mx-auto max-w-xl" action={<IconButton label="Edit daily minimum" className="-mr-2" onClick={() => openDialog({ type: "minimum" })}><Pencil /></IconButton>}>
      {state.minimum.length ? <MinimumList today={today} large /> : <Empty title="Add the few things that keep a hard day afloat." />}
    </Panel>
  );
}
