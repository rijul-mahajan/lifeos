import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { HINTS, matches, TOPICS, TOUR } from "../lib/help.ts";
import { placeCard } from "../lib/place.ts";
import { addDays, addMonths, dayOf, isDay, relativeDay, weekStart } from "../lib/dates.ts";
import { newHabit, newNote, newReminder, newReward, newSpace, newTask, starterState } from "../lib/defaults.ts";
import { type Action, coinsEarnedOn, daySummary, habitsDue, habitStats, minimumDone, minimumItems, openToday, progression, reduce, xpForLevel } from "../lib/engine.ts";
import { agendaFor, deadlines, nextClass, revisionFor, tasksOn } from "../lib/agenda.ts";
import { SOUNDS, soundFor } from "../lib/sound.ts";
import { toCalendar } from "../lib/ics.ts";
import { nextRing, occursOn } from "../lib/reminders.ts";
import { sampleState } from "./sample.ts";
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

const at = (iso: string) => new Date(iso);

test("months clamp to their last day without drifting", () => {
  assert.deepEqual([1, 2, 3].map((n) => addMonths("2026-01-31", n)), ["2026-02-28", "2026-03-31", "2026-04-30"]);
  assert.equal(addMonths("2024-02-29", 12), "2025-02-28");
});

test("each repeat lands on the right days", () => {
  const on = (repeat: Parameters<typeof occursOn>[0]["repeat"], date: string, day: string) => occursOn({ repeat, date }, day);
  assert.deepEqual(["2026-03-13", "2026-03-14", "2026-03-16"].map((d) => on("weekdays", today, d)), [true, false, true]);
  assert.deepEqual(["2026-03-18", "2026-03-19"].map((d) => on("weekly", today, d)), [true, false]);
  assert.deepEqual(["2026-02-28", "2026-03-28", "2026-03-31"].map((d) => on("monthly", "2026-01-31", d)), [true, false, true]);
  assert.deepEqual(["2027-03-11", "2026-04-11"].map((d) => on("yearly", today, d)), [true, false]);
  assert.equal(on("daily", today, addDays(today, -1)), false);
});

test("a one-off reminder rings once, can be snoozed, then goes", () => {
  const save: Action = { type: "reminder/save", reminder: newReminder(today, { id: "r", title: "Call", date: today, time: "13:00" }) };
  let s = run(undefined, save);
  assert.equal(reduce(s, { type: "reminder/ring" }, at("2026-03-11T12:59:00Z")), s);
  s = reduce(s, { type: "reminder/ring" }, at("2026-03-11T13:00:10Z"));
  assert.equal(s.reminders[0].waiting, true);
  assert.equal(reduce(s, { type: "reminder/ring" }, at("2026-03-11T13:01:00Z")), s, "no second ring");
  s = reduce(s, { type: "reminder/snooze", id: "r", minutes: 10 }, at("2026-03-11T13:02:00Z"));
  assert.equal(reduce(s, { type: "reminder/done", id: "r" }, now), s, "a snoozed reminder is not dismissed");
  assert.equal(reduce(s, { type: "reminder/ring" }, at("2026-03-11T13:11:00Z")), s);
  s = reduce(s, { type: "reminder/ring" }, at("2026-03-11T13:12:00Z"));
  assert.equal(s.reminders[0].waiting, true);
  assert.equal(run(s, { type: "reminder/done", id: "r" }).reminders.length, 0);
});

test("a repeating reminder missed for days rings once and keeps going", () => {
  let s = run(undefined, { type: "reminder/save", reminder: newReminder(today, { id: "r", title: "Water", date: "2026-03-01", time: "09:00", repeat: "daily" }) });
  assert.equal(nextRing(s.reminders[0]), "2026-03-12T09:00", "saving never rings the past");
  s = reduce(s, { type: "reminder/ring" }, at("2026-03-15T20:00:00Z"));
  assert.equal(s.reminders[0].waiting, true);
  assert.equal(nextRing(s.reminders[0]), "2026-03-16T09:00");
});

