import { isDay } from "./dates.ts";
import type { State } from "./types.ts";

/**
 * The app keeps one State; the database keeps rows. This turns one into the other, finds what changed between two
 * versions, and combines changes made on two devices. Nothing here talks to a network, so all of it can be tested.
 */

export type Row = Record<string, unknown>;
/** Table name, then row key, then the row. Insertion order is list order. */
export type Rows = Record<Table, Map<string, Row>>;

// Parents before children. Column names are these fields in snake_case; see supabase/schema.sql.
const TABLES = {
  profiles: { key: [], fields: ["settings", "gentleDay", "lastSeen"] },
  categories: { from: "categories", key: ["id"], fields: ["id", "name", "color", "area"] },
  spaces: { from: "spaces", key: ["id"], fields: ["id", "kind", "area", "name", "detail", "link", "color", "due", "classes", "stage", "stageSince", "archived", "createdAt"] },
  tasks: {
    from: "tasks", key: ["id"], links: { spaceId: "spaces", category: "categories" },
    fields: ["id", "kind", "spaceId", "title", "description", "category", "priority", "difficulty", "status", "due", "xp", "coins", "subtasks", "plan", "createdAt", "completedAt"],
  },
  habits: {
    from: "habits", key: ["id"], links: { category: "categories" },
    fields: ["id", "name", "description", "category", "frequency", "days", "size", "xp", "coins", "plan", "active", "createdAt"],
  },
  habit_logs: { from: "habitLogs", key: ["habitId", "date"], needs: { habitId: "habits" }, fields: ["habitId", "date"] },
  check_ins: { from: "checkIns", key: ["date"], fields: ["date", "sleep", "wake", "energy", "mood", "meals", "activity", "notes", "wentWell", "wentBadly", "improve"] },
  rewards: { from: "rewards", key: ["id"], fields: ["id", "name", "description", "cost", "category", "active", "createdAt"] },
  ledger: { from: "ledger", key: ["key"], fields: ["key", "type", "sourceId", "title", "xp", "coins", "at", "date"] },
  notes: { from: "notes", key: ["id"], links: { spaceId: "spaces" }, fields: ["id", "text", "color", "pinned", "spaceId", "createdAt", "updatedAt"] },
  reminders: { from: "reminders", key: ["id"], needs: { taskId: "tasks" }, fields: ["id", "title", "date", "time", "repeat", "taskId", "last", "waiting", "snoozed"] },
  upkeep: { from: "upkeep", key: ["id"], needs: { spaceId: "spaces" }, fields: ["id", "area", "title", "every", "unit", "fixed", "start", "due", "last", "lead", "amount", "spaceId", "createdAt"] },
  records: { from: "records", key: ["id"], links: { spaceId: "spaces" }, fields: ["id", "area", "kind", "date", "amount", "label", "group", "spaceId", "createdAt"] },
  focus_sessions: { from: "focus", key: ["id"], links: { taskId: "tasks", spaceId: "spaces" }, fields: ["id", "at", "date", "minutes", "taskId", "spaceId"] },
  minimum_items: { from: "minimum", key: ["id"], links: { habitId: "habits" }, fields: ["id", "label", "habitId"] },
  minimum_logs: { key: ["itemId", "date"], needs: { itemId: "minimum_items" }, fields: ["itemId", "date"] },
} as const satisfies Record<string, Spec>;

type Table = keyof typeof TABLES;
/** `links` are cleared when what they point at is gone; rows that `needs` something go with it. Same as the database. */
type Spec = { from?: keyof State; key: string[]; fields: string[]; links?: Record<string, string>; needs?: Record<string, string> };
type Readonlys<T> = { readonly [K in keyof T]: T[K] extends string[] ? readonly string[] : T[K] };
const SPECS = Object.entries(TABLES) as unknown as [Table, Readonlys<Spec>][];

/** Moments. The database writes them its own way, so both sides are brought to the same form. */
const MOMENTS = new Set(["createdAt", "completedAt", "updatedAt", "at", "snoozed"]);
const snake = (field: string) => field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
/** Characters Postgres can't store, such as half an emoji. One of them would block every save after it. */
const clean = (value: unknown): unknown =>
  typeof value === "string" ? value.replace(/[\0\p{Surrogate}]/gu, "")
    : Array.isArray(value) ? value.map(clean)
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]))
    : value;

const keyOf = (spec: Readonlys<Spec>, row: Row) => spec.key.map((k) => row[k]).join("|");

/** Drops links to things that no longer exist, so a merge or an odd backup can never be refused by the database. */
function tidy(rows: Rows): Rows {
  for (const [table, { links = {}, needs = {} }] of SPECS) {
    for (const [key, row] of rows[table]) {
      if (Object.entries(needs).some(([field, to]) => row[field] !== null && !rows[to as Table].has(row[field] as string))) rows[table].delete(key);
      for (const [field, to] of Object.entries(links)) {
        if (row[field] !== null && !rows[to as Table].has(row[field] as string)) rows[table].set(key, { ...rows[table].get(key), [field]: null });
      }
    }
  }
  return rows;
}

