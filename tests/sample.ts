import { addDays, addMonths, dayOf, minutesOf, weekday } from "../lib/dates.ts";
import { EMPTY_PLAN, newHabit, newNote, newRecord, newReminder, newReward, newSpace, newTask, newUpkeep, starterState } from "../lib/defaults.ts";
import { type Action, reduce } from "../lib/engine.ts";
import type { Difficulty, Priority, Settings, State, Subtask, Task } from "../lib/types.ts";

const DAYS = 34;

/** Fixed sequence, so every sample looks the same. */
function sequence(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const steps = (...titles: string[]): Subtask[] =>
  titles.map((title, i) => ({ id: `s${i}`, title, done: false }));

/** Journal pages by days ago, so there is something to look back on. */
const PAGES: Record<number, string> = {
  1: "Slow start, better after the walk. The light on the way home was the good kind, long and orange. I keep forgetting that going outside is most of the fix.",
  3: "Lab ran late but the graphs finally make sense. Asked a question I was sure was stupid and two other people wrote down the answer.",
  6: "Called home. Mum is learning to use the new camera and sent forty photos of the same plant.",
  9: "Sent the application. It isn't perfect and it's gone, which feels better than perfect and still sitting here.",
  15: "Didn't do much. Slept, read a bit, made soup. I think I needed that.",
  26: "First proper day back at it. Three small things done, and the desk is clear for once.",
};

const PAST: [title: string, category: string, difficulty: Difficulty, daysAgo: number][] = [
  ["Renew library card", "responsibilities", "easy", 33],
  ["Wash bedsheets", "home", "moderate", 32],
  ["Reply to landlord about the tap", "responsibilities", "easy", 30],
  ["Finish statistics problem set", "academics", "difficult", 28],
  ["Buy a new toothbrush", "hygiene", "easy", 27],
  ["Clear the desk", "home", "moderate", 25],
  ["Book a haircut", "hygiene", "easy", 23],
  ["Pay electricity bill", "responsibilities", "easy", 17],
  ["Lunch with Kabir", "social", "moderate", 16],
  ["Draft internship application", "career", "difficult", 14],
  ["Take out recycling", "home", "easy", 12],
  ["Restock the fridge", "nutrition", "moderate", 11],
  ["Submit internship application", "career", "moderate", 9],
  ["Fix the bike tyre", "health", "moderate", 8],
  ["Return the borrowed charger", "social", "easy", 6],
  ["Sort through old mail", "responsibilities", "moderate", 5],
  ["Clean the bathroom", "home", "difficult", 3],
  ["Update CV", "career", "moderate", 2],
  ["Send photos to grandma", "social", "easy", 1],
];

/** Test data only; the app never loads it. Five weeks of plausible use, played through the real reducer so every total adds up. */
export function sampleState(now: Date, overrides: Partial<Settings> = {}): State {
  const settings = { name: "Aarav", ...overrides };
  const tz = settings.timeZone ?? null;
  const today = dayOf(now, tz);
  const elapsed = minutesOf(now, tz);
  const random = sequence(20);
  const daysAgo = (n: number) => new Date(+now - n * 864e5);

  let state = starterState(daysAgo(DAYS), settings);
  state.habits.push(newHabit(state.settings, {
    id: "laundry", name: "Do the laundry", category: "home", frequency: "weekly", size: "moderate",
    createdAt: daysAgo(DAYS).toISOString(), plan: { ...EMPTY_PLAN, cue: "Sunday, after breakfast", minimum: "One load" },
  }));
  state.habits.push(newHabit(state.settings, {
    id: "read", name: "Read before bed", category: "growth", frequency: "weekdays", days: [1, 2, 3, 4], active: false,
    createdAt: daysAgo(DAYS).toISOString(), plan: { ...EMPTY_PLAN, cue: "Once in bed", minimum: "One page" },
  }));
  state.rewards.push(newReward({
    id: "takeaway", name: "Order takeaway", description: "From the good ramen place", cost: 100, category: "Food",
    createdAt: daysAgo(DAYS).toISOString(),
  }));

  const act = (action: Action, at: Date) => { state = reduce(state, action, at); };
  /** A moment on a past day, or an already-passed moment today. */
  const moment = (n: number, hour: number) =>
    n === 0
      ? new Date(+now - (1 - hour / 24) * elapsed * 6e4)
      : new Date(+daysAgo(n) + (hour * 60 - elapsed) * 6e4);

  const chance: Record<string, number> = { teeth: 0.92, shower: 0.72, meal: 0.85, water: 0.78, walk: 0.55, read: 0.4 };
  const hour: Record<string, number> = { teeth: 8.4, shower: 9.1, meal: 13.2, water: 14.5, walk: 17.4, read: 22.6, laundry: 11 };

  for (let n = DAYS; n >= 1; n--) {
    const date = addDays(today, -n);
    if (n <= 22 && n >= 19) continue; // a few days away, because that happens
    const lift = 1 - n / 140;
    for (const h of state.habits) {
      const p = h.id === "laundry" ? (weekday(date) === 0 ? 1 : 0) : chance[h.id] * lift;
      if (h.id === "read" && n < 15) continue;
      const at = moment(n, hour[h.id] + random() * 1.5);
      if (random() < p) {
        const wasActive = h.active;
        if (!wasActive) act({ type: "habit/save", habit: { ...h, active: true } }, at);
        act({ type: "habit/toggle", id: h.id, date }, at);
        if (!wasActive) act({ type: "habit/save", habit: h }, at);
      }
    }
    for (const [title, category, difficulty, when] of PAST) {
      if (when !== n) continue;
      const at = moment(n, 15 + random() * 4);
      const task = newTask(state.settings, {
        title, category, difficulty, due: date, createdAt: daysAgo(n + 2).toISOString(),
      });
      act({ type: "task/save", task }, at);
      act({ type: "task/status", id: task.id, status: "done" }, at);
    }
    const page = PAGES[n] ?? (date === addMonths(today, -1) ? "New term, new notebook. Hoping to write here most days, even if it's only a line." : "");
    if (random() < 0.55 || page) {
      const level = Math.round(2 + random() * 2 + lift);
      act({
        type: "checkin/save",
        checkIn: {
          date,
          sleep: ["23:45", "00:20", "00:50", "01:30"][Math.floor(random() * 4)],
          wake: ["07:50", "08:20", "08:45", "09:30"][Math.floor(random() * 4)],
          energy: level,
          mood: Math.min(5, Math.max(1, level + Math.round(random() * 2 - 1))),
          meals: ["first", "second", ...(random() < 0.5 ? ["third"] : []), ...(random() < 0.6 ? ["water"] : [])],
          activity: random() < 0.55,
          notes: page,
          wentWell: n === 1 ? "Got outside before it was dark." : "",
          wentBadly: "",
          improve: n === 1 ? "Phone in the other room by midnight." : "",
        },
      }, moment(n, 21.5));
    }
    const treat = { 26: "gaming", 15: "hour", 12: "gaming", 10: "movie", 7: "takeaway", 4: "hour", 3: "treat", 2: "gaming" }[n];
    if (treat) act({ type: "reward/redeem", id: treat, redemptionId: `sample-${n}` }, moment(n, 20));
  }

  const space = (over: Parameters<typeof newSpace>[1] & { id: string }, kind: Parameters<typeof newSpace>[0], n = 30) =>
    act({ type: "space/save", space: newSpace(kind, { createdAt: daysAgo(n).toISOString(), ...over }) }, daysAgo(n));
  const wd = (n: number) => weekday(addDays(today, n));
  space({ id: "stats", name: "Statistics", detail: "MAT 210", color: 0, classes: [0, 2].map((n) => ({ day: wd(n), start: "10:00", end: "11:30", place: "Room 204" })) }, "course");
  space({ id: "physics", name: "Physics lab", detail: "PHY 120", color: 5, classes: [{ day: wd(1), start: "14:00", end: "16:00", place: "Lab 3" }] }, "course");
  space({ id: "comms", name: "Communication", detail: "COM 105", color: 3, classes: [0, 3].map((n) => ({ day: wd(n), start: "13:00", end: "14:00", place: "Hall B" })) }, "course");
  space({ id: "app-studio", name: "Product design intern", detail: "Northlight Studio", stage: "interview" }, "application", 4);
  space({ id: "app-lab", name: "Research assistant", detail: "Campus data lab", stage: "applied" }, "application", 13);
  space({ id: "app-press", name: "Editorial intern", detail: "Harbour Press", stage: "saved", due: addDays(today, 6) }, "application", 2);
  space({ id: "goal-photo", name: "Put together a small photo portfolio", detail: "I notice more when I carry a camera.", color: 1, due: addDays(today, 75) }, "goal", 20);
  space({ id: "goal-books", name: "Read six books this term", detail: "Less scrolling before bed.", color: 6, due: addDays(today, 90) }, "goal", 28);

  const add = (title: string, category: string, priority: Priority, difficulty: Difficulty, due: number | null, over: Partial<Task> = {}) => {
    const task = newTask(state.settings, {
      title, category, priority, difficulty,
      due: due === null ? null : addDays(today, due),
      createdAt: daysAgo(2).toISOString(), ...over,
    });
    act({ type: "task/save", task }, now);
    return task.id;
  };

  add("Prepare for Friday's presentation", "academics", "high", "difficult", 0, {
    kind: "assignment", spaceId: "comms",
    subtasks: steps("Open the slides", "Write three key points", "Practise it once out loud"),
    plan: { cue: "After lunch, at the library", minimum: "Just the opening slide", obstacle: "I'll want to check my phone", fallback: "Leave it in my bag until the first break" },
  });
  add("Call the dentist for an appointment", "responsibilities", "high", "easy", 0, {
    description: "Ask whether they have anything on a weekday morning.",
  });
  add("Tidy the room", "home", "medium", "moderate", 0, { subtasks: steps("Put away five items", "Clear the chair", "Empty the bin") });
  add("Reply to Meera's message", "social", "low", "easy", -1);
  add("Pick up groceries", "nutrition", "medium", "moderate", 1);
  add("Submit lab report", "academics", "high", "difficult", 3, { kind: "assignment", spaceId: "physics", subtasks: steps("Export the graphs", "Write the conclusion", "Check the references") });
  add("Statistics midterm", "academics", "high", "difficult", 12, {
    kind: "exam", spaceId: "stats", subtasks: steps("Probability", "Distributions", "Hypothesis tests"),
  });
  add("Prepare three questions for the interview", "career", "high", "moderate", 2, { spaceId: "app-studio" });
  add("Choose twelve photos", "growth", "medium", "moderate", 8, { spaceId: "goal-photo" });
  add("Start the third book", "growth", "low", "easy", null, { spaceId: "goal-books" });
  add("Pay the phone bill", "responsibilities", "medium", "easy", 5);
  add("Plan a weekend walk with friends", "social", "low", "easy", 9);
  add("Look for a secondhand desk lamp", "home", "low", "easy", null);
  add("Start the photography course", "growth", "low", "moderate", null, { spaceId: "goal-photo" });

  for (const [title, category, h] of [["Take out the bins", "home", 11.5], ["Email the course coordinator", "responsibilities", 15.5]] as const) {
    act({ type: "task/status", id: add(title, category, "medium", "easy", 0), status: "done" }, moment(0, h));
  }
  for (const [id, h] of [["teeth", 9], ["meal", 13.6], ["water", 14.4]] as const) {
    act({ type: "habit/toggle", id, date: today }, moment(0, h));
  }
  for (const title of ["Finish the first book", "Finish the second book"]) {
    act({ type: "task/status", id: add(title, "growth", "low", "easy", null, { spaceId: "goal-books", createdAt: daysAgo(25).toISOString() }), status: "done" }, moment(8, 21));
  }

  const note = (text: string, n: number, over: Parameters<typeof newNote>[0] = {}) => {
    const at = daysAgo(n).toISOString();
    act({ type: "note/save", note: newNote({ text, createdAt: at, updatedAt: at, ...over }) }, now);
  };
  note("Library hours\nMon to Fri until 11 pm\nWeekends until 8 pm", 6, { pinned: true, color: 3 });
  note("Ideas for the photo series\nShop signs at night. Hands at work. The same bench every morning for a week.", 3, { color: 1, spaceId: "goal-photo" });
  note("Central limit theorem\nAverages of large samples look normal even when the data doesn't. The spread shrinks with the square root of n.", 2, { spaceId: "stats" });
  note("Good free statistics textbook\nhttps://www.openintro.org/book/os/", 9, { spaceId: "stats" });
  note("Things Meera recommended\nThe ramen place near the station, and that podcast about maps.", 1);

  act({ type: "reminder/save", reminder: newReminder(today, { title: "Leave for the interview", date: addDays(today, 3), time: "15:15" }) }, now);
  act({ type: "reminder/save", reminder: newReminder(today, { title: "Call home", date: addDays(today, 1), time: "19:00", repeat: "weekly" }) }, now);

  space({ id: "p-mum", name: "Mum", detail: "Family", color: 6 }, "person");
  space({ id: "p-kabir", name: "Kabir", detail: "From school", color: 3 }, "person");
  const upkeep = (id: string, over: Parameters<typeof newUpkeep>[1]) => act({ type: "upkeep/save", upkeep: newUpkeep(today, { id, createdAt: daysAgo(30).toISOString(), ...over }) }, now);
  upkeep("p-mum:talk", { area: "relationships", title: "Catch up with Mum", unit: "week", last: addDays(today, -2), due: addDays(today, 5), spaceId: "p-mum" });
  upkeep("p-mum:birthday", { area: "relationships", title: "Mum's birthday", unit: "year", fixed: true, start: addDays(today, 24), due: addDays(today, 24), lead: 7, spaceId: "p-mum" });
  upkeep("p-kabir:talk", { area: "relationships", title: "Catch up with Kabir", every: 2, unit: "week", last: addDays(today, -23), due: addDays(today, -9), spaceId: "p-kabir" });
  upkeep("rent", { area: "money", title: "Rent", fixed: true, start: addDays(today, 2), due: addDays(today, 2), lead: 3, amount: 9000 });
  upkeep("sheets", { area: "home", title: "Change the bedsheets", every: 2, unit: "week", last: addDays(today, -6), due: addDays(today, 8) });
  upkeep("passport", { area: "admin", title: "Renew passport", unit: "once", start: addDays(today, 140), due: addDays(today, 140), lead: 90 });
  for (const [n, kind, area, amount, label, group] of [
    [3, "expense", "money", 420, "Groceries", "Food"], [2, "expense", "money", 85.5, "Bus pass", "Transport"], [1, "expense", "money", 160, "Lunch with Kabir", "Food"],
    [6, "workout", "health", 35, "Badminton", ""], [2, "workout", "health", 20, "Walk by the river", ""], [9, "weight", "health", 68.4, "", ""], [1, "weight", "health", 68, "", ""],
    [4, "practice", "growth", 40, "Photography", ""], [5, "moment", "leisure", 0, "Film at the old cinema", ""],
  ] as const) act({ type: "record/save", record: newRecord(addDays(today, -n), { id: `r-${n}-${kind}`, kind, area, amount, label, group, createdAt: moment(n, 19).toISOString() }) }, now);
  for (const [label, days] of [["Milk", [14, 10, 5]], ["Eggs", [21, 14, 7]], ["Bananas", [10]]] as const) {
    for (const n of days) act({ type: "record/save", record: newRecord(addDays(today, -n), { id: `shop-${label}-${n}`, area: "home", kind: "bought", label }) }, now);
  }
  for (const label of ["2 kg rice", "Washing powder"]) act({ type: "record/save", record: newRecord(today, { id: `shop-${label}`, area: "home", kind: "buy", label, createdAt: now.toISOString() }) }, now);
  act({ type: "settings/set", settings: { currency: "INR", budget: 15000, limits: { Food: 4000 }, exerciseTarget: 150, sleepTarget: 7.5 } }, now);

  space({ id: "pot-goa", name: "Trip to Goa", area: "money", color: 0, due: addMonths(today, 6) }, "goal");
  space({ id: "pot-laptop", name: "Laptop loan", area: "money", color: 4 }, "goal");
  for (const [id, spaceId, kind, group, amount] of [["pot-goa:target", "pot-goa", "target", "save", 20000], ["pot-goa:start", "pot-goa", "saved", "start", 3000], ["goa-1", "pot-goa", "saved", "", 2500], ["pot-laptop:target", "pot-laptop", "target", "debt", 24000]] as const) {
    act({ type: "record/save", record: newRecord(addDays(today, -40), { id, spaceId, kind, group, amount }) }, now);
  }
  upkeep("pot-laptop:pay", { area: "money", title: "Pay towards Laptop loan", fixed: true, amount: 4000, start: addDays(today, 20), due: addDays(today, 20), spaceId: "pot-laptop" });
  act({ type: "record/save", record: newRecord(addDays(today, -23), { id: "p-kabir:talk:old", area: "relationships", kind: "talk", label: "His new job in Pune", spaceId: "p-kabir" }) }, now);

  for (const [n, minutes, spaceId] of [[6, 50, "stats"], [5, 25, "comms"], [3, 25, "physics"], [2, 50, "stats"], [1, 25, "comms"]] as const) {
    act({ type: "focus/log", session: { id: `sample-focus-${n}`, at: moment(n, 16).toISOString(), minutes, taskId: null, spaceId } }, now);
  }
  return { ...state, lastSeen: today };
}
