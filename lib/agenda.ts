import { addDays, weekday } from "./dates.ts";
import { occursOn } from "./reminders.ts";
import { upkeepNow } from "./money.ts";
import type { Day, Reminder, Space, State, Task, Upkeep } from "./types.ts";

const byDue = (a: { due: Day | null }, b: { due: Day | null }) => (a.due ?? "9999").localeCompare(b.due ?? "9999");

export type AgendaItem =
  | { key: string; time: string; end: string; title: string; place: string; course: Space }
  | { key: string; time: string; title: string; reminder: Reminder };

/** Everything with a time on one day: classes and reminders, earliest first. */
export function agendaFor(state: State, day: Day): AgendaItem[] {
  const classes = state.spaces
    .filter((s) => s.kind === "course" && !s.archived)
    .flatMap((course) => course.classes
      .filter((c) => c.day === weekday(day))
      .map((c, i) => ({ key: `${course.id}-${i}`, time: c.start, end: c.end, title: course.name, place: c.place, course })));
  const reminders = state.reminders
    .filter((r) => occursOn(r, day))
    .map((r) => ({ key: r.id, time: r.time, title: r.title, reminder: r }));
  return [...classes, ...reminders].sort((a, b) => a.time.localeCompare(b.time));
}

export type Deadline = { key: string; due: Day | null; title: string; task?: Task; space?: Space; upkeep?: Upkeep };

/** Unfinished assignments and exams, soonest first. Late ones lead and ones without a date come last. */
export const coursework = (state: State): Deadline[] =>
  state.tasks.filter((t) => t.kind !== "task" && t.status !== "done").sort(byDue)
    .map((task) => ({ key: task.id, due: task.due, title: task.title, task, space: state.spaces.find((s) => s.id === task.spaceId) }));

/** Dated things worth seeing early: assignments, exams, application deadlines, goals, bills, renewals and birthdays. */
export function deadlines(state: State, from: Day, days: number): Deadline[] {
  const until = addDays(from, days);
  const soon = (due: Day | null): due is Day => !!due && due >= from && due <= until;
  return [
    ...coursework(state).filter((d) => soon(d.due)),
    ...state.spaces.filter((s) => s.kind !== "course" && !s.archived && soon(s.due) && (s.kind === "goal" || s.stage === "saved"))
      .map((space) => ({ key: space.id, due: space.due, title: space.kind === "application" ? `Apply: ${space.name}` : space.name, space })),
    ...upkeepNow(state).filter((u) => (u.fixed || u.unit === "once") && soon(u.due) && !state.settings.pausedAreas.includes(u.area)).map((upkeep) => ({ key: upkeep.id, due: upkeep.due, title: upkeep.title, upkeep })),
  ].sort(byDue);
}

export const focusMinutes = (state: State, match: (f: State["focus"][number]) => boolean) =>
  state.focus.reduce((n, f) => (match(f) ? n + f.minutes : n), 0);

/** A course's next class after the local time `stamp` ("YYYY-MM-DDTHH:MM"). */
export function nextClass(course: Space, stamp: string) {
  const today = stamp.slice(0, 10);
  for (let i = 0; i <= 7; i++) {
    const day = addDays(today, i);
    const next = course.classes
      .filter((c) => c.day === weekday(day) && `${day}T${c.start}` > stamp)
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    if (next) return { ...next, date: day };
  }
  return null;
}

export const openTasksOf = (state: State, spaceId: string) =>
  state.tasks.filter((t) => t.spaceId === spaceId && t.status !== "done").sort(byDue);

const REVISION = [[7, "first pass"], [3, "practice questions"], [1, "light review"]] as const;
/** Revision sessions to add before an exam: only days that are still ahead, and only ones not already there. */
export function revisionFor(state: State, exam: Task, today: Day) {
  if (exam.kind !== "exam" || !exam.due) return [];
  return REVISION
    .map(([before, step]) => ({ title: `${exam.title}: ${step}`, due: addDays(exam.due!, -before) }))
    .filter((r) => r.due >= today && !state.tasks.some((t) => t.spaceId === exam.spaceId && t.title === r.title));
}

/** Tasks to show on a day. Unfinished ones move along to today, as they do everywhere else. */
export const tasksOn = (state: State, day: Day, today: Day) =>
  state.tasks.filter((t) => {
    if (!t.due) return false;
    const shown = t.status !== "done" && t.due < today ? today : t.due;
    return shown === day;
  });
