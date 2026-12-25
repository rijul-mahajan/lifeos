"use client";

import { ArrowLeft, ArrowRight, Check as CheckIcon, Shuffle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdviceList } from "@/components/areas/needs-you";
import { PatternRow } from "@/components/areas/patterns";
import { UpkeepRow } from "@/components/areas/upkeep";
import { AREA_ICONS } from "@/components/layout/pages";
import { Bar, Check, EmptyState, FormField, OptionSelect, PageHeader, Panel, plural, RowButton } from "@/components/shared";
import { QuickAdd } from "@/components/tasks/quick-add";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { advise } from "@/lib/advisor";
import { agendaFor, tasksOn } from "@/lib/agenda";
import { AREAS, areaHref } from "@/lib/areas";
import { addDays, formatDay, formatMinutes, range, relativeDay } from "@/lib/dates";
import { newCheckIn } from "@/lib/defaults";
import { capacity, loadOn, spread } from "@/lib/load";
import { money, upkeepNow } from "@/lib/money";
import { patterns } from "@/lib/patterns";
import { candidates, lookBack, MOST_PICKS, slipped } from "@/lib/review";
import { play } from "@/lib/sound";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Day, Task } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

const STEPS = ["Look back", "Loose ends", "What matters", "Your week"];
const nextWeek = (today: Day) => range(addDays(today, 1), 7);
const schedule = (task: Task, due: Day | null) => dispatch({ type: "tasks/schedule", due: { [task.id]: { due, status: due ? task.status : "todo" } } });

export function ReviewView() {
  const state = useAppState();
  const today = useToday();
  const router = useRouter();
  const [step, setStep] = useState(0);
  // Kept from the start, so a task stays where it is after it's been dealt with.
  const [late] = useState(() => slipped(state, today).map((t) => t.id));
  /** What was picked, as it was before. */
  const [picked, setPicked] = useState<Task[]>([]);
  const heading = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) { heading.current?.focus(); window.scrollTo({ top: 0 }); } moved.current = true; }, [step]);

  const finish = () => {
    dispatch({ type: "settings/set", settings: { lastReview: today } });
    play("done");
    toast.success("Your week is ready", { description: picked.length ? `${plural(picked.length, "thing")} to focus on. The rest can fit around them.` : "Take it one day at a time." });
    router.push("/dashboard");
  };

  return (
    <>
      <PageHeader title="Weekly review" note="About five minutes. Everything is saved as you go." />
      <ol className="mb-5 grid grid-cols-4 gap-2">
        {STEPS.map((name, i) => (
          <li key={name}>
            <Button type="button" variant="ghost" aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)} className={cn("h-auto w-full flex-col items-start gap-2 rounded-md px-0 py-1.5 whitespace-normal hover:bg-transparent! dark:hover:bg-transparent!", i !== step && "text-muted-foreground")}>
              <span aria-hidden className={cn("h-1 w-full rounded-full transition-colors duration-300", i <= step ? "bg-brand" : "bg-tick")} />
              <span className="text-left text-[13px] leading-tight">{name}</span>
            </Button>
          </li>
        ))}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="sr-only">{`Step ${step + 1} of 4: ${STEPS[step]}`}</h2>
      <div key={step} className="animate-rise">
        {step === 0 && <LookBack today={today} />}
        {step === 1 && <LooseEnds today={today} late={late} />}
        {step === 2 && <Matters today={today} picked={picked} setPicked={setPicked} />}
        {step === 3 && <Week today={today} picked={picked} />}
      </div>
      <div className="mt-5 flex justify-between gap-3">
        {step > 0 ? <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft />Back</Button> : <span />}
        {step < 3 ? <Button type="button" variant="default" onClick={() => setStep(step + 1)}>Next<ArrowRight /></Button> : <Button type="button" variant="default" onClick={finish}><CheckIcon />Finish</Button>}
      </div>
    </>
  );
}

