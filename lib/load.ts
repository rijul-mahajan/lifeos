import { agendaFor, tasksOn } from "./agenda.ts";
import { addDays, dayOf, range } from "./dates.ts";
import type { Day, State, Task } from "./types.ts";

/** Roughly how much of a day something takes. A class counts by the hour. */
const EFFORT = { easy: 1, moderate: 2, difficult: 3 };
export const effort = (t: Task) => (t.kind === "exam" ? 4 : EFFORT[t.difficulty]);
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const classHours = (state: State, day: Day) =>
  agendaFor(state, day).reduce((n, i) => ("course" in i ? n + (minutes(i.end) - minutes(i.time)) / 60 : n), 0);

const waiting = (state: State, day: Day, today: Day) => tasksOn(state, day, today).filter((t) => t.status !== "done");
export const loadOn = (state: State, day: Day, today: Day) => waiting(state, day, today).reduce((n, t) => n + effort(t), 0) + classHours(state, day);

const USUAL = 8;
/** What this person gets through on one of their better days lately. A plain guess until there's a week to go on. */
export function capacity(state: State, today: Day) {
  const done = new Map<Day, number>();
  for (const t of state.tasks) {
    if (!t.completedAt) continue;
    const day = dayOf(new Date(t.completedAt), state.settings.timeZone);
    if (day < today && day >= addDays(today, -28)) done.set(day, (done.get(day) ?? 0) + effort(t));
  }
  if (done.size < 7) return USUAL;
  const days = [...done].map(([day, n]) => n + classHours(state, day)).sort((a, b) => a - b);
  // Not below a small day's work, or a slow month would call everything too much.
  return Math.max(6, days[Math.floor(days.length * 0.75)]);
}

/** The first of the next seven days with room for each task, or the lightest one. Only a day before its deadline counts as room. */
export function spread(state: State, tasks: Task[], today: Day, from = addDays(today, 1)) {
  const most = capacity(state, today), days = range(from, 7);
  const ids = new Set(tasks.map((t) => t.id));
  const rest = { ...state, tasks: state.tasks.filter((t) => !ids.has(t.id)) };
  const loads = new Map(days.map((d) => [d, loadOn(rest, d, today)]));
  return tasks.map((task) => {
    const end = state.spaces.find((s) => s.id === task.spaceId)?.due;
    // A deadline that's already gone no longer holds anything back.
    const fits = days.find((d) => (!end || end < today || d <= end) && loads.get(d)! + effort(task) <= most);
    const to = fits ?? days.reduce((a, b) => (loads.get(b)! < loads.get(a)! ? b : a));
    loads.set(to, loads.get(to)! + effort(task));
    return { task, to, fits: !!fits };
  });
}

/** The first day this week that holds clearly more than usual, and what could wait. Null when every day is fine. */
export function tooFull(state: State, today: Day, from = today) {
  const most = capacity(state, today);
  for (const day of range(from, 7)) {
    const tasks = waiting(state, day, today);
    let load = loadOn(state, day, today);
    if (tasks.length < 4 || load <= most * 1.25) continue;
    const LEAST = { low: 0, medium: 1, high: 2 };
    // Exams, assignments, anything important and anything already started stay where they are.
    const free = tasks.filter((t) => t.kind === "task" && t.priority !== "high" && t.status === "todo")
      .sort((a, b) => LEAST[a.priority] - LEAST[b.priority] || effort(b) - effort(a));
    const chosen: Task[] = [];
    for (const t of free) { if (load <= most || chosen.length === 5) break; chosen.push(t); load -= effort(t); }
    const moves = chosen.length ? spread(state, chosen, today, addDays(day, 1)).filter((m) => m.fits) : [];
    if (moves.length) return { day, tasks, classes: agendaFor(state, day).filter((i) => "course" in i).length, moves };
  }
  return null;
}
