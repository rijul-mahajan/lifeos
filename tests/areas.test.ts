import assert from "node:assert/strict";
import { test } from "node:test";
import { advise } from "../lib/advisor.ts";
import { activity, areaStatus, metrics, sleepHours } from "../lib/areas.ts";
import { bedtime, exercise, shortNights } from "../lib/health.ts";
import { afford, moneyMonth, potOf, potPlan, spending, toAmount, upkeepNow, usual } from "../lib/money.ts";
import { talksWith } from "../lib/people.ts";
import { deadlines } from "../lib/agenda.ts";
import { newCheckIn, newRecord, newSpace, newTask, newUpkeep, starterState } from "../lib/defaults.ts";
import { type Action, reduce } from "../lib/engine.ts";
import type { State, Upkeep } from "../lib/types.ts";
import { nextDue } from "../lib/upkeep.ts";
import { parseState } from "../lib/validate.ts";
import { sampleState } from "./sample.ts";

const now = new Date("2026-03-11T12:00:00Z"), today = "2026-03-11";
const start = () => starterState(now, { timeZone: "UTC" });
const run = (state: State, ...actions: Action[]) => actions.reduce((s, a) => reduce(s, a, now), state);
const save = (over: Partial<Upkeep>): Action => ({ type: "upkeep/save", upkeep: newUpkeep(today, { id: "u", title: "Thing", ...over }) });

test("chores count from when they were done, bills keep their date", () => {
  const chore = newUpkeep(today, { every: 2, unit: "week", due: "2026-03-01" });
  assert.equal(nextDue(chore, today), "2026-03-25");
  let bill = newUpkeep(today, { fixed: true, start: "2026-01-31", due: "2026-01-31" });
  const dates = [1, 2, 3].map(() => (bill = { ...bill, due: nextDue(bill, today)! }).due);
  assert.deepEqual(dates, ["2026-02-28", "2026-03-31", "2026-04-30"]); // Never skips a month, and the 31st comes back.
  assert.equal(nextDue(newUpkeep(today, { unit: "once" }), today), null);
  assert.equal(nextDue(newUpkeep(today, { unit: "year", fixed: true, start: "2028-02-29", due: "2028-02-29" }), today), "2029-02-28");
});

test("paying a bill records the spending, and undo takes both back", () => {
  const before = run(start(), save({ area: "money", fixed: true, start: "2026-02-01", due: "2026-02-01", amount: 900 }));
  const paid = run(before, { type: "upkeep/done", id: "u" });
  assert.equal(paid.upkeep[0].due, "2026-03-01");
  assert.equal(moneyMonth(paid, today).spent, 900);
  assert.equal(run(paid, { type: "upkeep/done", id: "u" }).records.length, 2); // Two missed months are two payments.
  const undone = run(paid, { type: "upkeep/undo", upkeep: before.upkeep[0] });
  assert.deepEqual([undone.upkeep, undone.records], [before.upkeep, before.records]);
});

test("something done once is finished, and undo brings it back", () => {
  const before = run(start(), save({ area: "admin", unit: "once" }));
  const done = run(before, { type: "upkeep/done", id: "u" });
  assert.equal(done.upkeep.length, 0);
  assert.equal(done.records[0].kind, "done");
  assert.deepEqual(run(done, { type: "upkeep/undo", upkeep: before.upkeep[0] }).upkeep, before.upkeep);
});

test("the budget sets bills aside, counting a weekly one each time", () => {
  const s = run(start(), { type: "settings/set", settings: { budget: 1000 } },
    save({ area: "money", unit: "week", fixed: true, start: "2026-03-12", due: "2026-03-12", amount: 50 }), // 12, 19 and 26 March
    { type: "record/save", record: newRecord(today, { amount: 200, group: "Food" }) }, { type: "record/save", record: newRecord("2026-02-28", { amount: 999 }) });
  const m = moneyMonth(s, today);
  assert.deepEqual([m.spent, m.bills, m.left, m.daysLeft], [200, 150, 650, 21]);
});