test("reminders refuse the past, and stay quiet for finished or deleted tasks", () => {
  assert.equal(run(undefined, { type: "reminder/save", reminder: newReminder(today, { title: "x", date: today, time: "12:00" }) }).reminders.length, 0);
  const s = run(undefined, { type: "task/save", task: newTask(S, { id: "t", title: "Call" }) },
    { type: "reminder/save", reminder: newReminder(today, { title: "Call", date: today, time: "13:00", taskId: "t" }) });
  const done = run(s, { type: "task/status", id: "t", status: "done" });
  assert.equal(reduce(done, { type: "reminder/ring" }, at("2026-03-11T14:00:00Z")), done);
  assert.equal(run(s, { type: "task/delete", id: "t" }).reminders.length, 0);
});

test("deleting a course keeps its tasks and notes", () => {
  const s = run(undefined, { type: "space/save", space: newSpace("course", { id: "c", name: "Maths" }) },
    { type: "task/save", task: newTask(S, { id: "t", title: "Sheet 1", spaceId: "c" }) },
    { type: "note/save", note: newNote({ text: "Limits", spaceId: "c" }) }, { type: "space/delete", id: "c" });
  assert.deepEqual([s.spaces.length, s.tasks[0].spaceId, s.notes[0].spaceId], [0, null, null]);
});

test("an emptied note or journal page disappears", () => {
  const note = newNote({ id: "n", text: "hi" });
  assert.equal(run(undefined, { type: "note/save", note }, { type: "note/save", note: { ...note, text: "  " } }).notes.length, 0);
  const checkIn = { date: today, sleep: "", wake: "", energy: null, mood: null, meals: [], activity: null, notes: "Good day", wentWell: "", wentBadly: "", improve: "" };
  const s = run(undefined, { type: "checkin/save", checkIn });
  assert.equal(s.checkIns.length, 1);
  assert.equal(run(s, { type: "checkin/save", checkIn: { ...checkIn, notes: "" } }).checkIns.length, 0);
  assert.equal(run(s, { type: "checkin/save", checkIn: { ...checkIn, notes: "", activity: false } }).checkIns.length, 1);
});

test("a focus session is recorded once and pays nothing", () => {
  const log: Action = { type: "focus/log", session: { id: "f", at: now.toISOString(), minutes: 25, taskId: null, spaceId: null } };
  const s = run(undefined, log, log);
  assert.deepEqual([s.focus.length, s.focus[0].date, progression(s).xp], [1, today, 0]);
});

test("the agenda is in time order and deadlines include applications not yet sent", () => {
  const s = run(undefined,
    { type: "space/save", space: newSpace("course", { id: "c", name: "Maths", classes: [{ day: 3, start: "15:00", end: "16:00", place: "" }, { day: 3, start: "10:00", end: "09:00", place: "" }] }) },
    { type: "space/save", space: newSpace("application", { name: "Intern", due: addDays(today, 2) }) },
    { type: "reminder/save", reminder: newReminder(today, { title: "Early", date: today, time: "14:00" }) },
    { type: "task/save", task: newTask(S, { title: "Midterm", kind: "exam", due: addDays(today, 1) }) });
  assert.deepEqual(agendaFor(s, today).map((a) => a.title), ["Early", "Maths"]);
  assert.deepEqual(deadlines(s, today, 7).map((d) => d.title), ["Midterm", "Apply: Intern"]);
});