const collect = (read: (table: Table, spec: Readonlys<Spec>) => Row[]): Rows =>
  tidy(Object.fromEntries(SPECS.map(([table, spec]) => [table, new Map(read(table, spec).map((source) => {
    const row = Object.fromEntries(spec.fields.map((f) => {
      const value = source[f] ?? null;
      return [f, MOMENTS.has(f) && value !== null ? new Date(value as string).toISOString() : clean(value)];
    }));
    return [keyOf(spec, row), row];
  }))])) as Rows);

export const toRows = (state: State): Rows =>
  collect((table, spec) =>
    table === "profiles" ? [state as unknown as Row]
      : table === "minimum_logs" ? Object.entries(state.minimumLogs).filter(([date]) => isDay(date)).flatMap(([date, ids]) => ids.map((itemId) => ({ itemId, date })))
      : (state[spec.from!] as Row[]));

/** Reads what `load_state` returns. */
export const fromServer = (data: Record<string, Row[]>): Rows =>
  collect((table, spec) => (data[table] ?? []).map((r) => Object.fromEntries(spec.fields.map((f) => [f, r[snake(f)]]))));

/** Not checked yet: pass the result through parseState. */
export function toState(rows: Rows): unknown {
  const minimumLogs: State["minimumLogs"] = {};
  for (const { itemId, date } of rows.minimum_logs.values()) (minimumLogs[date as string] ??= []).push(itemId as string);
  return {
    version: 2, ...rows.profiles.get(""), minimumLogs,
    ...Object.fromEntries(SPECS.flatMap(([table, { from }]) => (from ? [[from, [...rows[table].values()]]] : []))),
  };
}

/** The same whatever order the keys are in, because the database doesn't keep it. */
const text = (value: unknown) =>
  JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const same = (a: unknown, b: unknown) => a === b || text(a) === text(b);

export const noRows = () => Object.fromEntries(SPECS.map(([table]) => [table, new Map()])) as unknown as Rows;

/** What to send so the database goes from `before` to `after`. Null when nothing changed. */
export function changes(before: Rows, after: Rows) {
  const upsert: Record<string, Row[]> = {}, remove: Record<string, Row[]> = {};
  const columns = (row: Row, fields: readonly string[]) => Object.fromEntries(fields.map((f) => [snake(f), row[f]]));
  for (const [table, spec] of SPECS) {
    const changed = [...after[table]].filter(([key, row]) => !same(before[table].get(key), row));
    const gone = [...before[table]].filter(([key]) => !after[table].has(key));
    if (changed.length) upsert[table] = changed.map(([, row]) => columns(row, spec.fields));
    if (gone.length) remove[table] = gone.map(([, row]) => columns(row, spec.key));
  }
  return Object.keys(upsert).length || Object.keys(remove).length ? { p_upsert: upsert, p_delete: remove } : null;
}

const mergeFields = (base: Row | undefined, theirs: Row, mine: Row): Row =>
  Object.fromEntries(Object.keys({ ...theirs, ...mine }).map((f) => [
    f,
    f === "settings" ? mergeFields(base?.[f] as Row, theirs[f] as Row, mine[f] as Row)
      : same(base?.[f], mine[f]) ? theirs[f] : mine[f],
  ]));

/**
 * Puts the changes made here since `base` on top of what another device saved. Different fields of one task both
 * survive. For the same field, the change made here wins. Something edited here is kept even if it was deleted there.
 */
export function merge(base: Rows, theirs: Rows, mine: Rows): Rows {
  const merged = noRows();
  for (const [table] of SPECS) {
    for (const [key, row] of theirs[table]) {
      const local = mine[table].get(key), before = base[table].get(key);
      if (!local) { if (!before) merged[table].set(key, row); continue; } // Deleted here, unless it's new there.
      // Points are paid once, by whichever device got there first.
      merged[table].set(key, table === "ledger" ? row : mergeFields(before, row, local));
    }
    for (const [key, row] of mine[table]) {
      if (theirs[table].has(key)) continue;
      const before = base[table].get(key);
      if (!before || (table !== "ledger" && !same(before, row))) merged[table].set(key, row); // New or edited here.
    }
  }
  // Two devices may have spent the same coins. The purchase that hasn't reached the account yet is undone.
  let balance = [...merged.ledger.values()].reduce((sum, e) => sum + (e.coins as number), 0);
  for (const [key, entry] of [...merged.ledger].reverse()) {
    if (balance >= 0) break;
    if (entry.type !== "redemption" || theirs.ledger.has(key)) continue;
    merged.ledger.delete(key);
    balance -= entry.coins as number;
  }
  return tidy(merged);
}
