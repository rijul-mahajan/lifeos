import { activity, AREA_IDS, areaStatus, sleepHours } from "./areas.ts";
import { focusMinutes, openTasksOf } from "./agenda.ts";
import { addDays, dayOf, daysBetween, range, weekday } from "./dates.ts";
import { habitsDue, hasLog } from "./engine.ts";
import type { AreaId, Day, State, Task } from "./types.ts";

/** Whether it's time to look back: on the chosen day or the one after, and not if it was just done. */
export function reviewDue(state: State, today: Day) {
  const { reviewDay, lastReview } = state.settings;
  if (reviewDay < 0 || (weekday(today) - reviewDay + 7) % 7 > 1 || (lastReview && daysBetween(lastReview, today) < 4)) return false;
  // Someone who has only just started has nothing to look back on.
  return new Set(state.ledger.filter((e) => e.date > addDays(today, -7) && (e.type === "task" || e.type === "habit")).map((e) => e.date)).size >= 3;
}

const average = (values: (number | null)[]) => {
  const real = values.filter((v) => v !== null);
  return real.length ? real.reduce((a, b) => a + b, 0) / real.length : null;
};

/** The seven days up to and including `today`. */
export function lookBack(state: State, today: Day) {
  const from = addDays(today, -6), inside = (d: Day) => d >= from && d <= today;
  const done = (first: Day, last: Day) => state.tasks.filter((t) => {
    const day = t.completedAt && dayOf(new Date(t.completedAt), state.settings.timeZone);
    return day && day >= first && day <= last;
  });
  const records = state.records.filter((r) => inside(r.date)), checkIns = state.checkIns.filter((c) => inside(c.date));
  const sum = (kind: string) => records.filter((r) => r.kind === kind).reduce((n, r) => n + r.amount, 0);
  const tasks = done(from, today), RANK = { high: 0, medium: 1, low: 2 }, HARD = { difficult: 0, moderate: 1, easy: 2 };
  let habitsDone = 0, habitsOf = 0;
  for (const day of range(from, 7)) for (const h of habitsDue(state, day)) {
    habitsOf++;
    if (hasLog(state, h.id, day)) habitsDone++;
  }
  const areas = AREA_IDS.map((area) => ({ area, count: activity(state, area).filter(inside).length }));
  return {
    from, tasks: tasks.length, before: done(addDays(from, -7), addDays(from, -1)).length, habitsDone, habitsOf,
    focus: focusMinutes(state, (f) => inside(f.date)), exercise: Math.round(sum("workout")), spent: sum("expense"),
    people: new Set(records.filter((r) => r.kind === "talk").map((r) => r.spaceId)).size,
    sleep: average(checkIns.map(sleepHours)), mood: average(checkIns.map((c) => c.mood)),
    wins: [...tasks].sort((a, b) => RANK[a.priority] - RANK[b.priority] || HARD[a.difficulty] - HARD[b.difficulty]).slice(0, 5),
    active: areas.filter((a) => a.count).sort((a, b) => b.count - a.count),
    // Only areas that matter to them: in use before, and not paused.
    quiet: areas.filter((a) => !a.count && !["paused", "new"].includes(areaStatus(state, a.area, today).kind)).map((a) => a.area) as AreaId[],
  };
}

/** Unfinished work whose day has passed, longest waiting first. */
export const slipped = (state: State, today: Day) =>
  state.tasks.filter((t) => t.status !== "done" && t.due && t.due < today).sort((a, b) => a.due!.localeCompare(b.due!));

export const MOST_PICKS = 3;
/** What next week could be about: the next step of each goal, coursework coming up, then what has no day yet. */
export function candidates(state: State, today: Day): Task[] {
  const steps = state.spaces.filter((s) => (s.kind === "goal" || s.kind === "application") && !s.archived).flatMap((s) => openTasksOf(state, s.id)[0] ?? []);
  const open = state.tasks.filter((t) => t.status !== "done"), RANK = { high: 0, medium: 1, low: 2 };
  const work = open.filter((t) => t.kind !== "task" && t.due && t.due >= today && t.due <= addDays(today, 14));
  const loose = open.filter((t) => !t.due).sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.createdAt.localeCompare(a.createdAt));
  return [...new Set([...steps, ...work, ...loose])].slice(0, 8);
}