test("suggestions are ordered by what can't wait, and say what to do", () => {
  const s = run(start(), save({ id: "chore", area: "home", unit: "week", due: "2026-03-05" }), save({ id: "bill", area: "money", fixed: true, due: "2026-03-13", start: "2026-03-13", lead: 3 }),
    save({ id: "late", area: "money", fixed: true, due: "2026-03-09", start: "2026-03-09" }), save({ id: "far", area: "admin", unit: "once", due: "2026-06-01", lead: 30 }),
    { type: "space/save", space: newSpace("goal", { id: "g", name: "Learn to swim", createdAt: now.toISOString() }) });
  assert.deepEqual(advise(s, today).map((a) => a.id), ["upkeep:late", "upkeep:bill", "upkeep:chore", "step:g"]);
});

test("putting off, pausing and dealing with something all make it go away", () => {
  const s = run(start(), save({ area: "home" }));
  assert.equal(advise(s, today).length, 1);
  const hushed = run(s, { type: "advice/hush", id: "upkeep:u", until: "2026-03-12" });
  assert.equal(advise(hushed, today).length, 0);
  assert.equal(advise(hushed, "2026-03-12").length, 1);
  assert.equal(advise(run(s, { type: "settings/set", settings: { pausedAreas: ["home"] } }), today).length, 0);
  assert.equal(advise(run(s, { type: "upkeep/done", id: "u" }), today).length, 0);
});

test("a goal is nudged only when it has stalled, and a new area is never called neglected", () => {
  const goal = newSpace("goal", { id: "g", name: "Swim", createdAt: "2026-02-01T09:00:00Z" });
  const s = run(start(), { type: "space/save", space: goal }, { type: "task/save", task: newTask(start().settings, { id: "t", title: "Buy goggles", spaceId: "g" }) });
  assert.deepEqual(advise(s, today).map((a) => a.id), ["stalled:g"]);
  assert.deepEqual(advise(run(s, { type: "task/status", id: "t", status: "done" }), today).map((a) => a.id), ["step:g"]);
  assert.equal(advise(start(), "2027-01-01").length, 0);
});

test("an area used before and then left alone is noticed after three weeks", () => {
  const s = run(start(), { type: "record/save", record: newRecord("2026-02-18", { area: "leisure", kind: "moment", label: "Film" }) });
  assert.deepEqual(advise(s, today).map((a) => a.id), ["quiet:leisure"]);
  assert.equal(advise(s, "2026-03-10").length, 0);
  assert.equal(areaStatus(s, "leisure", today).kind, "quiet");
});

test("a short night suggests a lighter day, but only when there's something to lighten", () => {
  const night = run(start(), { type: "checkin/save", checkIn: { ...newCheckIn(today), sleep: "02:30", wake: "07:00" } });
  assert.equal(sleepHours(night.checkIns[0]), 4.5);
  assert.equal(sleepHours({ ...newCheckIn(today), sleep: "23:00", wake: "07:00" }), 8);
  assert.equal(advise(night, today).length, 0);
  assert.equal(advise(run(night, { type: "task/save", task: newTask(night.settings, { title: "A", due: today }) }), today)[0].action.type, "minimum");
});

test("deleting a person takes their reminders to talk, and keeps what happened", () => {
  const s = run(start(), { type: "space/save", space: newSpace("person", { id: "p", name: "Asha" }) }, save({ area: "relationships", spaceId: "p" }), { type: "upkeep/done", id: "u" }, { type: "space/delete", id: "p" });
  assert.equal(s.upkeep.length, 0);
  assert.equal(s.records[0].spaceId, null);
  assert.equal(activity(s, "relationships").length, 1);
});

test("amounts are read as people type them", () => {
  assert.deepEqual(["12.50", "4,5", "0", "-3", "abc", "", "1e3"].map(toAmount), [12.5, 4.5, null, null, null, null, 1000]);
  assert.deepEqual(spending("45 coffee with Asha"), { amount: 45, label: "coffee with Asha" });
  for (const text of ["coffee", "45", "2026-03-11 dentist", "3 "]) assert.equal(spending(text), null);
});

test("saves from before the areas load, with their categories sorted into them", () => {
  const { upkeep, records, ...old } = structuredClone(sampleState(now, { timeZone: "UTC" })) as any;
  for (const key of ["currency", "budget", "weightUnit", "pausedAreas", "hushed"]) delete old.settings[key];
  for (const c of old.categories) delete c.area;
  old.categories.push({ id: "mine", name: "Mine", color: 1 });
  old.spaces = old.spaces.filter((s: any) => s.kind !== "person");
  for (const s of old.spaces) delete s.area;
  const loaded = parseState(old)!;
  assert.ok(loaded);
  assert.deepEqual([loaded.upkeep, loaded.records, loaded.settings.budget], [[], [], 0]);
  assert.equal(loaded.categories.find((c) => c.id === "social")!.area, "relationships");
  assert.equal(loaded.categories.find((c) => c.id === "mine")!.area, "");
  assert.equal(parseState({ ...loaded, records: [{ ...newRecord(today), amount: -5 }] }), null);
});