test("calendar files repeat like the app does", () => {
  const r = { ...newReminder(today, { id: "r", title: "Rent; café, " + "é".repeat(60), date: "2026-01-31", time: "09:00", repeat: "monthly" as const }), last: "2026-02-10T00:00" };
  const file = toCalendar([r], now);
  assert.match(file, /DTSTART:20260228T090000\r\nDURATION/);
  assert.match(file.replaceAll("\r\n ", ""), /RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
  assert.match(file, /SUMMARY:Rent\\; café/);
  assert.ok(file.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
});

test("a version 1 backup upgrades without losing anything", () => {
  const { spaces, notes, reminders, focus, ...rest } = sampleState(now, { timeZone: "UTC" });
  const { showThought, ...settings } = rest.settings;
  const old = {
    ...rest, version: 1, settings,
    categories: [{ id: "growth", name: "Mine", color: 1 }],
    tasks: rest.tasks.map(({ kind, spaceId, ...t }) => t),
  };
  const s = parseState(JSON.parse(JSON.stringify(old)))!;
  assert.deepEqual([s.version, s.tasks.length, s.ledger.length, s.checkIns.length], [2, old.tasks.length, old.ledger.length, old.checkIns.length]);
  assert.deepEqual(s.categories.map((c) => c.name), ["Academics", "Career and work", "Mine"]);
  assert.equal(parseState({ version: 1 }), null);
});

test("saves from when there was sample data still load", () => {
  assert.deepEqual(parseState({ ...start(), sample: true }), start());
});

test("the next class skips one that has started and wraps to next week", () => {
  const course = newSpace("course", { name: "Maths", classes: [{ day: 3, start: "10:00", end: "11:00", place: "" }] }); // Wednesdays
  assert.equal(nextClass(course, `${today}T09:59`)?.date, today);
  assert.equal(nextClass(course, `${today}T10:00`)?.date, "2026-03-18");
  assert.equal(nextClass({ ...course, classes: [] }, `${today}T10:00`), null);
});

test("revision is only planned for days ahead, and only once", () => {
  const exam = newTask(S, { title: "Midterm", kind: "exam", due: "2026-03-14" }); // three days away
  let s = run(start(), { type: "task/save", task: exam });
  const sessions = revisionFor(s, exam, today);
  assert.deepEqual(sessions.map((r) => r.due), ["2026-03-11", "2026-03-13"]);
  s = run(s, ...sessions.map((r): Action => ({ type: "task/save", task: newTask(S, r) })));
  assert.deepEqual(revisionFor(s, exam, today), []);
});

test("the planner shows unfinished tasks under today and finished ones where they were", () => {
  const late = newTask(S, { title: "Late", due: "2026-03-09" });
  const done = newTask(S, { title: "Done", due: "2026-03-09" });
  const s = run(start(), { type: "task/save", task: late }, { type: "task/save", task: done }, { type: "task/status", id: done.id, status: "done" });
  assert.deepEqual(tasksOn(s, today, today).map((t) => t.title), ["Late"]);
  assert.deepEqual(tasksOn(s, "2026-03-09", today).map((t) => t.title), ["Done"]);
});

test("the tour card stays on screen and off its target when there's room", () => {
  const card = { width: 352, height: 230 };
  for (const view of [{ width: 1280, height: 720 }, { width: 700, height: 600 }, { width: 390, height: 844 }]) {
    for (const t of [{ left: 12, top: 300, width: 200, height: 90 }, { left: 20, top: 88, width: view.width - 40, height: 340 }, { left: view.width - 80, top: view.height - 60, width: 60, height: 40 }]) {
      const at = placeCard(t, card, view);
      assert.ok(at.left >= 12 && at.top >= 12 && at.left + card.width <= view.width - 12 && at.top + card.height <= view.height - 12, JSON.stringify([view, t, at]));
      const overlaps = at.left < t.left + t.width && at.left + card.width > t.left && at.top < t.top + t.height && at.top + card.height > t.top;
      assert.ok(!overlaps || view.height < 700, JSON.stringify([view, t, at]));
    }
  }
});

test("help topics have unique ids, and every hint and link leads somewhere", () => {
  const ids = TOPICS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const h of Object.values(HINTS)) assert.ok(ids.includes(h.topic));
  const pages = [...Object.keys(HINTS), ...TOPICS.flatMap((t) => (t.link ? [t.link.href] : [])), ...TOUR.map((s) => s.href)];
  for (const p of pages) assert.ok(existsSync(new URL(`../app${p}/page.tsx`, import.meta.url)), p);
  assert.ok(matches(TOPICS.find((t) => t.id === "quiet")!, "ring reminder"));
});

test("each change makes the right sound, and typing makes none", () => {
  const at = new Date("2026-03-02T09:00:00Z");
  let state = sampleState(at, { timeZone: "UTC" });
  const does = (action: Action) => {
    const prev = state;
    state = reduce(prev, action, at);
    return soundFor(prev, state, action);
  };
  const task = newTask(state.settings, { title: "One", subtasks: [{ id: "s", title: "Step", done: false }], xp: 0, coins: 0 });
  assert.equal(does({ type: "task/save", task }), "add");
  assert.equal(does({ type: "task/save", task: { ...task, title: "Two" } }), null);
  assert.equal(does({ type: "task/subtask", id: task.id, subtaskId: "s" }), "add");
  assert.equal(does({ type: "task/subtask", id: task.id, subtaskId: "s" }), "undo");
  assert.equal(does({ type: "task/status", id: task.id, status: "done" }), "done");
  assert.equal(does({ type: "task/status", id: task.id, status: "todo" }), "undo");
  assert.equal(does({ type: "task/delete", id: task.id }), "undo");
  const big = newTask(state.settings, { title: "Big", xp: 5000 });
  does({ type: "task/save", task: big });
  assert.equal(does({ type: "task/status", id: big.id, status: "done" }), "finish");
  const note = newNote({ text: "a" });
  assert.equal(does({ type: "note/save", note }), null);
  assert.equal(does({ type: "note/save", note: { ...note, text: "ab" } }), null);
  assert.equal(does({ type: "settings/set", settings: { name: "A" } }), null);
  assert.equal(does({ type: "seen" }), null);
  assert.equal(does({ type: "replace", state: starterState(at) }), "done");
});

test("sounds stay short, and presses are the quietest", () => {
  const loudest = (notes: { gain: number }[]) => Math.max(...notes.map((n) => n.gain));
  for (const [name, notes] of Object.entries(SOUNDS)) {
    assert.ok(Math.max(...notes.map((n) => n.at + n.length)) < 2, name);
    assert.ok(name === "tap" || loudest(notes) > loudest(SOUNDS.tap), name);
  }
});

test("only real days and clock times are accepted from a file", () => {
  assert.deepEqual(["2024-02-29", "2024-02-31", "2023-02-29", "2024-13-01", "2024-1-1", ""].map(isDay), [true, false, false, false, false, false]);
  const withSleep = (sleep: string) => parseState({ ...start(), checkIns: [{ date: today, sleep, wake: "", energy: null, mood: null, meals: [], activity: null, notes: "", wentWell: "", wentBadly: "", improve: "" }] });
  assert.ok(withSleep("23:45"));
  assert.ok(withSleep(""));
  assert.equal(withSleep("late"), null);
});

test("undoing a delete brings a snoozed reminder back as it was", () => {
  const reminder = { ...newReminder(today), id: "r", title: "Call", waiting: true, last: "2026-03-10T09:00", snoozed: now.toISOString() };
  const s = { ...start(), reminders: [reminder] };
  assert.deepEqual(run(s, { type: "reminder/delete", id: "r" }, { type: "reminder/restore", reminder }).reminders, [reminder]);
});

test("unnamed minimum items don't count", () => {
  const s = { ...start(), minimum: [{ id: "a", label: "Eat", habitId: null }, { id: "b", label: " ", habitId: null }] };
  assert.deepEqual(minimumItems(s).map((m) => m.id), ["a"]);
});
