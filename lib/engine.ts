import { addDays, dayOf, daysBetween, range, stampOf, weekday, weekStart } from "./dates.ts";
import { isDueNow } from "./reminders.ts";
import { costOf } from "./money.ts";
import { isPay, isTalk, nextDue } from "./upkeep.ts";
import { itemKey, KEEP } from "./shopping.ts";
import type {
  Category, CheckIn, Day, FocusSession, Habit, LedgerEntry, LifeRecord, MinimumItem, Note, Points, Reminder, Reward, Settings, Space, State, Status, Task, Upkeep,
} from "./types.ts";

/* ---------- Progression ---------- */

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, … */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function progression(state: State) {
  let xp = 0;
  let coins = 0;
  for (const e of state.ledger) {
    xp += e.xp;
    coins += e.coins;
  }
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { xp, coins, level, floor, next, fraction: (xp - floor) / (next - floor) };
}

/** Coins from tasks and habits today. Milestones are one-off, so the cap ignores them. */
export const coinsEarnedOn = (state: State, day: Day) =>
  state.ledger.reduce(
    (n, e) => (e.date === day && (e.type === "task" || e.type === "habit") ? n + e.coins : n), 0);

/* ---------- Habits ---------- */

export const hasLog = (state: State, habitId: string, date: Day) =>
  state.habitLogs.some((l) => l.habitId === habitId && l.date === date);

const weeklyLog = (state: State, habitId: string, date: Day) => {
  const start = weekStart(date);
  const end = addDays(start, 6);
  return state.habitLogs.find((l) => l.habitId === habitId && l.date >= start && l.date <= end);
};

/** A weekly habit is open on every day of the week until one of them is checked. */
export function isDue(state: State, habit: Habit, date: Day): boolean {
  if (date < dayOf(new Date(habit.createdAt), state.settings.timeZone)) return false;
  if (habit.frequency === "daily") return true;
  if (habit.frequency === "weekdays") return habit.days.includes(weekday(date));
  const log = weeklyLog(state, habit.id, date);
  return !log || log.date === date;
}

export const habitsDue = (state: State, date: Day) =>
  state.habits.filter((h) => h.active && isDue(state, h, date));

const habitKey = (habit: Habit, date: Day) =>
  `habit:${habit.id}:${habit.frequency === "weekly" ? weekStart(date) : date}`;

export function habitStats(state: State, habit: Habit, today: Day) {
  const created = dayOf(new Date(habit.createdAt), state.settings.timeZone);
  const done = new Set(state.habitLogs.filter((l) => l.habitId === habit.id).map((l) => l.date));
  // One slot per opportunity: a day, or a whole week for weekly habits.
  const slots: { done: boolean; current: boolean }[] = [];
  if (habit.frequency === "weekly") {
    for (let w = weekStart(today); w >= weekStart(created); w = addDays(w, -7)) {
      slots.push({ done: range(w, 7).some((d) => done.has(d)), current: w === weekStart(today) });
    }
  } else {
    for (let d = today; d >= created; d = addDays(d, -1)) {
      if (isDue(state, habit, d)) slots.push({ done: done.has(d), current: d === today });
    }
  }
  let streak = 0;
  for (const s of slots) {
    if (s.done) streak++;
    else if (!s.current) break; // today still being open does not end a streak
  }
  const recent = slots.slice(0, habit.frequency === "weekly" ? 5 : 30).filter((s) => s.done || !s.current);
  return {
    total: done.size,
    streak,
    recentDone: recent.filter((s) => s.done).length,
    recentTotal: recent.length,
  };
}

/* ---------- Tasks ---------- */

const RANK = { high: 0, medium: 1, low: 2 };

export const completedOn = (state: State, task: Task, day: Day) =>
  !!task.completedAt && dayOf(new Date(task.completedAt), state.settings.timeZone) === day;

