import { addDays, addMonths, dayOf, daysBetween, formatMinutes, weekStart } from "./dates.ts";
import type { AreaId, CheckIn, Day, LifeRecord, RecordKind, Space, State, Task, Unit, Upkeep } from "./types.ts";
import { inWords, nextDue } from "./upkeep.ts";

type Idea = { title: string; every: number; unit: Unit; fixed?: boolean };
type Area = {
  title: string;
  /** Shorter, for the sidebar. */
  label: string;
  about: string;
  /** What coming-round-again things are called here, and a few to start from. */
  upkeep: { title: string; empty: string; ideas: Idea[] };
  /** What can be written down here, most used first. */
  records: RecordKind[];
};

export const AREAS: Record<AreaId, Area> = {
  health: {
    title: "Health and fitness", label: "Health", about: "Sleep, movement and looking after your body.", records: ["workout", "weight"],
    upkeep: { title: "Check-ups and care", empty: "Check-ups and refills, counted from the last time.", ideas: [
      { title: "Dentist check-up", every: 6, unit: "month" }, { title: "Eye test", every: 2, unit: "year" }, { title: "Replace toothbrush", every: 3, unit: "month" },
    ] },
  },
  mind: {
    title: "Mind and emotions", label: "Mind", about: "How you're feeling, and what steadies you.", records: [],
    upkeep: { title: "Things that steady you", empty: "Small things that help, so they don't slip when life gets busy.", ideas: [
      { title: "An hour with my phone away", every: 1, unit: "week" }, { title: "Write down what's worrying me", every: 1, unit: "week" }, { title: "A slow morning", every: 2, unit: "week" },
    ] },
  },
  career: {
    title: "Career and work", label: "Career", about: "Work, applications and where it's all heading.", records: [],
    upkeep: { title: "Keep it moving", empty: "Career jobs that are easy to forget until you need them.", ideas: [
      { title: "Update my CV", every: 3, unit: "month" }, { title: "Write down what I've achieved", every: 1, unit: "month" }, { title: "Message someone I've worked with", every: 1, unit: "month" },
    ] },
  },
  money: {
    title: "Money", label: "Money", about: "What comes in, what goes out, and what's safe to spend.", records: ["expense", "income"],
    upkeep: { title: "Bills and check-ins", empty: "Add a bill with its amount. Marking it paid records the spending too.", ideas: [
      { title: "Rent", every: 1, unit: "month", fixed: true }, { title: "Phone bill", every: 1, unit: "month", fixed: true }, { title: "Look over my subscriptions", every: 3, unit: "month" },
    ] },
  },
  relationships: {
    title: "Relationships", label: "Relationships", about: "The people who matter, and when you last talked.", records: [],
    upkeep: { title: "Other things to keep up", empty: "Get-togethers, visits and calls that aren't about one person.", ideas: [
      { title: "Family dinner", every: 1, unit: "month" }, { title: "Plan something with friends", every: 2, unit: "week" },
    ] },
  },
  growth: {
    title: "Growth and learning", label: "Growth", about: "Courses, skills, reading and getting better at things.", records: ["practice"],
    upkeep: { title: "Learning rhythm", empty: "Come back to a skill before it fades.", ideas: [
      { title: "Practise a language", every: 2, unit: "day" }, { title: "Choose the next book", every: 1, unit: "month" }, { title: "Look back at what I've learned", every: 1, unit: "month" },
    ] },
  },
  home: {
    title: "Home", label: "Home", about: "Cleaning, repairs and a place that's nice to be in.", records: [],
    upkeep: { title: "Maintenance", empty: "Add a chore once and LifeOS remembers when it's next needed.", ideas: [
      { title: "Change the bedsheets", every: 2, unit: "week" }, { title: "Clean the bathroom", every: 1, unit: "week" }, { title: "Clear out the fridge", every: 1, unit: "month" }, { title: "Test the smoke alarm", every: 6, unit: "month" },
    ] },
  },
  goals: {
    title: "Goals", label: "Goals", about: "What you're working towards, one step at a time.", records: [],
    upkeep: { title: "Look back", empty: "A regular moment to check these are still the right goals.", ideas: [{ title: "Ask if my goals still fit", every: 3, unit: "month" }] },
  },
  leisure: {
    title: "Leisure", label: "Leisure", about: "Rest, trips and things you do only because you like them.", records: ["moment"],
    upkeep: { title: "Make time for", empty: "Things you enjoy but keep putting off.", ideas: [
      { title: "A day out", every: 1, unit: "month" }, { title: "An evening with no plans", every: 1, unit: "week" }, { title: "Something I've never tried", every: 3, unit: "month" },
    ] },
  },
  admin: {
    title: "Life admin", label: "Life admin", about: "Documents, renewals, appointments and errands.", records: [],
    upkeep: { title: "Documents and renewals", empty: "Add an expiry date and LifeOS warns you while there's still time.", ideas: [
      { title: "Renew passport", every: 1, unit: "once" }, { title: "Renew insurance", every: 1, unit: "year", fixed: true }, { title: "Back up my files", every: 1, unit: "month" },
    ] },
  },
};
export const AREA_IDS = Object.keys(AREAS) as AreaId[];
export const areaHref = (area: AreaId) => `/dashboard/${area}`;

