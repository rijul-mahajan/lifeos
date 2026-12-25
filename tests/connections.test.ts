import assert from "node:assert/strict";
import { test } from "node:test";
import { advise } from "../lib/advisor.ts";
import { addDays, range } from "../lib/dates.ts";
import { newCheckIn, newRecord, newSpace, newTask, starterState } from "../lib/defaults.ts";
import { capacity, loadOn, spread, tooFull } from "../lib/load.ts";
import { patterns } from "../lib/patterns.ts";
import { candidates, lookBack, reviewDue, slipped } from "../lib/review.ts";
import type { CheckIn, State, Task } from "../lib/types.ts";
import { parseState } from "../lib/validate.ts";

const now = new Date("2026-03-11T12:00:00Z"), today = "2026-03-11"; // A Wednesday.
const base = (): State => starterState(now, { timeZone: "UTC" });
let n = 0;
const task = (over: Partial<Task> = {}): Task => ({ ...newTask(base().settings, { id: `t${n++}`, title: "Thing", difficulty: "moderate", ...over }) });
const friday = "2026-03-13";
const many = (count: number, over: Partial<Task> = {}) => Array.from({ length: count }, () => task({ due: friday, ...over }));

test("a full day is noticed only when it's clearly more than usual", () => {
  const with_ = (tasks: Task[]) => ({ ...base(), tasks });
  assert.equal(capacity(base(), today), 8);
  assert.equal(tooFull(with_(many(5)), today), null); // 10 is within a quarter of the usual 8.
  const full = tooFull(with_(many(6)), today)!;
  assert.deepEqual([full.day, full.moves.map((m) => m.to)], [friday, ["2026-03-14", "2026-03-14"]]);
  assert.equal(tooFull(with_(many(3, { difficulty: "difficult" })), today), null); // Three things are never too many.
});

test("exams, assignments, important and started work are never moved, nor anything past its deadline", () => {
  const goal = newSpace("goal", { id: "g", name: "Goal", due: friday });
  const fixed = [...many(1, { kind: "exam" }), ...many(1, { kind: "assignment" }), ...many(2, { priority: "high" }), ...many(1, { status: "doing" }), ...many(1, { spaceId: "g" })];
  const free = task({ due: friday, priority: "low" });
  const state = { ...base(), spaces: [goal], tasks: [...fixed, free] };
  assert.deepEqual(tooFull(state, today)!.moves.map((m) => m.task.id), [free.id]);
  assert.equal(tooFull({ ...state, tasks: fixed }, today), null);
});

test("work left over from earlier days counts as today's, and a low day isn't told it's too full", () => {
  const state = { ...base(), tasks: many(6, { due: "2026-03-01" }) };
  assert(advise(state, today).some((a) => a.id === `busy:${today}` && a.title === "Today is too full"));
  const low = { ...state, checkIns: [{ ...newCheckIn(today), energy: 1 }] };
  assert.deepEqual(advise(low, today).filter((a) => a.id.startsWith("busy:") || a.id.startsWith("low:")).map((a) => a.id), [`low:${today}`]);
});

test("what's usual is learned from better days", () => {
  const done = range("2026-03-01", 8).flatMap((d) => Array.from({ length: 7 }, () => task({ status: "done", completedAt: `${d}T10:00:00Z` })));
  assert.equal(capacity({ ...base(), tasks: done }, today), 14);
  assert.equal(capacity({ ...base(), tasks: done.slice(0, 42) }, today), 8); // Six days is too few to go on.
});

test("spreading tasks fills days in turn, and uses the lightest when all are full", () => {
  const tasks = Array.from({ length: 5 }, () => task({ due: "2026-03-01" }));
  const plan = spread({ ...base(), tasks }, tasks, today);
  assert.deepEqual(plan.map((p) => p.to), ["2026-03-12", "2026-03-12", "2026-03-12", "2026-03-12", "2026-03-13"]);
  const busy = range("2026-03-12", 7).flatMap((d) => Array.from({ length: d === "2026-03-16" ? 4 : 5 }, () => task({ due: d })));
  const [one] = spread({ ...base(), tasks: [...busy, tasks[0]] }, [tasks[0]], today);
  assert.deepEqual([one.to, one.fits], ["2026-03-16", false]);
  assert.equal(loadOn({ ...base(), tasks: busy }, "2026-03-16", today), 8);
});

/* ---------- Patterns ---------- */

const days = (count: number, make: (i: number) => Partial<CheckIn>) => range(addDays(today, -count), count).map((date, i) => ({ ...newCheckIn(date), ...make(i) }));
const long = { sleep: "23:00", wake: "07:00" }, short = { sleep: "02:00", wake: "07:00" };