/** Open work for today: anything started, due today, or still waiting from before. */
export const openToday = (state: State, today: Day) =>
  state.tasks
    .filter((t) => t.status !== "done" && (t.status === "doing" || (t.due !== null && t.due <= today)))
    .sort((a, b) =>
      Number(b.status === "doing") - Number(a.status === "doing") ||
      RANK[a.priority] - RANK[b.priority] ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.createdAt.localeCompare(b.createdAt));

export function daySummary(state: State, today: Day) {
  const tasksDone = state.tasks.filter((t) => t.status === "done" && completedOn(state, t, today)).length;
  const tasksOpen = openToday(state, today).length;
  const due = habitsDue(state, today);
  const habitsDone = due.filter((h) => hasLog(state, h.id, today)).length;
  const total = tasksDone + tasksOpen + due.length;
  return {
    tasksDone, tasksOpen, habitsDone,
    habitsTotal: due.length,
    percent: total ? Math.round(((tasksDone + habitsDone) / total) * 100) : 0,
  };
}

/* ---------- Daily minimum ---------- */

const linkedHabit = (state: State, item: MinimumItem, day: Day) =>
  habitsDue(state, day).find((h) => h.id === item.habitId);

/** Items still being named in Settings are left out. */
export const minimumItems = (state: State) => state.minimum.filter((m) => m.label.trim());

export function minimumDone(state: State, item: MinimumItem, day: Day): boolean {
  const habit = linkedHabit(state, item, day);
  return habit ? hasLog(state, habit.id, day) : !!state.minimumLogs[day]?.includes(item.id);
}

/* ---------- Milestones ---------- */

const count = (state: State, type: LedgerEntry["type"]) => state.ledger.filter((e) => e.type === type).length;

const activeDays = (state: State) =>
  [...new Set(state.ledger.filter((e) => e.type === "task" || e.type === "habit").map((e) => e.date))].sort();

export const MILESTONES: {
  id: string; title: string; description: string; goal: number; value: (s: State) => number;
}[] = [
  { id: "first-task", title: "First step", description: "Complete your first task", goal: 1, value: (s) => count(s, "task") },
  { id: "first-habit", title: "Groundwork", description: "Complete your first habit", goal: 1, value: (s) => count(s, "habit") },
  { id: "five-tasks", title: "Clearing the way", description: "Complete five tasks", goal: 5, value: (s) => count(s, "task") },
  { id: "ten-habits", title: "Taking root", description: "Complete ten habits", goal: 10, value: (s) => count(s, "habit") },
  { id: "level-up", title: "Next level", description: "Reach level 2", goal: 2, value: (s) => progression(s).level },
  { id: "seven-days", title: "Seven good days", description: "Get something done on seven different days", goal: 7, value: (s) => activeDays(s).length },
  { id: "seven-checkins", title: "Self-aware", description: "Check in on seven different days", goal: 7, value: (s) => s.checkIns.length },
  {
    id: "comeback", title: "Back again", description: "Return after three or more days away and complete something", goal: 1,
    value: (s) => (activeDays(s).some((d, i, all) => i > 0 && daysBetween(all[i - 1], d) > 3) ? 1 : 0),
  },
  { id: "fifty-tasks", title: "Dependable", description: "Complete fifty tasks", goal: 50, value: (s) => count(s, "task") },
];

/* ---------- Actions ---------- */

