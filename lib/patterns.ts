import { sleepHours } from "./areas.ts";
import { dayOf, formatMinutes } from "./dates.ts";
import type { CheckIn, Day, RecordKind, State } from "./types.ts";

/** Two kinds of day, and how one answer differs between them. Things that go together, never a claim about why. */
export type Pattern = { id: string; about: "Energy" | "Mood"; yes: { label: string; average: number; days: number }; no: { label: string; average: number; days: number }; strength: number };

/** Fewer days than this of either kind says nothing. */
const EACH = 5;
export const ENOUGH = 14;
/** How far apart the averages must be. Tried on random answers: 3.5 is wrong for about 3 in 100 people after a month, 3 for 8. */
const GAP = 0.5, SURE = 3.5;

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const spread = (v: number[], m = mean(v)) => v.reduce((n, x) => n + (x - m) ** 2, 0) / (v.length - 1);

/** Answered days before today, since today isn't over. */
export const answered = (state: State, today: Day) => state.checkIns.filter((c) => c.date < today && (c.energy !== null || c.mood !== null));

export function patterns(state: State, today: Day): Pattern[] {
  const days = answered(state, today);
  if (days.length < ENOUGH) return [];
  const { sleepTarget, timeZone } = state.settings, enough = sleepTarget || 7;
  /** Days with a record of this kind. Unknown before the first one, when it wasn't being written down. */
  const recorded = (kind: RecordKind) => {
    const on = new Set(state.records.filter((r) => r.kind === kind).map((r) => r.date)), first = [...on].sort()[0];
    return (c: CheckIn) => (first && c.date >= first ? on.has(c.date) : null);
  };
  const workout = recorded("workout");
  const factors: { id: string; yes: string; no: string; of: (c: CheckIn) => boolean | null }[] = [
    { id: "sleep", yes: `After ${formatMinutes(enough * 60)} of sleep or more`, no: "After less sleep", of: (c) => { const h = sleepHours(c); return h === null ? null : h >= enough; } },
    { id: "move", yes: "Days you moved", no: "Days you didn't", of: (c) => (c.activity || workout(c) ? true : c.activity) },
    { id: "talk", yes: "Days you talked to someone", no: "Other days", of: recorded("talk") },
    { id: "moment", yes: "Days with something fun", no: "Other days", of: recorded("moment") },
    ...state.habits.filter((h) => h.active).map((h) => {
      const on = new Set(state.habitLogs.filter((l) => l.habitId === h.id).map((l) => l.date)), since = dayOf(new Date(h.createdAt), timeZone);
      return { id: `habit:${h.id}`, yes: `Days with “${h.name}”`, no: "Days without", of: (c: CheckIn) => (c.date >= since ? on.has(c.date) : null) };
    }),
  ];
  const found = factors.flatMap((f) => (["Energy", "Mood"] as const).flatMap((about) => {
    const yes: number[] = [], no: number[] = [];
    for (const c of days) {
      const value = about === "Energy" ? c.energy : c.mood, kind = f.of(c);
      if (value !== null && kind !== null) (kind ? yes : no).push(value);
    }
    if (yes.length < EACH || no.length < EACH || yes.length + no.length < ENOUGH) return [];
    const gap = mean(yes) - mean(no);
    // Welch's t. The floor stops a few identical answers from looking like certainty.
    const strength = Math.abs(gap) / Math.max(0.15, Math.sqrt(spread(yes) / yes.length + spread(no) / no.length));
    if (Math.abs(gap) < GAP || strength < SURE) return [];
    return [{ id: `${f.id}:${about}`, about, yes: { label: f.yes, average: mean(yes), days: yes.length }, no: { label: f.no, average: mean(no), days: no.length }, strength }];
  }));
  return found.sort((a, b) => b.strength - a.strength).slice(0, 4);
}