/** `amount` names the number a record holds. Without it there is none. */
export const RECORDS: Record<RecordKind, { area: AreaId | null; noun: string; amount?: string; label?: string; example: string }> = {
  expense: { area: "money", noun: "Spent", amount: "Amount", label: "On what", example: "Groceries" },
  income: { area: "money", noun: "Received", amount: "Amount", label: "From", example: "Salary" },
  workout: { area: "health", noun: "Exercise", amount: "Minutes", label: "What you did", example: "A walk" },
  weight: { area: "health", noun: "Weight", amount: "Weight", example: "" },
  practice: { area: "growth", noun: "Learning", amount: "Minutes", label: "What you worked on", example: "Guitar" },
  moment: { area: "leisure", noun: "Moment", label: "What you did", example: "Film with friends" },
  done: { area: null, noun: "Done", label: "What", example: "" },
};
export const EXPENSE_GROUPS = ["Food", "Home", "Transport", "Health", "Learning", "Fun", "Shopping", "Bills", "Other"];

/* ---------- What belongs where ---------- */

const SPACE_AREA = { course: "growth", application: "career", person: "relationships" } as const;
export const spaceArea = (s: Space): AreaId | null => (s.kind === "goal" ? s.area : SPACE_AREA[s.kind]);

const categoryArea = (state: State, id: string | null) => state.categories.find((c) => c.id === id)?.area || null;
export function taskArea(state: State, task: Task): AreaId | null {
  const space = task.spaceId && state.spaces.find((s) => s.id === task.spaceId);
  return (space && spaceArea(space)) || categoryArea(state, task.category);
}
export const habitsIn = (state: State, area: AreaId) => state.habits.filter((h) => h.active && categoryArea(state, h.category) === area);
/** Unfinished tasks in an area, soonest first. */
export const tasksIn = (state: State, area: AreaId) =>
  state.tasks.filter((t) => t.status !== "done" && taskArea(state, t) === area).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
export const upkeepIn = (state: State, area: AreaId) => state.upkeep.filter((u) => u.area === area).sort((a, b) => a.due.localeCompare(b.due));
export const goalsIn = (state: State, area: AreaId) => state.spaces.filter((s) => s.kind === "goal" && !s.archived && s.area === area);
/** Due, or close enough to its date to be worth seeing now. */
export const isUp = (u: Upkeep, today: Day) => addDays(u.due, -u.lead) <= today;

/** Every day something happened in an area, once per thing. */
export function activity(state: State, area: AreaId): Day[] {
  const zone = state.settings.timeZone;
  const spaces = new Set(state.spaces.filter((s) => (area === "goals" ? s.kind === "goal" : spaceArea(s) === area)).map((s) => s.id));
  const habits = new Set(state.habits.filter((h) => categoryArea(state, h.category) === area).map((h) => h.id));
  return [
    ...state.tasks.filter((t) => t.completedAt && (area === "goals" ? spaces.has(t.spaceId!) : taskArea(state, t) === area)).map((t) => dayOf(new Date(t.completedAt!), zone)),
    ...state.habitLogs.filter((l) => habits.has(l.habitId)).map((l) => l.date),
    ...state.records.filter((r) => r.area === area).map((r) => r.date),
    ...state.focus.filter((f) => f.spaceId && spaces.has(f.spaceId)).map((f) => f.date),
    ...state.notes.filter((n) => n.spaceId && spaces.has(n.spaceId)).map((n) => dayOf(new Date(n.updatedAt), zone)),
    ...state.checkIns.filter((c) => (area === "mind" ? c.mood !== null || c.notes : area === "health" && c.activity)).map((c) => c.date),
  ];
}

