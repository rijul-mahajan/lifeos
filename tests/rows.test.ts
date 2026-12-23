import assert from "node:assert/strict";
import { test } from "node:test";
import { newNote, newTask, starterState } from "../lib/defaults.ts";
import { type Action, progression, reduce } from "../lib/engine.ts";
import { changes, fromServer, merge, noRows, type Row, toRows, toState } from "../lib/rows.ts";
import type { State } from "../lib/types.ts";
import { parseState } from "../lib/validate.ts";
import { sampleState } from "./sample.ts";

const now = new Date("2026-05-06T12:00:00Z");
const run = (state: State, ...actions: Action[]) => actions.reduce((s, a) => reduce(s, a, now), state);
const merged = (base: State, theirs: State, mine: State) => {
  const state = parseState(toState(merge(toRows(base), toRows(theirs), toRows(mine))));
  assert(state, "a merge must always give a valid state");
  return state;
};
/** What the database would hand back after saving these rows, in its own spelling. */
const throughServer = (state: State) => {
  const sent = changes(noRows(), toRows(state))!.p_upsert;
  const moments = ["created_at", "completed_at", "updated_at", "at", "snoozed"];
  return fromServer(Object.fromEntries(Object.entries(sent).map(([table, rows]) => [table, rows.map((r) =>
    Object.fromEntries(Object.entries(r).reverse().map(([k, v]) => [k, moments.includes(k) && v ? String(v).replace("Z", "000+00:00") : v])) as Row)])));
};

test("everything survives the trip to the database and back", () => {
  const state = sampleState(now);
  const back = throughServer(state);
  assert.equal(changes(toRows(state), back), null);
  const { minimumLogs, ...rest } = parseState(toState(back))!;
  const { minimumLogs: logs, ...before } = state;
  assert.deepEqual(rest, before);
  for (const [day, ids] of Object.entries(logs)) assert.deepEqual(minimumLogs[day] ?? [], ids);
});

test("only what changed is sent", () => {
  const before = run(starterState(now), { type: "task/save", task: newTask(starterState(now).settings, { id: "a", title: "A" }) });
  const after = run(before, { type: "note/save", note: newNote({ id: "n", text: "Hi" }) }, { type: "task/delete", id: "a" });
  const sent = changes(toRows(before), toRows(after))!;
  assert.deepEqual(Object.keys(sent.p_upsert), ["notes"]);
  assert.deepEqual(sent.p_delete, { tasks: [{ id: "a" }] });
});

test("changes on two devices both survive, even in one task", () => {
  const base = run(starterState(now), { type: "task/save", task: newTask(starterState(now).settings, { id: "a", title: "A" }) });
  const task = base.tasks[0];
  const theirs = run(base, { type: "task/save", task: { ...task, title: "Renamed" } }, { type: "settings/set", settings: { name: "Sam" } });
  const mine = run(base, { type: "task/save", task: { ...task, priority: "high" } }, { type: "settings/set", settings: { taskTarget: 9 } });
  const both = merged(base, theirs, mine);
  assert.deepEqual([both.tasks[0].title, both.tasks[0].priority], ["Renamed", "high"]);
  assert.deepEqual([both.settings.name, both.settings.taskTarget], ["Sam", 9]);
});

test("the same habit done on two devices pays once", () => {
  const base = starterState(now);
  const theirs = reduce(base, { type: "habit/toggle", id: "teeth", date: "2026-05-06" }, now);
  const mine = reduce(base, { type: "habit/toggle", id: "teeth", date: "2026-05-06" }, new Date(+now + 60_000));
  assert.deepEqual(progression(merged(base, theirs, mine)), progression(theirs));
});

test("the same coins can't be spent on two devices", () => {
  let base = starterState(now);
  base = { ...base, ledger: [{ key: "task:x", type: "task", sourceId: "x", title: "X", xp: 10, coins: 70, at: now.toISOString(), date: "2026-05-06" }] };
  const theirs = run(base, { type: "reward/redeem", id: "movie", redemptionId: "1" });
  const mine = run(base, { type: "reward/redeem", id: "movie", redemptionId: "2" });
  const both = merged(base, theirs, mine);
  assert.equal(progression(both).coins, progression(theirs).coins); // Paid for once.
  assert(both.ledger.some((e) => e.key === "redemption:1"));
});

test("deleting wins over leaving alone, and editing wins over deleting", () => {
  const settings = starterState(now).settings;
  const base = run(starterState(now), ...["a", "b"].map((id): Action => ({ type: "task/save", task: newTask(settings, { id, title: id }) })));
  const theirs = run(base, { type: "task/delete", id: "a" }, { type: "task/delete", id: "b" });
  const mine = run(base, { type: "task/save", task: { ...base.tasks[1], title: "still needed" } });
  assert.deepEqual(merged(base, theirs, mine).tasks.map((t) => t.title), ["still needed"]);
  assert.deepEqual(merged(base, mine, theirs).tasks.map((t) => t.title), []); // Deleted here, on purpose.
});

test("links to deleted things and unstorable characters are cleaned up", () => {
  const state = starterState(now);
  const odd = { ...state,
    tasks: [newTask(state.settings, { id: "a", title: "half \ud83d emoji\0", spaceId: "gone", category: "gone" })],
    habitLogs: [{ habitId: "gone", date: "2026-05-06" }], minimumLogs: { "2026-05-06": ["gone", "min-one"], nonsense: ["min-one"] },
  };
  const rows = toRows(odd);
  const [task] = rows.tasks.values();
  assert.deepEqual([task.title, task.spaceId, task.category], ["half  emoji", null, null]);
  assert.equal(rows.habit_logs.size, 0);
  assert.deepEqual([...rows.minimum_logs.keys()], ["min-one|2026-05-06"]);
});
