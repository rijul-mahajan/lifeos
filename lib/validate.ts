import { isDay } from "./dates.ts";
import { LIFE_CATEGORIES, starterState } from "./defaults.ts";
import type { State } from "./types.ts";

type Shape = (v: unknown) => boolean;

const str: Shape = (v) => typeof v === "string";
const bool: Shape = (v) => typeof v === "boolean";
const int: Shape = (v) => Number.isInteger(v);
const natural: Shape = (v) => Number.isInteger(v) && (v as number) >= 0;
const day: Shape = (v) => typeof v === "string" && isDay(v);
const time: Shape = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));
const nullable = (s: Shape): Shape => (v) => v === null || s(v);
const oneOf = (...options: unknown[]): Shape => (v) => options.includes(v);
const list = (s: Shape): Shape => (v) => Array.isArray(v) && v.every(s);
const obj = (fields: Record<string, Shape>): Shape => (v) =>
  typeof v === "object" && v !== null && Object.entries(fields).every(([k, s]) => s((v as Record<string, unknown>)[k]));
const map = (s: Shape): Shape => (v) => typeof v === "object" && v !== null && Object.values(v).every(s);

const zone: Shape = (v) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: v as string });
    return str(v);
  } catch {
    return false;
  }
};

const clock: Shape = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const maybeClock: Shape = (v) => v === "" || clock(v);
const points = obj({ xp: natural, coins: natural });
const plan = obj({ cue: str, minimum: str, obstacle: str, fallback: str });
const scale = nullable(oneOf(1, 2, 3, 4, 5));

const state = obj({
  version: oneOf(2),
  sample: bool,
  settings: obj({
    name: str, timeZone: nullable(zone), theme: oneOf("dark", "light", "system"), showStreaks: bool, showThought: bool,
    taskTarget: natural, habitTarget: natural, coinCap: natural,
    points: obj({
      task: obj({ easy: points, moderate: points, difficult: points }),
      habit: obj({ small: points, moderate: points }),
      milestone: points,
    }),
  }),
  categories: list(obj({ id: str, name: str, color: natural })),
  tasks: list(obj({
    id: str, kind: oneOf("task", "assignment", "exam"), spaceId: nullable(str), title: str, description: str, category: nullable(str), priority: oneOf("low", "medium", "high"),
    difficulty: oneOf("easy", "moderate", "difficult"), status: oneOf("todo", "doing", "done"), due: nullable(day),
    xp: natural, coins: natural, subtasks: list(obj({ id: str, title: str, done: bool })), plan,
    createdAt: time, completedAt: nullable(time),
  })),
  habits: list(obj({
    id: str, name: str, description: str, category: nullable(str), frequency: oneOf("daily", "weekdays", "weekly"),
    days: list(oneOf(0, 1, 2, 3, 4, 5, 6)), size: oneOf("small", "moderate"), xp: natural, coins: natural, plan,
    active: bool, createdAt: time,
  })),
  habitLogs: list(obj({ habitId: str, date: day })),
  checkIns: list(obj({
    date: day, sleep: maybeClock, wake: maybeClock, energy: scale, mood: scale, meals: list(str), activity: nullable(bool),
    notes: str, wentWell: str, wentBadly: str, improve: str,
  })),
  rewards: list(obj({ id: str, name: str, description: str, cost: natural, category: str, active: bool, createdAt: time })),
  ledger: list(obj({
    key: str, type: oneOf("task", "habit", "milestone", "redemption"), sourceId: str, title: str,
    xp: natural, coins: int, at: time, date: day,
  })),
  spaces: list(obj({
    id: str, kind: oneOf("course", "application", "goal"), name: str, detail: str, link: str, color: natural, due: nullable(day),
    classes: list(obj({ day: oneOf(0, 1, 2, 3, 4, 5, 6), start: clock, end: clock, place: str })),
    stage: oneOf("saved", "applied", "interview", "offer", "closed"), stageSince: day, archived: bool, createdAt: time,
  })),
  notes: list(obj({ id: str, text: str, color: nullable(natural), pinned: bool, spaceId: nullable(str), createdAt: time, updatedAt: time })),
  reminders: list(obj({
    id: str, title: str, date: day, time: clock, repeat: oneOf("none", "daily", "weekdays", "weekly", "monthly", "yearly"),
    taskId: nullable(str), last: str, waiting: bool, snoozed: nullable(time),
  })),
  focus: list(obj({ id: str, at: time, date: day, minutes: natural, taskId: nullable(str), spaceId: nullable(str) })),
  minimum: list(obj({ id: str, label: str, habitId: nullable(str) })),
  minimumLogs: map(list(str)),
  gentleDay: nullable(day),
  lastSeen: nullable(day),
});

/** Brings a version 1 save or backup up to date. Only adds; nothing the user made is changed. */
function upgrade(value: unknown): unknown {
  const old = value as { version?: number; settings: object; categories: { id: string }[]; tasks: object[] } | null;
  if (old?.version !== 1 || !Array.isArray(old.categories) || !Array.isArray(old.tasks)) return value;
  return {
    ...old,
    version: 2,
    settings: { ...old.settings, showThought: true },
    categories: [...LIFE_CATEGORIES.filter((c) => !old.categories.some((x) => x?.id === c.id)), ...old.categories],
    tasks: old.tasks.map((t) => ({ ...t, kind: "task", spaceId: null })),
    spaces: [], notes: [], reminders: [], focus: [],
  };
}

/** Checks anything read from disk or an import. Returns null when it is not a complete LifeOS file. */
export function parseState(input: unknown): State | null {
  const value = upgrade(input);
  if (!state(value)) return null;
  const s = value as State;
  const unique = new Set(s.ledger.map((e) => e.key)).size === s.ledger.length;
  const balance = s.ledger.reduce((n, e) => n + e.coins, 0);
  if (!unique || balance < 0) return null;
  // Keep only known top-level fields.
  const known = Object.keys(starterState(new Date())) as (keyof State)[];
  return Object.fromEntries(known.map((k) => [k, s[k]])) as unknown as State;
}