test("a clear difference is reported with its averages and day counts", () => {
  const [p, ...rest] = patterns({ ...base(), habits: [], checkIns: days(16, (i) => (i % 2 ? { ...long, energy: 4 } : { ...short, energy: 2 })) }, today);
  assert.deepEqual([p.id, p.yes.average, p.yes.days, p.no.average, p.no.days, rest.length], ["sleep:Energy", 4, 8, 2, 8, 0]);
});

test("too few days, a small difference, or a noisy one say nothing", () => {
  const found = (checkIns: CheckIn[]) => patterns({ ...base(), habits: [], checkIns }, today).length;
  assert.equal(found(days(13, (i) => (i % 2 ? { ...long, energy: 5 } : { ...short, energy: 1 }))), 0);
  assert.equal(found(days(20, (i) => (i < 4 ? { ...short, energy: 1 } : { ...long, energy: 5 }))), 0); // Only four short nights.
  assert.equal(found(days(40, (i) => ({ ...(i % 2 ? long : short), energy: i % 10 === 1 ? 4 : 3 }))), 0);
  assert.equal(found(days(16, (i) => ({ ...(i % 2 ? long : short), energy: [1, 2, 5, 4, 3, 1, 1, 5][i % 8] }))), 0);
});

test("random answers almost never look like a pattern", () => {
  let seed = 7, wrong = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let run = 0; run < 200; run++) {
    const checkIns = days(30, () => ({ ...(random() < 0.5 ? long : short), activity: random() < 0.5, energy: 1 + Math.floor(random() * 5), mood: 1 + Math.floor(random() * 5) }));
    if (patterns({ ...base(), habits: [], checkIns }, today).length) wrong++;
  }
  assert(wrong <= 8, `${wrong} of 200`);
});

test("days before something was written down aren't counted as days without it", () => {
  const checkIns = days(20, (i) => ({ mood: i < 10 ? 1 : 5 }));
  const records = range(addDays(today, -10), 10).map((d) => newRecord(d, { kind: "talk", area: "relationships", spaceId: "p" }));
  assert.equal(patterns({ ...base(), habits: [], checkIns, records }, today).length, 0);
});

/* ---------- Weekly review ---------- */

const used = (dates: string[]) => dates.map((date, i) => ({ key: `k${i}`, type: "task" as const, sourceId: "x", title: "x", xp: 1, coins: 0, at: `${date}T10:00:00Z`, date }));

test("a review is suggested on its day and the next, once, and never to a newcomer", () => {
  const sunday = "2026-03-15", state = { ...base(), ledger: used(["2026-03-11", "2026-03-12", "2026-03-13"]) };
  const set = (over: object) => ({ ...state, settings: { ...state.settings, ...over } });
  assert.deepEqual([14, 15, 16, 17].map((d) => reviewDue(state, `2026-03-${d}`)), [false, true, true, false]);
  assert.equal(reviewDue(set({ lastReview: sunday }), "2026-03-16"), false);
  assert.equal(reviewDue(set({ lastReview: "2026-03-08" }), sunday), true);
  assert.equal(reviewDue(set({ reviewDay: -1 }), sunday), false);
  assert.equal(reviewDue(set({ reviewDay: 3 }), "2026-03-18"), false); // Nothing done that week.
  assert.equal(reviewDue({ ...state, ledger: used(["2026-03-15"]) }, sunday), false);
});

test("looking back counts seven days and compares with the seven before", () => {
  const at = (d: string) => task({ status: "done", completedAt: `${d}T23:00:00Z` });
  const w = lookBack({ ...base(), tasks: [at("2026-03-11"), at("2026-03-05"), at("2026-03-04"), at("2026-02-26"), at("2026-02-25")] }, today);
  assert.deepEqual([w.from, w.tasks, w.before], ["2026-03-05", 2, 2]);
});

test("loose ends are only what's past its day, and goals' next steps come first", () => {
  const goal = newSpace("goal", { id: "g", name: "Goal" }), step = task({ spaceId: "g" }), loose = task({ priority: "high" }), late = task({ due: "2026-03-10" }), due = task({ due: today });
  const state = { ...base(), spaces: [goal], tasks: [loose, late, due, step] };
  assert.deepEqual(slipped(state, today).map((t) => t.id), [late.id]);
  assert.deepEqual(candidates(state, today).map((t) => t.id), [step.id, loose.id]);
});

test("a save from before the review still loads", () => {
  const old = JSON.parse(JSON.stringify(base()));
  delete old.settings.reviewDay; delete old.settings.lastReview;
  assert.equal(parseState(old)!.settings.reviewDay, 0);
});