export type Action =
  | { type: "task/save"; task: Task }
  | { type: "task/status"; id: string; status: Status }
  | { type: "task/subtask"; id: string; subtaskId: string }
  | { type: "task/delete"; id: string }
  | { type: "habit/save"; habit: Habit }
  | { type: "habit/toggle"; id: string; date: Day }
  | { type: "habit/delete"; id: string }
  | { type: "checkin/save"; checkIn: CheckIn }
  | { type: "reward/save"; reward: Reward }
  | { type: "reward/delete"; id: string }
  | { type: "reward/redeem"; id: string; redemptionId: string }
  | { type: "minimum/toggle"; id: string; date: Day }
  | { type: "minimum/set"; items: MinimumItem[] }
  | { type: "category/set"; categories: Category[] }
  | { type: "space/save"; space: Space }
  | { type: "space/delete"; id: string }
  | { type: "note/save"; note: Note }
  | { type: "note/delete"; id: string }
  | { type: "reminder/save"; reminder: Reminder }
  | { type: "reminder/delete"; id: string }
  | { type: "reminder/restore"; reminder: Reminder }
  | { type: "reminder/ring" }
  | { type: "reminder/done"; id: string }
  | { type: "reminder/snooze"; id: string; minutes: number }
  | { type: "upkeep/save"; upkeep: Upkeep }
  | { type: "upkeep/delete"; id: string }
  /** `note` is what was talked about. */
  | { type: "upkeep/done"; id: string; note?: string }
  | { type: "upkeep/undo"; upkeep: Upkeep }
  | { type: "record/save"; record: LifeRecord }
  | { type: "record/delete"; id: string }
  | { type: "shop/add"; items: LifeRecord[] }
  | { type: "shop/tick"; id: string }
  | { type: "advice/hush"; id: string; until: Day }
  | { type: "focus/log"; session: Omit<FocusSession, "date"> }
  | { type: "settings/set"; settings: Partial<Settings> }
  | { type: "day/gentle"; on: boolean }
  | { type: "day/restart" }
  | { type: "tasks/schedule"; due: Record<string, { due: Day | null; status: Status }> }
  | { type: "seen" }
  | { type: "replace"; state: State };

export const MAX_POINTS = 1000;
export const MAX_COST = 100_000;

const whole = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? Math.round(n) : min));

/** Done twice in a day, or on two devices, is once. Two months of one bill are two. */
const doneId = (u: Upkeep, today: Day) => `${u.id}:${u.fixed ? u.due : today}`;

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

function award(state: State, entry: Omit<LedgerEntry, "at" | "date">, now: Date): State {
  if (state.ledger.some((e) => e.key === entry.key)) return state;
  const date = dayOf(now, state.settings.timeZone);
  const room = Math.max(0, state.settings.coinCap - coinsEarnedOn(state, date));
  const coins = entry.type === "task" || entry.type === "habit" ? Math.min(entry.coins, room) : entry.coins;
  return { ...state, ledger: [...state.ledger, { ...entry, coins, at: now.toISOString(), date }] };
}