test("every area has numbers to show, with and without data", () => {
  for (const s of [start(), sampleState(now, { timeZone: "UTC" })])
    for (const area of ["health", "mind", "career", "money", "relationships", "growth", "home", "goals", "leisure", "admin"] as const)
      for (const m of metrics(s, area, today)) assert.ok(m.value && !/NaN|undefined|null/.test(m.value), `${area} ${m.label} ${m.value}`);
});

test("bills and birthdays join the deadlines, chores don't", () => {
  const s = run(start(), save({ id: "bill", fixed: true, due: "2026-03-14" }), save({ id: "chore", due: "2026-03-14" }));
  assert.deepEqual(deadlines(s, today, 7).map((d) => d.key), ["bill"]);
});

/* ---------- Money goals, limits, sleep, exercise and conversations ---------- */

const goa = (over = {}, target = 1000, group = "save"): Action[] => [
  { type: "space/save", space: newSpace("goal", { id: "g", name: "Goa", area: "money", createdAt: now.toISOString(), ...over }) },
  { type: "record/save", record: newRecord(today, { id: "g:target", kind: "target", group, amount: target, spaceId: "g" }) },
];
const put = (id: string, amount: number, over = {}): Action => ({ type: "record/save", record: newRecord(today, { id, kind: "saved", amount, spaceId: "g", ...over }) });
const plan = (amount: number, due = "2026-03-20"): Action => save({ id: "g:pay", area: "money", title: "Put aside for Goa", fixed: true, amount, start: due, due, spaceId: "g" });
const pot = (s: State) => potOf(s, s.spaces.find((x) => x.id === "g")!)!;

test("money put aside counts towards the goal and leaves the budget, but earlier savings don't", () => {
  const s = run(start(), ...goa(), { type: "settings/set", settings: { budget: 500 } }, put("g:start", 300, { group: "start" }), put("a", 200), put("b", 50, { kind: "withdrawn" }));
  assert.deepEqual([pot(s).done, pot(s).left], [450, 550]);
  assert.deepEqual([moneyMonth(s, today).aside, moneyMonth(s, today).left, moneyMonth(s, today).spent], [150, 350, 0]);
});

test("the last payment is only what's left, then it rests until money is taken out", () => {
  let s = run(start(), ...goa(), put("a", 900), plan(400));
  assert.equal(moneyMonth(s, today).bills, 100);
  const before = s;
  s = run(s, { type: "upkeep/done", id: "g:pay" });
  assert.deepEqual([pot(s).left, s.records.at(-1)!.kind, s.records.at(-1)!.amount], [0, "saved", 100]);
  assert.equal(upkeepNow(s).length, 0);
  assert(advise(s, today).some((a) => a.id === "full:g"));
  assert.equal(upkeepNow(run(s, put("b", 50, { kind: "withdrawn" }))).length, 1);
  assert.equal(pot(run(s, { type: "upkeep/undo", upkeep: before.upkeep[0] })).left, 100);
});

test("a goal says what it takes, and when it won't make its date", () => {
  const dated = run(start(), ...goa({ due: "2026-06-15" }));
  assert.equal(potPlan(pot(dated), today).needed, 250); // 11 March, April, May and June.
  const slow = run(dated, plan(100));
  assert.deepEqual([potPlan(pot(slow), today).ends, potPlan(pot(slow), today).late], ["2026-12-20", true]);
  assert(advise(slow, today).some((a) => a.id === "late:g"));
  assert.equal(potPlan(pot(run(dated, plan(500))), today).late, false);
  assert.equal(potPlan(pot(run(start(), ...goa({ due: "2026-01-01" }))), today).needed, null);
});

test("deleting a goal keeps what was put aside and drops its amount and plan", () => {
  const s = run(start(), ...goa(), put("a", 200), plan(100), { type: "space/delete", id: "g" });
  assert.deepEqual([s.records.map((r) => [r.id, r.spaceId]), s.upkeep.length], [[["a", null]], 0]);
});

