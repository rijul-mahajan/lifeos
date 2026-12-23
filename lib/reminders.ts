import { addDays, addMonths, daysBetween, stampOf, weekday } from "./dates.ts";
import type { Day, Reminder, State } from "./types.ts";

export const REPEATS = [
  { value: "none", label: "Doesn't repeat" }, { value: "daily", label: "Every day" }, { value: "weekdays", label: "Every weekday" },
  { value: "weekly", label: "Every week" }, { value: "monthly", label: "Every month" }, { value: "yearly", label: "Every year" },
] as const;

export function occursOn(r: Pick<Reminder, "date" | "repeat">, day: Day): boolean {
  if (day < r.date) return false;
  const months = (Number(day.slice(0, 4)) - Number(r.date.slice(0, 4))) * 12 + Number(day.slice(5, 7)) - Number(r.date.slice(5, 7));
  switch (r.repeat) {
    case "none": return day === r.date;
    case "daily": return true;
    case "weekdays": return weekday(day) % 6 !== 0;
    case "weekly": return daysBetween(r.date, day) % 7 === 0;
    case "monthly": return day === addMonths(r.date, months);
    case "yearly": return months % 12 === 0 && day === addMonths(r.date, months);
  }
}

/** The next time it rings, as local "YYYY-MM-DDTHH:MM", or null when a one-off is over. */
export function nextRing(r: Reminder): string | null {
  const from = r.last.slice(0, 10) > r.date ? r.last.slice(0, 10) : r.date;
  for (let i = 0; i <= 367; i++) {
    const at = `${addDays(from, i)}T${r.time}`;
    if (at > r.last && occursOn(r, at.slice(0, 10))) return at;
    if (r.repeat === "none") break;
  }
  return null;
}

/** Several missed occurrences count as one. A reminder for a finished task stays quiet. */
export function isDueNow(state: State, r: Reminder, now: Date): boolean {
  if (r.taskId && state.tasks.find((t) => t.id === r.taskId)?.status === "done") return false;
  if (r.snoozed && new Date(r.snoozed) <= now) return true;
  const next = nextRing(r);
  return next !== null && next <= stampOf(now, state.settings.timeZone);
}

export const waitingReminders = (state: State) =>
  state.reminders.filter((r) => r.waiting && state.tasks.find((t) => t.id === r.taskId)?.status !== "done");