const dueIn = (state: State, area: AreaId, today: Day) =>
  state.upkeep.filter((u) => u.area === area && u.due <= today).length + tasksIn(state, area).filter((t) => t.due && t.due <= today).length;

export const QUIET_AFTER = 21;
export type Status = { kind: "paused" | "due" | "quiet" | "active" | "new"; text: string };

/** One line on how an area is doing. */
export function areaStatus(state: State, area: AreaId, today: Day): Status {
  if (state.settings.pausedAreas.includes(area)) return { kind: "paused", text: "Paused" };
  const due = dueIn(state, area, today);
  if (due) return { kind: "due", text: `${due} ${due === 1 ? "thing" : "things"} due` };
  const days = activity(state, area);
  const week = days.filter((d) => d > addDays(today, -7)).length;
  if (week) return { kind: "active", text: `${week} ${week === 1 ? "thing" : "things"} done this week` };
  const last = days.reduce((a, b) => (a > b ? a : b), "");
  if (last) return { kind: daysBetween(last, today) >= QUIET_AFTER ? "quiet" : "active", text: `Last active ${inWords(last, today)}` };
  if (upkeepIn(state, area).length || tasksIn(state, area).length || goalsIn(state, area).length) return { kind: "active", text: "Nothing due" };
  return { kind: "new", text: "Not started" };
}

/* ---------- Money ---------- */

