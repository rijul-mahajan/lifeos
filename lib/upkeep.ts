import { addDays, addMonths, daysBetween, formatDay } from "./dates.ts";
import type { Day, Unit, Upkeep } from "./types.ts";

export const UNITS: { value: Unit; one: string; many: string; days: number }[] = [
  { value: "day", one: "day", many: "days", days: 1 }, { value: "week", one: "week", many: "weeks", days: 7 },
  { value: "month", one: "month", many: "months", days: 30 }, { value: "year", one: "year", many: "years", days: 365 },
];
const unitOf = (u: Pick<Upkeep, "unit">) => UNITS.find((x) => x.value === u.unit);
export const cycleDays = (u: Pick<Upkeep, "unit" | "every">) => (unitOf(u)?.days ?? 0) * u.every;

export function everyLabel(u: Pick<Upkeep, "unit" | "every">) {
  const unit = unitOf(u);
  return !unit ? "Once" : u.every === 1 ? `Every ${unit.one}` : `Every ${u.every} ${unit.many}`;
}

const add = (day: Day, n: number, unit: Unit) =>
  unit === "month" ? addMonths(day, n) : unit === "year" ? addMonths(day, n * 12) : addDays(day, unit === "week" ? n * 7 : n);

/**
 * When it comes round after being done on `done`. A chore counts from that day. A bill or birthday keeps its own dates,
 * one at a time, so an unpaid month is never skipped. Null when it was only once.
 */
export function nextDue(u: Upkeep, done: Day): Day | null {
  if (u.unit === "once") return null;
  if (!u.fixed) return add(done, u.every, u.unit);
  // Counted from the first date, so the 31st comes back after a short month.
  for (let k = 1; ; k++) {
    const at = add(u.start, k * u.every, u.unit);
    if (at > u.due) return at;
  }
}

/** Upkeep that belongs to a person or a goal has a fixed id, so every device means the same one. */
export const isTalk = (u: Upkeep) => u.id.endsWith(":talk");
export const isPay = (u: Upkeep) => u.id.endsWith(":pay");

/** What the button for having done it says. */
export const doneLabel = (u: Upkeep) => (isTalk(u) ? "Talked" : u.amount > 0 && !isPay(u) ? "Paid" : "Done");

/** "3 weeks ago", "in 2 months". */
export function inWords(day: Day, today: Day) {
  const n = daysBetween(today, day), far = Math.abs(n);
  if (far <= 1) return n === 0 ? "today" : n < 0 ? "yesterday" : "tomorrow";
  const [count, unit] = far < 14 ? [far, "day"] : far < 60 ? [Math.round(far / 7), "week"] : far < 700 ? [Math.round(far / 30.4), "month"] : [Math.round(far / 365), "year"];
  const text = `${count} ${unit}${count === 1 ? "" : "s"}`;
  return n < 0 ? `${text} ago` : `in ${text}`;
}

/** Why it's showing, in a few words. */
export const upkeepNote = (u: Upkeep, today: Day) =>
  u.fixed || u.unit === "once"
    ? u.due < today ? `Was due ${inWords(u.due, today)}` : `${formatDay(u.due, { month: "short", day: "numeric" })}, ${inWords(u.due, today)}`
    : `${everyLabel(u)}${u.last ? `, last ${inWords(u.last, today)}` : ""}`;