function apply(state: State, action: Action, now: Date): State {
  const today = dayOf(now, state.settings.timeZone);

  switch (action.type) {
    case "task/save": {
      const title = action.task.title.trim();
      if (!title) return state;
      // Status only changes through task/status, so saving a form can never pay out.
      const existing = state.tasks.find((t) => t.id === action.task.id);
      const task = {
        ...action.task,
        title,
        xp: whole(action.task.xp, 0, MAX_POINTS),
        coins: whole(action.task.coins, 0, MAX_POINTS),
        ...(existing && { status: existing.status, completedAt: existing.completedAt }),
      };
      return { ...state, tasks: upsert(state.tasks, task) };
    }
    case "task/status": {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task || task.status === action.status) return state;
      const done = action.status === "done";
      const next = {
        ...state,
        tasks: upsert(state.tasks, { ...task, status: action.status, completedAt: done ? now.toISOString() : null }),
      };
      return done
        ? award(next, { key: `task:${task.id}`, type: "task", sourceId: task.id, title: task.title, xp: task.xp, coins: task.coins }, now)
        : next;
    }
    case "task/subtask": {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      const subtasks = task.subtasks.map((s) => (s.id === action.subtaskId ? { ...s, done: !s.done } : s));
      // Finishing a step means the task has been started.
      const status = task.status === "todo" && subtasks.some((s) => s.done) ? "doing" : task.status;
      return { ...state, tasks: upsert(state.tasks, { ...task, subtasks, status }) };
    }
    case "task/delete":
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        reminders: state.reminders.filter((r) => r.taskId !== action.id),
      };

    case "habit/save": {
      const { habit } = action;
      const name = habit.name.trim();
      if (!name || (habit.frequency === "weekdays" && !habit.days.length)) return state;
      return {
        ...state,
        habits: upsert(state.habits, {
          ...habit, name,
          xp: whole(habit.xp, 0, MAX_POINTS),
          coins: whole(habit.coins, 0, MAX_POINTS),
        }),
      };
    }
    case "habit/toggle": {
      const habit = state.habits.find((h) => h.id === action.id);
      if (!habit) return state;
      if (hasLog(state, habit.id, action.date)) {
        return {
          ...state,
          habitLogs: state.habitLogs.filter((l) => !(l.habitId === habit.id && l.date === action.date)),
        };
      }
      if (!habit.active || action.date > today || !isDue(state, habit, action.date)) return state;
      return award(
        { ...state, habitLogs: [...state.habitLogs, { habitId: habit.id, date: action.date }] },
        { key: habitKey(habit, action.date), type: "habit", sourceId: habit.id, title: habit.name, xp: habit.xp, coins: habit.coins },
        now,
      );
    }
    case "habit/delete":
      return {
        ...state,
        habits: state.habits.filter((h) => h.id !== action.id),
        habitLogs: state.habitLogs.filter((l) => l.habitId !== action.id),
        minimum: state.minimum.map((m) => (m.habitId === action.id ? { ...m, habitId: null } : m)),
      };

    case "checkin/save": {
      const { checkIn } = action;
      if (checkIn.date > today) return state;
      const scale = (n: number | null) => (n === null ? null : whole(n, 1, 5));
      const clean = { ...checkIn, energy: scale(checkIn.energy), mood: scale(checkIn.mood) };
      const { date: _, ...answers } = clean;
      // Clearing the last answer clears the day, so an emptied journal page doesn't count as a check-in.
      const empty = Object.values(answers).every((v) => v === null || (typeof v === "string" ? !v.trim() : Array.isArray(v) && !v.length));
      return { ...state, checkIns: [...state.checkIns.filter((c) => c.date !== clean.date), ...(empty ? [] : [clean])] };
    }

    case "reward/save": {
      const name = action.reward.name.trim();
      if (!name) return state;
      return { ...state, rewards: upsert(state.rewards, { ...action.reward, name, cost: whole(action.reward.cost, 1, MAX_COST) }) };
    }
    case "reward/delete":
      // Redeemed rewards are part of the history; they can be hidden but not removed.
      if (isRedeemed(state, action.id)) return state;
      return { ...state, rewards: state.rewards.filter((r) => r.id !== action.id) };
    case "reward/redeem": {
      const reward = state.rewards.find((r) => r.id === action.id);
      if (!reward?.active || progression(state).coins < reward.cost) return state;
      return award(state, {
        key: `redemption:${action.redemptionId}`, type: "redemption", sourceId: reward.id,
        title: reward.name, xp: 0, coins: -reward.cost,
      }, now);
    }

    case "minimum/toggle": {
      const item = state.minimum.find((m) => m.id === action.id);
      if (!item) return state;
      const habit = linkedHabit(state, item, action.date);
      if (habit) return apply(state, { type: "habit/toggle", id: habit.id, date: action.date }, now);
      const done = state.minimumLogs[action.date] ?? [];
      return {
        ...state,
        minimumLogs: {
          ...state.minimumLogs,
          [action.date]: done.includes(item.id) ? done.filter((id) => id !== item.id) : [...done, item.id],
        },
      };
    }
    case "minimum/set":
      return { ...state, minimum: action.items };

    case "category/set": {
      const ids = new Set(action.categories.map((c) => c.id));
      const keep = <T extends { category: string | null }>(x: T) =>
        x.category && !ids.has(x.category) ? { ...x, category: null } : x;
      return { ...state, categories: action.categories, tasks: state.tasks.map(keep), habits: state.habits.map(keep) };
    }
    case "space/save": {
      const { space } = action;
      const name = space.name.trim();
      if (!name) return state;
      const before = state.spaces.find((s) => s.id === space.id);
      const stageSince = before && before.stage === space.stage ? before.stageSince : today;
      const classes = space.classes.filter((c) => c.start && c.end > c.start);
      return { ...state, spaces: upsert(state.spaces, { ...space, name, classes, stageSince }) };
    }
    case "space/delete": {
      // Tasks and notes outlive the thing they belonged to.
      const free = <T extends { spaceId: string | null }>(x: T) => (x.spaceId === action.id ? { ...x, spaceId: null } : x);
      return {
        ...state,
        spaces: state.spaces.filter((s) => s.id !== action.id), upkeep: state.upkeep.filter((u) => u.spaceId !== action.id), records: state.records.filter((r) => r.spaceId !== action.id || r.kind !== "target").map(free),
        tasks: state.tasks.map(free), notes: state.notes.map(free), focus: state.focus.map(free),
      };
    }
    case "note/save":
      // An emptied note is a deleted note, so closing a blank one leaves nothing behind.
      return action.note.text.trim()
        ? { ...state, notes: upsert(state.notes, action.note) }
        : { ...state, notes: state.notes.filter((n) => n.id !== action.note.id) };
    case "note/delete":
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };

    case "reminder/save": {
      const title = action.reminder.title.trim();
      const last = stampOf(now, state.settings.timeZone);
      const { date, time, repeat } = action.reminder;
      if (!title || !time || (repeat === "none" && `${date}T${time}` <= last)) return state;
      return { ...state, reminders: upsert(state.reminders, { ...action.reminder, title, last, waiting: false, snoozed: null }) };
    }
    case "reminder/delete":
      return { ...state, reminders: state.reminders.filter((r) => r.id !== action.id) };
    case "reminder/restore":
      // For undoing a delete: exactly as it was, even if it was waiting or snoozed.
      return { ...state, reminders: upsert(state.reminders, action.reminder) };
    case "reminder/ring": {
      const last = stampOf(now, state.settings.timeZone);
      if (!state.reminders.some((r) => isDueNow(state, r, now))) return state;
      return { ...state, reminders: state.reminders.map((r) => (isDueNow(state, r, now) ? { ...r, last, waiting: true, snoozed: null } : r)) };
    }
    case "reminder/done": {
      const reminder = state.reminders.find((r) => r.id === action.id);
      if (!reminder?.waiting) return state;
      return reminder.repeat === "none"
        ? { ...state, reminders: state.reminders.filter((r) => r.id !== action.id) }
        : { ...state, reminders: upsert(state.reminders, { ...reminder, waiting: false }) };
    }
    case "reminder/snooze": {
      const reminder = state.reminders.find((r) => r.id === action.id);
      if (!reminder?.waiting) return state;
      const snoozed = new Date(+now + action.minutes * 6e4).toISOString();
      return { ...state, reminders: upsert(state.reminders, { ...reminder, waiting: false, snoozed }) };
    }

    case "upkeep/save": {
      const title = action.upkeep.title.trim();
      if (!title || !(action.upkeep.every >= 1)) return state;
      return { ...state, upkeep: upsert(state.upkeep, { ...action.upkeep, title }) };
    }
    case "upkeep/delete":
      return { ...state, upkeep: state.upkeep.filter((u) => u.id !== action.id) };
    case "upkeep/done": {
      const u = state.upkeep.find((x) => x.id === action.id);
      if (!u) return state;
      const due = nextDue(u, today), id = doneId(u, today), amount = costOf(state, u);
      const record: LifeRecord = {
        id, date: today, amount, label: u.title, spaceId: u.spaceId, createdAt: now.toISOString(),
        ...(isPay(u) && amount > 0 ? { area: "money", kind: "saved", group: "" }
          // Talking twice in a day keeps what was written the first time.
          : isTalk(u) ? { area: u.area, kind: "talk", group: "", label: action.note?.trim() || (state.records.find((r) => r.id === id)?.label ?? "") }
          : amount > 0 ? { area: "money", kind: "expense", group: "Bills" } : { area: u.area, kind: "done", group: "" }),
      };
      return { ...state, upkeep: due ? upsert(state.upkeep, { ...u, due, last: today }) : state.upkeep.filter((x) => x.id !== u.id), records: upsert(state.records, record) };
    }
    case "upkeep/undo":
      // `upkeep` is how it was before it was done.
      return { ...state, upkeep: upsert(state.upkeep, action.upkeep), records: state.records.filter((r) => r.id !== doneId(action.upkeep, today)) };
    case "record/save":
      return { ...state, records: upsert(state.records, { ...action.record, label: action.record.label.trim() }) };
    case "record/delete":
      return { ...state, records: state.records.filter((r) => r.id !== action.id) };
    case "shop/add":
      return { ...state, records: action.items.reduce(upsert, state.records) };
    case "shop/tick": {
      const item = state.records.find((r) => r.id === action.id);
      if (!item) return state;
      const records = upsert<LifeRecord>(state.records, { ...item, date: today, kind: item.kind === "buy" ? "bought" : "buy" });
      const old = new Set(records.filter((r) => r.kind === "bought" && itemKey(r.label) === itemKey(item.label)).sort((a, b) => b.date.localeCompare(a.date)).slice(KEEP).map((r) => r.id));
      return { ...state, records: records.filter((r) => !old.has(r.id)) };
    }
    case "advice/hush": {
      const hushed = Object.fromEntries(Object.entries(state.settings.hushed).filter(([, until]) => until > today));
      return { ...state, settings: { ...state.settings, hushed: { ...hushed, [action.id]: action.until } } };
    }

    case "focus/log": {
      // The id is the start time, so two open tabs finishing the same timer record it once.
      const { session } = action;
      if (session.minutes < 1 || state.focus.some((f) => f.id === session.id)) return state;
      return { ...state, focus: [...state.focus, { ...session, date: dayOf(new Date(session.at), state.settings.timeZone) }] };
    }

    case "settings/set":
      return { ...state, settings: { ...state.settings, ...action.settings } };

    case "day/gentle":
      return { ...state, gentleDay: action.on ? today : null };
    case "day/restart": {
      const open = new Set(openToday(state, today).map((t) => t.id));
      return {
        ...state,
        tasks: state.tasks.map((t) => (open.has(t.id) ? { ...t, due: null, status: "todo" as const } : t)),
      };
    }
    case "tasks/schedule":
      return { ...state, tasks: state.tasks.map((t) => (action.due[t.id] ? { ...t, ...action.due[t.id] } : t)) };
    case "seen":
      return state.lastSeen === today ? state : { ...state, lastSeen: today };
    case "replace":
      return action.state;
  }
}

export const isRedeemed = (state: State, rewardId: string) =>
  state.ledger.some((e) => e.type === "redemption" && e.sourceId === rewardId);

/** The only way state changes. Pure apart from its inputs, so it is easy to test and to mirror on a server. */
export function reduce(state: State, action: Action, now: Date): State {
  let next = apply(state, action, now);
  if (next === state || action.type === "replace") return next;
  // A milestone can itself cause a level-up, so repeat until nothing new unlocks.
  for (let changed = true; changed; ) {
    changed = false;
    for (const m of MILESTONES) {
      if (next.ledger.some((e) => e.key === `milestone:${m.id}`) || m.value(next) < m.goal) continue;
      const points: Points = next.settings.points.milestone;
      next = award(next, { key: `milestone:${m.id}`, type: "milestone", sourceId: m.id, title: m.title, ...points }, now);
      changed = true;
    }
  }
  return next;
}
