import type { Day } from "./types.ts";

export function dayOf(at: Date, timeZone: string | null): Day {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timeZone ?? undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Minutes since local midnight. */
export function minutesOf(at: Date, timeZone: string | null): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timeZone ?? undefined,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return get("hour") * 60 + get("minute");
}

// Day strings are handled as UTC midnights so arithmetic never meets daylight saving.
const utc = (day: Day) => new Date(`${day}T00:00:00Z`);

export function addDays(day: Day, n: number): Day {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Same date `n` months on. The 31st becomes the last day of a shorter month. */
export function addMonths(day: Day, n: number): Day {
  const d = utc(day);
  const date = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n + 1, 0);
  d.setUTCDate(Math.min(date, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

/** Local wall-clock time as "YYYY-MM-DDTHH:MM", which sorts and compares as text. */
export function stampOf(at: Date, timeZone: string | null): string {
  const m = minutesOf(at, timeZone);
  return `${dayOf(at, timeZone)}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export const weekday = (day: Day) => utc(day).getUTCDay();
export const daysBetween = (from: Day, to: Day) => Math.round((+utc(to) - +utc(from)) / 864e5);
/** Weeks start on Monday. */
export const weekStart = (day: Day) => addDays(day, -((weekday(day) + 6) % 7));
export const range = (start: Day, count: number) =>
  Array.from({ length: count }, (_, i) => addDays(start, i));

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(utc(day));
}

export function relativeDay(day: Day, today: Day): string {
  const n = daysBetween(today, day);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return formatDay(day, { weekday: "long" });
  return formatDay(day, { month: "short", day: "numeric" });
}

/** "14:30" as "2:30 PM". */
export const formatClock = (time: string) => formatTime(`2024-01-01T${time}:00Z`, "UTC");

export const formatMinutes = (n: number) => (n < 60 ? `${n}m` : `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ""}`);

export const formatTime = (at: string, timeZone: string | null) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone ?? undefined,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(at));