test("a limit speaks up before it's gone, and once the month is over only the month does", () => {
  const spend = (amount: number): Action => ({ type: "record/save", record: newRecord(today, { id: `x${amount}`, amount, label: "Food", group: "Food" }) });
  const base = run(start(), { type: "settings/set", settings: { limits: { Food: 100 } } });
  const ids = (s: State) => advise(s, today).map((a) => a.id);
  assert.deepEqual(ids(run(base, spend(60))), []);
  assert.deepEqual(ids(run(base, spend(80))), ["limit:near:Food:2026-03"]);
  assert.deepEqual(ids(run(base, spend(100))), ["limit:near:Food:2026-03"]);
  assert.deepEqual(ids(run(base, spend(101))), ["limit:over:Food:2026-03"]);
  assert.deepEqual(ids(run(base, spend(101), { type: "settings/set", settings: { budget: 90 } })), ["budget:over:2026-03"]);
});

test("can I afford it, up to the last coin", () => {
  const s = run(start(), { type: "settings/set", settings: { budget: 100 } });
  assert.deepEqual([afford(s, today, 100).fits, afford(s, today, 100.01).fits], [true, false]);
});

test("three short nights suggest a bedtime from the usual wake-up, even past midnight", () => {
  const night = (date: string, sleep: string, wake: string): Action => ({ type: "checkin/save", checkIn: { ...newCheckIn(date), sleep, wake } });
  const nights = (wake: string, sleep: string) => ["2026-03-08", "2026-03-09", "2026-03-10"].map((d) => night(d, sleep, wake));
  const base = run(start(), { type: "settings/set", settings: { sleepTarget: 8 } });
  const early = run(base, ...nights("07:00", "01:00"));
  assert.deepEqual(bedtime(early, today), { wake: "07:00", time: "23:00", remind: "2026-03-11T22:30" });
  assert(advise(early, today).some((a) => a.id === `sleep:${today}`));
  assert.equal(bedtime(run(base, ...nights("09:00", "03:00")), today)!.remind, "2026-03-12T00:30");
  assert(!shortNights(run(base, ...nights("07:00", "23:30")), today)); // Half an hour short is fine.
  assert(!shortNights(run(start(), ...nights("07:00", "03:00")), today)); // No target, no opinion.
});

test("exercise speaks up from Thursday, but never to someone worn out", () => {
  const base = run(start(), { type: "settings/set", settings: { exerciseTarget: 100 } });
  const says = (s: State, day: string) => advise(s, day).some((a) => a.id.startsWith("move:"));
  assert.deepEqual([says(base, "2026-03-11"), says(base, "2026-03-12"), says(base, "2026-03-15")], [false, true, true]);
  assert.equal(exercise(base, "2026-03-12").perDay, 25);
  assert(!says(reduce(base, { type: "checkin/save", checkIn: { ...newCheckIn("2026-03-12"), energy: 1 } }, new Date("2026-03-12T12:00:00Z")), "2026-03-12"));
});

test("what you talked about comes back when they're next due", () => {
  let s = run(start(), { type: "space/save", space: newSpace("person", { id: "p", name: "Asha" }) }, save({ id: "p:talk", area: "relationships", unit: "week", spaceId: "p", due: today }));
  s = run(s, { type: "upkeep/done", id: "p:talk", note: "Her exams" }, { type: "upkeep/done", id: "p:talk" });
  assert.deepEqual(talksWith(s, "p").map((r) => [r.kind, r.label]), [["talk", "Her exams"]]);
  assert.match(advise(s, "2026-03-18").find((a) => a.id === "upkeep:p:talk")!.reason, /Last time: Her exams/);
});

test("the usual ones are offered again, but not one-offs or bills", () => {
  const spend = (id: string, label: string, over = {}): Action => ({ type: "record/save", record: newRecord(today, { id, label, amount: 45, ...over }) });
  const s = run(start(), spend("1", "Coffee"), spend("2", "coffee"), spend("3", "Shoes"), spend("4", "Rent", { group: "Bills" }), spend("5", "Rent", { group: "Bills" }));
  assert.deepEqual(usual(s, "expense", today).map((r) => r.label), ["coffee"]);
});

test("a save from the first version of the areas still loads", () => {
  const old = JSON.parse(JSON.stringify(run(start(), save({ area: "home" }))));
  for (const k of ["limits", "exerciseTarget", "sleepTarget"]) delete old.settings[k];
  assert.deepEqual(parseState(old)!.settings.limits, {});
});
