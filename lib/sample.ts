import { addDays, dayOf, minutesOf, weekday } from "./dates.ts";
import { EMPTY_PLAN, newHabit, newReward, newTask, starterState } from "./defaults.ts";
import { type Action, reduce } from "./engine.ts";
import type { Difficulty, Priority, Settings, State, Subtask, Task } from "./types.ts";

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

const PAST: [title: string, category: string, difficulty: Difficulty, daysAgo: number][] = [
  ["Renew library card", "responsibilities", "easy", 33],
  ["Wash bedsheets", "home", "moderate", 32],
  ["Reply to landlord about the tap", "responsibilities", "easy", 30],
  ["Finish statistics problem set", "growth", "difficult", 28],
  ["Buy a new toothbrush", "hygiene", "easy", 27],
  ["Clear the desk", "home", "moderate", 25],
  ["Book a haircut", "hygiene", "easy", 23],
  ["Pay electricity bill", "responsibilities", "easy", 17],
  ["Lunch with Kabir", "social", "moderate", 16],
  ["Draft internship application", "growth", "difficult", 14],
  ["Take out recycling", "home", "easy", 12],
  ["Restock the fridge", "nutrition", "moderate", 11],
  ["Submit internship application", "growth", "moderate", 9],
  ["Fix the bike tyre", "health", "moderate", 8],
  ["Return the borrowed charger", "social", "easy", 6],
  ["Sort through old mail", "responsibilities", "moderate", 5],
  ["Clean the bathroom", "home", "difficult", 3],
  ["Update CV", "growth", "moderate", 2],
  ["Send photos to grandma", "social", "easy", 1],
];

/** Five weeks of plausible use, played through the real reducer so every total adds up. */
export function sampleState(now: Date, overrides: Partial<Settings> = {}): State {
  const settings = { name: "Aarav", ...overrides };
  const tz = settings.timeZone ?? null;
  const today = dayOf(now, tz);
  const elapsed = minutesOf(now, tz);
  const random = sequence(20);
  const daysAgo = (n: number) => new Date(+now - n * 864e5);

  let state = starterState(daysAgo(DAYS), settings);
  state.sample = true;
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
    if (random() < 0.55) {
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
          notes: n === 1 ? "Slow start, better after the walk." : "",
          wentWell: n === 1 ? "Got outside before it was dark." : "",
          wentBadly: "",
          improve: n === 1 ? "Phone in the other room by midnight." : "",
        },
      }, moment(n, 21.5));
    }
    const treat = { 26: "gaming", 15: "hour", 12: "gaming", 10: "movie", 7: "takeaway", 4: "hour", 3: "treat", 2: "gaming" }[n];
    if (treat) act({ type: "reward/redeem", id: treat, redemptionId: `sample-${n}` }, moment(n, 20));
  }

  const add = (title: string, category: string, priority: Priority, difficulty: Difficulty, due: number | null, over: Partial<Task> = {}) => {
    const task = newTask(state.settings, {
      title, category, priority, difficulty,
      due: due === null ? null : addDays(today, due),
      createdAt: daysAgo(2).toISOString(), ...over,
    });
    act({ type: "task/save", task }, now);
    return task.id;
  };

  add("Prepare for Friday's presentation", "growth", "high", "difficult", 0, {
    subtasks: steps("Open the slides", "Write three key points", "Practise it once out loud"),
    plan: { cue: "After lunch, at the library", minimum: "Just the opening slide", obstacle: "I'll want to check my phone", fallback: "Leave it in my bag until the first break" },
  });
  add("Call the dentist for an appointment", "responsibilities", "high", "easy", 0, {
    description: "Ask whether they have anything on a weekday morning.",
  });
  add("Tidy the room", "home", "medium", "moderate", 0, { subtasks: steps("Put away five items", "Clear the chair", "Empty the bin") });
  add("Reply to Meera's message", "social", "low", "easy", -1);
  add("Pick up groceries", "nutrition", "medium", "moderate", 1);
  add("Submit lab report", "growth", "high", "difficult", 3, { subtasks: steps("Export the graphs", "Write the conclusion", "Check the references") });
  add("Pay the phone bill", "responsibilities", "medium", "easy", 5);
  add("Plan a weekend walk with friends", "social", "low", "easy", 9);
  add("Look for a secondhand desk lamp", "home", "low", "easy", null);
  add("Start the photography course", "growth", "low", "moderate", null);

  for (const [title, category, h] of [["Take out the bins", "home", 11.5], ["Email the course coordinator", "responsibilities", 15.5]] as const) {
    act({ type: "task/status", id: add(title, category, "medium", "easy", 0), status: "done" }, moment(0, h));
  }
  for (const [id, h] of [["teeth", 9], ["meal", 13.6], ["water", 14.4]] as const) {
    act({ type: "habit/toggle", id, date: today }, moment(0, h));
  }
  return { ...state, lastSeen: today };
}