function LookBack({ today }: { today: Day }) {
  const state = useAppState();
  const w = lookBack(state, today), pattern = patterns(state, today)[0];
  const change = w.tasks - w.before;
  const numbers = [
    { label: "Tasks done", value: String(w.tasks), note: w.before ? (change ? `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the week before` : "Same as the week before") : "" },
    w.habitsOf > 0 && { label: "Habits", value: `${w.habitsDone} of ${w.habitsOf}` },
    w.focus > 0 && { label: "Focus time", value: formatMinutes(w.focus) },
    w.exercise > 0 && { label: "Exercise", value: formatMinutes(w.exercise) },
    w.sleep !== null && { label: "Sleep a night", value: formatMinutes(Math.round(w.sleep * 60)) },
    w.mood !== null && { label: "Mood", value: `${w.mood.toFixed(1)} of 5` },
    w.spent > 0 && { label: "Spent", value: money(state, w.spent) },
    w.people > 0 && { label: "People you talked to", value: String(w.people) },
  ].filter((x) => x !== false);
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel title="The last seven days">
          <dl className="grid grid-cols-2 gap-x-5 gap-y-4 px-5 pb-5 sm:grid-cols-3">
            {numbers.map((n) => <div key={n.label}><dt className="text-[13px] text-muted-foreground">{n.label}</dt><dd className="mt-0.5 text-lg font-semibold tracking-[-0.01em] tabular-nums">{n.value}</dd>{"note" in n && n.note && <dd className="text-xs text-muted-foreground">{n.note}</dd>}</div>)}
          </dl>
        </Panel>
        {w.wins.length > 0 && <Panel title="What you finished"><ul className="space-y-2 px-5 pb-5">{w.wins.map((t) => <li key={t.id} className="flex gap-3"><CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" /><span className="min-w-0 wrap-anywhere">{t.title}</span></li>)}{w.tasks > w.wins.length && <li className="pl-7 text-[13px] text-muted-foreground">And {w.tasks - w.wins.length} more.</li>}</ul></Panel>}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel title="What got your attention">
          {w.active.length > 0 ? (
            <ul className="space-y-3 px-5 pb-5">
              {w.active.map(({ area, count }) => <li key={area}><p className="mb-1.5 flex justify-between gap-3 text-[13px]"><span>{AREAS[area].title}</span><span className="text-muted-foreground tabular-nums">{plural(count, "thing")}</span></p><Bar value={count / w.active[0].count} label={`${AREAS[area].title}, compared with the busiest area`} /></li>)}
            </ul>
          ) : <EmptyState title="A quiet week. That's allowed." />}
          {w.quiet.length > 0 && (
            <div className="border-t px-5 py-4">
              <p className="mb-2 text-[13px] text-muted-foreground">Nothing this week in</p>
              <div className="flex flex-wrap gap-2">{w.quiet.map((a) => { const Icon = AREA_ICONS[a]; return <Button key={a} asChild variant="outline" size="sm" className="font-normal text-soft"><Link href={areaHref(a)}><Icon />{AREAS[a].label}</Link></Button>; })}</div>
            </div>
          )}
        </Panel>
        {pattern && <Panel title="A pattern worth knowing"><ul className="px-5 pb-5"><PatternRow pattern={pattern} /></ul></Panel>}
      </div>
    </div>
  );
}

/** Choose a day in the coming week, or none. */
function DaySelect({ task, today }: { task: Task; today: Day }) {
  const days = nextWeek(today), { due } = task;
  const other = due && !days.includes(due) ? [{ value: due, label: due < today ? `From ${relativeDay(due, today)}` : relativeDay(due, today) }] : [];
  return (
    <OptionSelect
      aria-label={`Day for ${task.title}`} className="w-36 shrink-0" value={due ?? ""} onChange={(d) => schedule(task, d || null)}
      options={[...other, ...(other[0]?.value === today ? [] : [{ value: today, label: "Today" }]), ...days.map((d) => ({ value: d, label: relativeDay(d, today) === "Tomorrow" ? "Tomorrow" : formatDay(d, { weekday: "long" }) })), { value: "", label: "Someday" }]}
    />
  );
}

function LooseEnds({ today, late }: { today: Day; late: string[] }) {
  const state = useAppState();
  const tasks = late.flatMap((id) => state.tasks.find((t) => t.id === id) ?? []);
  const left = tasks.filter((t) => t.status !== "done" && t.due && t.due < today);
  const chores = upkeepNow(state).filter((u) => u.due < today && !state.settings.pausedAreas.includes(u.area)).sort((a, b) => a.due.localeCompare(b.due));
  const spreadOut = () => {
    dispatch({ type: "tasks/schedule", due: Object.fromEntries(spread(state, left, today).map((m) => [m.task.id, { due: m.to, status: m.task.status }])) });
    toast.success(`${plural(left.length, "task")} spread over the week`, { action: { label: "Undo", onClick: () => dispatch({ type: "tasks/schedule", due: Object.fromEntries(left.map((t) => [t.id, { due: t.due, status: t.status }])) }) } });
  };
  if (!tasks.length && !chores.length) return <Panel><EmptyState title="Nothing slipped. There are no loose ends to tie up." /></Panel>;
  return (
    <div className="grid grid-cols-1 gap-5">
      {tasks.length > 0 && (
        <Panel title="Tasks that slipped" action={left.length > 1 && <Button type="button" variant="outline" size="sm" onClick={spreadOut}><Shuffle />Spread them out</Button>}>
          <p className="px-5 pb-2 text-[13px] text-muted-foreground">Give each one a day, or let it go to Someday. That's a decision too.</p>
          <ul className="pb-3">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3.5 px-5 py-2">
                <Check checked={t.status === "done"} label={`Complete ${t.title}`} onChange={() => dispatch({ type: "task/status", id: t.id, status: t.status === "done" ? "todo" : "done" })} />
                <RowButton onClick={() => openDialog({ type: "task", task: t })} className={cn("min-w-0 flex-1 wrap-anywhere", t.status === "done" && "text-muted-foreground line-through")}>{t.title}</RowButton>
                {t.status !== "done" && <DaySelect task={t} today={today} />}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {chores.length > 0 && <Panel title="Waiting to be done"><ul className="pb-2">{chores.map((u) => <UpkeepRow key={u.id} upkeep={u} />)}</ul></Panel>}
    </div>
  );
}

function Matters({ today, picked, setPicked }: { today: Day; picked: Task[]; setPicked: (t: Task[]) => void }) {
  const state = useAppState();
  const chosen = picked.flatMap((p) => state.tasks.find((t) => t.id === p.id) ?? []);
  // A picked task has a day now, so it would drop out of the suggestions.
  const list = [...chosen, ...candidates(state, today).filter((t) => !picked.some((p) => p.id === t.id))];
  const days = nextWeek(today);
  const toggle = (t: Task) => {
    const before = picked.find((p) => p.id === t.id);
    if (before) {
      dispatch({ type: "task/save", task: { ...t, priority: before.priority, due: before.due } });
      return setPicked(picked.filter((p) => p.id !== t.id));
    }
    // Coursework keeps its real deadline. Anything else gets the first day with room.
    const due = t.due && (t.kind !== "task" || days.includes(t.due) || t.due === today) ? t.due : spread(state, [t], today)[0].to;
    dispatch({ type: "task/save", task: { ...t, priority: "high", due } });
    setPicked([...picked, t]);
  };
  return (
    <Panel title="What matters most next week?" className="overflow-clip" action={<span className="text-[13px] text-muted-foreground tabular-nums">{chosen.length} of {MOST_PICKS}</span>}>
      <p className="px-5 pb-2 text-[13px] text-muted-foreground">Choose up to three. Each becomes a top priority on a day with room for it.</p>
      <ul className="pb-2">
        {list.map((t) => {
          const on = chosen.includes(t), space = state.spaces.find((s) => s.id === t.spaceId);
          return (
            <li key={t.id}>
              <label className="flex cursor-pointer items-center gap-3.5 px-5 py-2.5 transition-colors hover:bg-accent has-disabled:cursor-default">
                <Checkbox checked={on} disabled={!on && chosen.length >= MOST_PICKS} onCheckedChange={() => toggle(t)} />
                <span className="min-w-0 flex-1"><span className="block wrap-anywhere">{t.title}</span>{space && <span className="block truncate text-[13px] text-muted-foreground">{space.name}</span>}</span>
                {t.due && <span className={cn("shrink-0 text-[13px]", on ? "text-brand" : "text-muted-foreground")}>{relativeDay(t.due, today)}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      <div className="border-t"><QuickAdd due={null} defaults={{ priority: "high" }} placeholder="Something else that matters" /></div>
    </Panel>
  );
}

const DAYS = [...[1, 2, 3, 4, 5, 6, 0].map((d) => ({ value: String(d), label: formatDay(addDays("2024-01-07", d), { weekday: "long" }) })), { value: "-1", label: "Don't suggest it" }];

function Week({ today, picked }: { today: Day; picked: Task[] }) {
  const state = useAppState();
  const most = capacity(state, today), days = nextWeek(today);
  const chosen = picked.flatMap((p) => state.tasks.find((t) => t.id === p.id && t.status !== "done") ?? []);
  const busy = advise(state, today).filter((a) => a.action.type === "move" && a.id !== `busy:${today}`);
  const entry = state.checkIns.find((c) => c.date === today);
  const [lesson, setLesson] = useState(entry?.improve ?? "");
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel title="How full each day is" action={<Button asChild variant="ghost" size="sm" className="-mr-3 text-soft"><Link href="/dashboard/planner">Planner</Link></Button>}>
          <ul className="space-y-3 px-5 pb-5">
            {days.map((d) => {
              const load = loadOn(state, d, today), over = load > most * 1.25;
              const tasks = tasksOn(state, d, today).filter((t) => t.status !== "done").length, classes = agendaFor(state, d).filter((i) => "course" in i).length;
              return (
                <li key={d}>
                  <p className="mb-1.5 flex justify-between gap-3 text-[13px]"><span className="font-medium">{formatDay(d, { weekday: "long" })}</span><span className={over ? "text-coin" : "text-muted-foreground"}>{[tasks && plural(tasks, "task"), classes && plural(classes, "class", "classes")].filter(Boolean).join(", ") || "Free"}{over && ". Too full"}</span></p>
                  <Bar value={load / (most * 1.25)} label={`How full ${formatDay(d, { weekday: "long" })} is`} tone={over ? "coin" : "brand"} />
                </li>
              );
            })}
          </ul>
        </Panel>
        {busy.length > 0 && <Panel title="Make some room"><AdviceList items={busy} /></Panel>}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-5">
        {chosen.length > 0 && <Panel title="What matters most"><ul className="pb-3">{chosen.map((t) => <li key={t.id} className="flex items-center gap-3 px-5 py-2"><span className="min-w-0 flex-1 wrap-anywhere">{t.title}</span><DaySelect task={t} today={today} /></li>)}</ul></Panel>}
        <Panel title="Before you go">
          <div className="space-y-5 px-5 pb-5">
            <FormField label="What would make next week better?" hint="Saved with today's journal page.">
              {(p) => <Textarea {...p} rows={3} maxLength={2000} value={lesson} onChange={(e) => setLesson(e.target.value)} onBlur={() => { if (lesson !== (entry?.improve ?? "")) dispatch({ type: "checkin/save", checkIn: { ...(entry ?? newCheckIn(today)), improve: lesson } }); }} />}
            </FormField>
            <FormField label="Suggest a review on">{(p) => <OptionSelect {...p} value={String(state.settings.reviewDay)} onChange={(d) => dispatch({ type: "settings/set", settings: { reviewDay: Number(d) } })} options={DAYS} />}</FormField>
          </div>
        </Panel>
      </div>
    </div>
  );
}
