import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, dayOf, relativeDay, weekStart } from "../lib/dates.ts";
import { newHabit, newReward, newTask, starterState } from "../lib/defaults.ts";
import { type Action, coinsEarnedOn, daySummary, habitsDue, habitStats, minimumDone, openToday, progression, reduce, xpForLevel } from "../lib/engine.ts";
import { sampleState } from "../lib/sample.ts";
import { parseState } from "../lib/validate.ts";

const now = new Date("2026-03-11T12:00:00Z"); // a Wednesday
const today = "2026-03-11";
const start = () => starterState(new Date("2026-02-01T12:00:00Z"), { timeZone: "UTC" });
const run = (state = start(), ...actions: Action[]) => actions.reduce((s, a) => reduce(s, a, now), state);
const S = start().settings;

test("levels follow 100 × current level", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(xpForLevel), [0, 100, 300, 600, 1000, 1500]);
});

test("a task pays once, even if undone, edited or repeated", () => {
  const task = newTask(S, { id: "t", title: "Call" });
  let s = run(undefined, { type: "task/save", task }, { type: "task/status", id: "t", status: "done" });
  const paid = progression(s);
  assert.equal(paid.xp, 10 + 50); // task + "first task" milestone
  s = run(s,
    { type: "task/status", id: "t", status: "done" },
    { type: "task/save", task: { ...task, xp: 500 } },
    { type: "task/status", id: "t", status: "todo" },
    { type: "task/status", id: "t", status: "done" });
  assert.deepEqual(progression(s), paid);
  assert.equal(s.tasks[0].status, "done");
});

test("saving a stale form cannot change status", () => {
  const task = newTask(S, { id: "t", title: "Call" });
  const s = run(undefined, { type: "task/save", task }, { type: "task/status", id: "t", status: "done" }, { type: "task/save", task });
  assert.equal(s.tasks[0].status, "done");
});

test("a habit pays once per date; undo keeps points", () => {
  const toggle: Action = { type: "habit/toggle", id: "teeth", date: today };
  let s = run(undefined, toggle);
  const { xp } = progression(s);
  s = run(s, toggle);
  assert.equal(s.habitLogs.length, 0);
  s = run(s, toggle);
  assert.equal(progression(s).xp, xp);
});

test("future and unscheduled habit dates are refused", () => {
  const habit = newHabit(S, { id: "gym", name: "Gym", frequency: "weekdays", days: [1], createdAt: "2026-02-01T12:00:00Z" });
  const s = run(undefined, { type: "habit/save", habit },
    { type: "habit/toggle", id: "gym", date: today },
    { type: "habit/toggle", id: "teeth", date: addDays(today, 1) },
    { type: "habit/toggle", id: "teeth", date: "2026-01-01" });
  assert.equal(s.habitLogs.length, 0);
});

test("a weekly habit is due until done, then rests until next week", () => {
  const habit = newHabit(S, { id: "w", name: "Laundry", frequency: "weekly", createdAt: "2026-02-01T12:00:00Z" });
  const s = run(undefined, { type: "habit/save", habit }, { type: "habit/toggle", id: "w", date: "2026-03-10" });
  const due = (d: string) => habitsDue(s, d).some((h) => h.id === "w");
  assert.deepEqual([due("2026-03-09"), due("2026-03-10"), due(today), due("2026-03-16")], [false, true, false, true]);
});

test("the coin cap limits coins but never XP", () => {
  let s = run(undefined, { type: "settings/set", settings: { coinCap: 7 } });
  for (const id of ["a", "b", "c"]) {
    s = run(s, { type: "task/save", task: newTask(S, { id, title: id }) }, { type: "task/status", id, status: "done" });
  }
  assert.equal(coinsEarnedOn(s, today), 7);
  assert.equal(s.ledger.filter((e) => e.type === "task").reduce((n, e) => n + e.xp, 0), 30);
});

test("redeeming needs an active reward and enough coins, and leaves XP alone", () => {
  const reward = newReward({ id: "r", name: "Tea", cost: 20 });
  let s = run(undefined, { type: "reward/save", reward }, { type: "reward/redeem", id: "r", redemptionId: "1" });
  assert.equal(progression(s).coins, 0);
  s = run(s, { type: "habit/toggle", id: "teeth", date: today }); // 2 + 25 coins
  const before = progression(s);
  s = run(s, { type: "reward/redeem", id: "r", redemptionId: "2" }, { type: "reward/redeem", id: "r", redemptionId: "3" });
  assert.equal(progression(s).coins, before.coins - 20);
  assert.equal(progression(s).xp, before.xp);
  assert.equal(run(s, { type: "reward/delete", id: "r" }).rewards.some((r) => r.id === "r"), true);
});

test("negative values are clamped", () => {
  const s = run(undefined, { type: "task/save", task: newTask(S, { id: "t", title: "x", xp: -5, coins: NaN }) },
    { type: "reward/save", reward: newReward({ id: "r", name: "x", cost: -9 }) });
  assert.deepEqual([s.tasks[0].xp, s.tasks[0].coins, s.rewards.at(-1)!.cost], [0, 0, 1]);
});

test("a linked daily-minimum item and its habit are one thing", () => {
  const s = run(undefined, { type: "minimum/toggle", id: "min-hygiene", date: today }, { type: "minimum/toggle", id: "min-one", date: today });
  assert.equal(s.habitLogs.length, 1);
  assert.ok(s.minimum.filter((m) => minimumDone(s, m, today)).length === 2);
});

test("restarting the day unschedules open tasks and keeps finished ones", () => {
  const s = run(undefined,
    { type: "task/save", task: newTask(S, { id: "a", title: "a", due: "2026-03-01" }) },
    { type: "task/save", task: newTask(S, { id: "b", title: "b", due: today }) },
    { type: "task/status", id: "b", status: "done" }, { type: "day/restart" });
  assert.equal(openToday(s, today).length, 0);
  assert.equal(daySummary(s, today).tasksDone, 1);
});

test("today being open does not end a streak", () => {
  const s = run(undefined, ...["2026-03-08", "2026-03-09", "2026-03-10"].map((date): Action => ({ type: "habit/toggle", id: "teeth", date })));
  assert.equal(habitStats(s, s.habits[0], today).streak, 3);
});

test("dates respect the time zone", () => {
  assert.equal(dayOf(new Date("2026-03-11T20:00:00Z"), "Asia/Kolkata"), "2026-03-12");
  assert.equal(weekStart("2026-03-15"), "2026-03-09");
  assert.equal(relativeDay("2026-03-12", today), "Tomorrow");
});

test("sample data is consistent at any time of day and survives a round trip", () => {
  for (const at of ["2026-03-11T00:01:00Z", "2026-03-11T12:00:00Z", "2026-03-11T23:59:00Z"]) {
    const s = sampleState(new Date(at), { timeZone: "UTC" });
    assert.equal(new Set(s.ledger.map((e) => e.key)).size, s.ledger.length);
    assert.ok(progression(s).coins >= 0);
    assert.equal(daySummary(s, today).tasksDone, 2);
    assert.equal(daySummary(s, today).habitsDone, 3);
    assert.ok(s.ledger.every((e) => e.at <= at.replace("Z", ".999Z")));
    assert.deepEqual(parseState(JSON.parse(JSON.stringify(s))), s);
  }
});

test("damaged or foreign files are rejected", () => {
  assert.equal(parseState(null), null);
  assert.equal(parseState({ version: 1 }), null);
  const bad = structuredClone(start()) as any;
  bad.tasks = [{ id: "x", title: 5 }];
  assert.equal(parseState(bad), null);
});
