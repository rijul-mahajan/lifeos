import assert from "node:assert/strict";
import { test } from "node:test";
import { advise } from "../lib/advisor.ts";
import { activity, areaStatus, metrics, moneyMonth, sleepHours, spending, toAmount } from "../lib/areas.ts";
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
