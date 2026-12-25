import { sleepHours } from "./areas.ts";
import { addDays, daysBetween, range, weekStart } from "./dates.ts";
import type { Day, State } from "./types.ts";

/** Hours slept for each of the last seven days, null where there's no answer. */
export const nights = (state: State, today: Day) =>
  range(addDays(today, -6), 7).map((date) => ({ date, hours: sleepHours(state.checkIns.find((c) => c.date === date)) }));

/** Three short nights out of the last four. One bad night is just a bad night. */
export function shortNights(state: State, today: Day) {
  const { sleepTarget } = state.settings;
  const known = nights(state, today).slice(-4).filter((n) => n.hours !== null);
  const short = known.filter((n) => n.hours! < sleepTarget - 0.5).length;
  return sleepTarget && short >= 3 ? { short, of: known.length } : null;
}

/** When to be asleep for the usual wake-up time, and a reminder half an hour before. */
export function bedtime(state: State, today: Day) {
  const { sleepTarget } = state.settings;
  const wakes = state.checkIns.filter((c) => c.wake && c.date > addDays(today, -7) && c.date <= today).map((c) => c.wake).sort();
  if (!sleepTarget || !wakes.length) return null;
  const wake = wakes[Math.floor(wakes.length / 2)];
  const at = Number(wake.slice(0, 2)) * 60 + Number(wake.slice(3)) - Math.round(sleepTarget * 60);
  // Counted from tomorrow's midnight, so a bedtime after midnight lands on the right day.
  const stamp = (m: number) => new Date(+new Date(`${addDays(today, 1)}T00:00:00Z`) + m * 6e4).toISOString().slice(0, 16);
  return { wake, time: stamp(at).slice(11), remind: stamp(at - 30) };
}

/** This week against the target. Only speaks up from Thursday, when there's still time to do something about it. */
export function exercise(state: State, today: Day) {
  const { exerciseTarget: target } = state.settings, monday = weekStart(today);
  const workouts = state.records.filter((r) => r.kind === "workout" && r.date >= monday && r.date <= today);
  const minutes = Math.round(workouts.reduce((n, r) => n + r.amount, 0));
  const left = Math.max(0, target - minutes), daysLeft = 7 - daysBetween(monday, today);
  return { minutes, target, left, daysLeft, perDay: Math.ceil(left / daysLeft / 5) * 5, behind: left > 0 && daysLeft <= 4 && !workouts.some((r) => r.date === today) };
}
