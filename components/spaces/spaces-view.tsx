"use client";

import { ArrowRight, ChevronLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { AreaPage } from "@/components/areas/area-page";
import { Disclosure } from "@/components/dialogs/frame";
import { DeadlineList } from "@/components/planner/agenda";
import { Bar, Dot, EmptyState, PageHeader, Panel, plural } from "@/components/shared";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskList } from "@/components/tasks/task-list";
import { Button } from "@/components/ui/button";
import { QUIET_DAYS } from "@/lib/advisor";
import { coursework, focusMinutes, nextClass, openTasksOf } from "@/lib/agenda";
import { daysBetween, formatClock, formatDay, formatMinutes, relativeDay, stampOf, weekStart } from "@/lib/dates";
import { SPACE_CATEGORY } from "@/lib/defaults";
import { SPACE_META, spaceHref, STAGES } from "@/lib/spaces";
import { useAppState, useNow, useToday } from "@/lib/store";
import type { Space, SpaceKind } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { SpaceDetail } from "./space-detail";
import { StageSelect } from "./stage-select";

/** One page for each kind of space but people, who are in components/areas: an overview, or a single one when the address has its id. */
export function SpacesView({ kind }: { kind: Exclude<SpaceKind, "person"> }) {
  const state = useAppState();
  const id = useSearchParams().get("id");
  const chosen = state.spaces.find((s) => s.id === id && s.kind === kind);
  if (chosen) return <SpaceDetail key={chosen.id} space={chosen} />;

  const spaces = state.spaces.filter((s) => s.kind === kind);
  const { title, noun } = SPACE_META[kind];
  const Overview = { course: Study, application: Career, goal: Goals }[kind];
  const action = <Button type="button" variant="default" onClick={() => openDialog({ type: "space", kind })}><Plus />New {noun}</Button>;
  if (kind !== "course") return <AreaPage area={kind === "goal" ? "goals" : "career"} action={action} tasks={false}><Overview spaces={spaces} /></AreaPage>;
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3 text-soft"><Link href="/dashboard/growth"><ChevronLeft />Growth and learning</Link></Button>
      <PageHeader title={title}>{action}</PageHeader>
      <Overview spaces={spaces} />
    </>
  );
}

const CARD = "group flex min-h-36 flex-col rounded-xl border bg-card p-5 shadow-panel transition-[border-color,translate] duration-200 hover:border-input motion-safe:hover:-translate-y-0.5";

function FirstOne({ kind, title }: { kind: SpaceKind; title: string }) {
  return <Panel className="mb-5"><EmptyState title={title}><Button type="button" variant="outline" onClick={() => openDialog({ type: "space", kind })}><Plus />Add {SPACE_META[kind].noun}</Button></EmptyState></Panel>;
}

/** Tasks in this area that don't belong to one course or application. */
function LooseTasks({ kind, title, placeholder }: { kind: SpaceKind; title: string; placeholder: string }) {
  const { tasks } = useAppState();
  const category = SPACE_CATEGORY[kind];
  const loose = tasks.filter((t) => t.category === category && !t.spaceId && t.status !== "done").sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  return (
    <Panel title={title} className="overflow-clip">
      <TaskList tasks={loose} />
      <div className="border-t first:border-0"><QuickAdd due={null} defaults={{ category }} placeholder={placeholder} /></div>
    </Panel>
  );
}