export const money = (state: State, n: number) => {
  const { currency } = state.settings;
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  return new Intl.NumberFormat(undefined, { ...(currency && { style: "currency", currency, currencyDisplay: "narrowSymbol" }), minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(n);
};

const total = (records: LifeRecord[]) => records.reduce((n, r) => n + r.amount, 0);
export function moneyMonth(state: State, today: Day) {
  const first = `${today.slice(0, 7)}-01`, end = addDays(addMonths(first, 1), -1);
  const month = state.records.filter((r) => r.date >= first && r.date <= end);
  const expenses = month.filter((r) => r.kind === "expense");
  const spent = total(expenses);
  // Every payment still to come this month, so a weekly one counts more than once.
  let bills = 0;
  for (const u of state.upkeep) {
    if (!u.amount) continue;
    for (let at: Day | null = u.due; at && at <= end; at = nextDue({ ...u, due: at }, at)) bills += u.amount;
  }
  const { budget } = state.settings;
  const daysLeft = daysBetween(today, end) + 1;
  const left = budget - spent - bills;
  const groups = Object.entries(Object.groupBy(expenses, (r) => r.group || "Other")).map(([name, list]) => ({ name, amount: total(list!) })).sort((a, b) => b.amount - a.amount);
  return { spent, bills, income: total(month.filter((r) => r.kind === "income")), left, daysLeft, perDay: Math.max(0, left) / daysLeft, groups, passed: Number(today.slice(8)) / Number(end.slice(8)) };
}

/** "45 coffee" typed anywhere is spending. Null when it doesn't start with an amount and something to call it. */
export function spending(text: string) {
  const [, number, label] = /^(\d{1,9}(?:[.,]\d{1,2})?)\s+(\p{L}.*)$/u.exec(text.trim()) ?? [];
  const amount = number ? toAmount(number) : null;
  return amount ? { amount, label } : null;
}
/** What was typed as a number, or null. Both 4.50 and 4,50 are common. */
export function toAmount(text: string) {
  const n = Math.round(Number(text.trim().replace(",", ".")) * 100) / 100;
  return n > 0 && n < 1e9 ? n : null;
}

/* ---------- Numbers for each area ---------- */

export function sleepHours(c: CheckIn | undefined) {
  if (!c?.sleep || !c.wake) return null;
  const at = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return ((at(c.wake) - at(c.sleep) + 1440) % 1440) / 60;
}
const average = (values: (number | null | undefined)[]) => {
  const real = values.filter((v): v is number => typeof v === "number");
  return real.length ? real.reduce((a, b) => a + b, 0) / real.length : null;
};
const outOfFive = (n: number | null) => (n === null ? "No answers yet" : `${n.toFixed(1)} of 5`);

export function metrics(state: State, area: AreaId, today: Day): { label: string; value: string }[] {
  const week = weekStart(today), weekAgo = addDays(today, -6), month = `${today.slice(0, 7)}-01`;
  const recent = state.checkIns.filter((c) => c.date >= weekAgo && c.date <= today);
  const records = (kind: RecordKind, from: Day) => state.records.filter((r) => r.kind === kind && r.area === (RECORDS[kind].area ?? area) && r.date >= from && r.date <= today);
  const focus = (match: (s: Space) => boolean) => {
    const ids = new Set(state.spaces.filter(match).map((s) => s.id));
    return state.focus.filter((f) => f.spaceId && ids.has(f.spaceId) && f.date >= week).reduce((n, f) => n + f.minutes, 0);
  };
  const due = { label: "Due now", value: String(dueIn(state, area, today)) };
  const done = { label: "Done this month", value: String(activity(state, area).filter((d) => d >= month && d <= today).length) };
  switch (area) {
    case "health": {
      const sleep = average(recent.map(sleepHours));
      const weights = state.records.filter((r) => r.kind === "weight").sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
      const last = weights.at(-1), before = weights.at(-2);
      const change = last && before ? Math.round((last.amount - before.amount) * 10) / 10 : 0;
      return [
        { label: "Sleep, last 7 days", value: sleep === null ? "No answers yet" : `${formatMinutes(Math.round(sleep * 60))} a night` },
        { label: "Exercise this week", value: formatMinutes(total(records("workout", week))) },
        { label: "Weight", value: last ? `${last.amount} ${state.settings.weightUnit}${change ? ` (${change > 0 ? "+" : "−"}${Math.abs(change)})` : ""}` : "Not recorded" },
      ];
    }
    case "mind": return [
      { label: "Mood, last 7 days", value: outOfFive(average(recent.map((c) => c.mood))) },
      { label: "Energy, last 7 days", value: outOfFive(average(recent.map((c) => c.energy))) },
      { label: "Journal pages, last 7 days", value: String(recent.filter((c) => c.notes.trim()).length) },
    ];
    case "career": return [
      { label: "Open applications", value: String(state.spaces.filter((s) => s.kind === "application" && s.stage !== "closed").length) },
      { label: "Focus this week", value: formatMinutes(focus((s) => s.kind === "application")) },
      done,
    ];
    case "money": {
      const m = moneyMonth(state, today);
      return [
        { label: "Spent this month", value: money(state, m.spent) },
        { label: "Bills still to come", value: money(state, m.bills) },
        state.settings.budget ? { label: "Safe to spend a day", value: money(state, Math.floor(m.perDay)) } : { label: "Received this month", value: money(state, m.income) },
      ];
    }
    case "relationships": return [
      { label: "People", value: String(state.spaces.filter((s) => s.kind === "person" && !s.archived).length) },
      { label: "Worth a call", value: String(state.upkeep.filter((u) => u.spaceId && !u.fixed && u.due <= today).length) },
      { label: "In touch this month", value: String(records("done", month).filter((r) => r.spaceId).length) },
    ];
    case "growth": return [
      { label: "Learning this week", value: formatMinutes(total(records("practice", week)) + focus((s) => spaceArea(s) === "growth")) },
      { label: "Courses", value: String(state.spaces.filter((s) => s.kind === "course" && !s.archived).length) },
      done,
    ];
    case "goals": return [
      { label: "Working towards", value: String(state.spaces.filter((s) => s.kind === "goal" && !s.archived).length) },
      { label: "Steps this month", value: done.value },
      { label: "Reached", value: String(state.spaces.filter((s) => s.kind === "goal" && s.archived).length) },
    ];
    case "leisure": {
      const last = state.records.filter((r) => r.kind === "moment").reduce((a, r) => (r.date > a ? r.date : a), "");
      return [{ label: "Moments this month", value: String(records("moment", month).length) }, { label: "Last one", value: last ? inWords(last, today) : "Not yet" }, due];
    }
    case "home": case "admin": {
      const next = upkeepIn(state, area).find((u) => u.due > today);
      return [due, done, { label: "Next up", value: next ? `${next.title}, ${inWords(next.due, today)}` : "Nothing planned" }];
    }
  }
}