function Archived({ title, spaces }: { title: string; spaces: Space[] }) {
  if (!spaces.length) return null;
  return (
    <div className="mt-6">
      <Disclosure title={title} summary={String(spaces.length)}>
        <ul>{spaces.map((s) => <li key={s.id}><Link href={spaceHref(s)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-soft hover:bg-accent"><Dot color={s.color} />{s.name}<span className="ml-auto text-[13px] text-muted-foreground">{s.detail}</span></Link></li>)}</ul>
      </Disclosure>
    </div>
  );
}

function Study({ spaces }: { spaces: Space[] }) {
  const state = useAppState();
  const today = useToday();
  const stamp = stampOf(useNow(), state.settings.timeZone);
  const active = spaces.filter((s) => !s.archived);
  const due = coursework(state);
  return (
    <>
      {!active.length && <FirstOne kind="course" title="Add a course to keep its classes, assignments, exams and notes together." />}
      {active.length > 0 && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((c) => {
            const next = nextClass(c, stamp);
            const open = openTasksOf(state, c.id).length;
            const focus = focusMinutes(state, (f) => f.spaceId === c.id && f.date >= weekStart(today));
            return (
              <Link key={c.id} href={spaceHref(c)} className={CARD}>
                <h2 className="flex items-center gap-2.5 font-semibold tracking-[-0.01em] [&>span:first-child]:size-2"><Dot color={c.color} /><span className="truncate">{c.name}</span></h2>
                {c.detail && <p className="truncate pl-4.5 text-[13px] text-muted-foreground">{c.detail}</p>}
                <p className="mt-auto pt-4 text-[13px] text-soft">{next ? `${relativeDay(next.date, today)}, ${formatClock(next.start)}${next.place ? `, ${next.place}` : ""}` : "No weekly classes"}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">{open ? `${open} to do` : "Nothing to do"}{focus > 0 && `, ${formatMinutes(focus)} focus this week`}</p>
              </Link>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Panel title="Assignments and exams" action={<Button type="button" variant="ghost" size="sm" className="-mr-3 text-soft" onClick={() => openDialog({ type: "task", defaults: { kind: "assignment", category: SPACE_CATEGORY.course, spaceId: active[0]?.id ?? null } })}><Plus />Add</Button>}>
          {due.length ? <DeadlineList items={due} /> : <EmptyState title="Nothing due." />}
        </Panel>
        <LooseTasks kind="course" title="Other study tasks" placeholder="Add a study task" />
      </div>
      <Archived title="Finished courses" spaces={spaces.filter((s) => s.archived)} />
    </>
  );
}

function Career({ spaces }: { spaces: Space[] }) {
  const state = useAppState();
  const today = useToday();
  const closed = spaces.filter((s) => s.stage === "closed");
  const row = (s: Space) => {
    const days = daysBetween(s.stageSince, today);
    const step = openTasksOf(state, s.id)[0];
    const note = s.stage === "saved" ? s.due && `Apply by ${formatDay(s.due, { month: "short", day: "numeric" })}`
      : s.stage === "applied" && days >= QUIET_DAYS ? `Quiet for ${plural(days, "day")}. Worth a follow-up?`
        : days ? `${plural(days, "day")} in this stage` : "Moved here today";
    return (
      <li key={s.id} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-accent">
        <Link href={spaceHref(s)} className="min-w-0 flex-1 rounded-sm">
          <span className="block truncate font-medium">{s.name}{s.detail && <span className="font-normal text-soft">, {s.detail}</span>}</span>
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">{step ? <><ArrowRight aria-label="Next step:" className="size-3.5 shrink-0 text-brand" /><span className="truncate text-soft">{step.title}</span></> : note}</span>
        </Link>
        {step && note && <span className="shrink-0 text-[13px] text-muted-foreground max-md:hidden">{note}</span>}
        <StageSelect space={s} />
      </li>
    );
  };
  return (
    <>
      {spaces.length === closed.length ? <FirstOne kind="application" title="Keep track of roles you're interested in, from saved to offer." /> : (
        <Panel className="mb-5">
          {[...STAGES].reverse().filter((x) => x.value !== "closed").map(({ value, label }) => {
            const list = spaces.filter((s) => s.stage === value);
            return list.length > 0 && (
              <section key={value} className="not-last:border-b">
                <h2 className="flex justify-between px-5 pt-4 pb-1 text-[13px] font-medium text-muted-foreground">{label}<span className="tabular-nums">{list.length}</span></h2>
                <ul className="pb-2">{list.map(row)}</ul>
              </section>
            );
          })}
        </Panel>
      )}
      <LooseTasks kind="application" title="Other career and work tasks" placeholder="Add a career or work task" />
      {closed.length > 0 && <div className="mt-6"><Disclosure title="Closed" summary={String(closed.length)}><Panel><ul className="py-2">{closed.map(row)}</ul></Panel></Disclosure></div>}
    </>
  );
}

function Goals({ spaces }: { spaces: Space[] }) {
  const state = useAppState();
  const active = spaces.filter((s) => !s.archived);
  return (
    <>
      {!active.length && <FirstOne kind="goal" title="Something you'd like to be true a few months from now." />}
      <div className="grid gap-4 sm:grid-cols-2">
        {active.map((g): ReactNode => {
          const all = state.tasks.filter((t) => t.spaceId === g.id);
          const done = all.filter((t) => t.status === "done").length;
          const step = openTasksOf(state, g.id)[0];
          return (
            <Link key={g.id} href={spaceHref(g)} className={CARD}>
              <h2 className="flex items-start gap-2.5 font-semibold tracking-[-0.01em] [&>span:first-child]:mt-1.5 [&>span:first-child]:size-2"><Dot color={g.color} /><span className="line-clamp-2">{g.name}</span></h2>
              {g.detail && <p className="mt-0.5 line-clamp-2 pl-4.5 text-[13px] text-muted-foreground">{g.detail}</p>}
              <p className="mt-auto flex min-w-0 items-center gap-1.5 pt-5 text-[13px] text-soft"><ArrowRight aria-hidden className="size-3.5 shrink-0 text-brand" /><span className="truncate">{step?.title ?? (all.length ? "Choose the next step" : "Choose a first step")}</span></p>
              <Bar value={all.length ? done / all.length : 0} label={`Progress towards ${g.name}`} className="mt-3" />
              <p className="mt-2 flex justify-between text-[13px] text-muted-foreground tabular-nums"><span>{done} of {plural(all.length, "step")}</span>{g.due && <span>{formatDay(g.due, { month: "short", day: "numeric" })}</span>}</p>
            </Link>
          );
        })}
      </div>
      <Archived title="Reached" spaces={spaces.filter((s) => s.archived)} />
    </>
  );
}
