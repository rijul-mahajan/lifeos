import { addDays, dayOf } from "./dates.ts";
import type { Category, CheckIn, Day, Difficulty, Habit, HabitSize, MinimumItem, Note, Plan, Reminder, Reward, Settings, Space, SpaceKind, State, Task } from "./types.ts";

export const MEALS = [
  { id: "first", label: "First meal" },
  { id: "second", label: "Second meal" },
  { id: "third", label: "Third meal" },
  { id: "water", label: "Enough water" },
];

export const REWARD_CATEGORIES = ["Entertainment", "Gaming", "Food", "Shopping", "Experiences", "Personal treats"];

export const EMPTY_PLAN: Plan = { cue: "", minimum: "", obstacle: "", fallback: "" };

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  timeZone: null,
  theme: "dark",
  showStreaks: true,
  showThought: true,
  taskTarget: 3,
  habitTarget: 3,
  coinCap: 40,
  points: {
    task: {
      easy: { xp: 5, coins: 2 },
      moderate: { xp: 10, coins: 5 },
      difficult: { xp: 20, coins: 10 },
    },
    habit: { small: { xp: 5, coins: 2 }, moderate: { xp: 10, coins: 5 } },
    milestone: { xp: 50, coins: 25 },
  },
};

/** Split out of "Personal growth", which had become the home for coursework and job hunting too. */
export const LIFE_CATEGORIES: Category[] = [
  { id: "academics", name: "Academics", color: 2 },
  { id: "career", name: "Career and work", color: 3 },
];

export const DEFAULT_CATEGORIES: Category[] = [
  ...LIFE_CATEGORIES,
  { id: "hygiene", name: "Hygiene", color: 0 },
  { id: "health", name: "Physical health", color: 1 },
  { id: "sleep", name: "Sleep and routine", color: 2 },
  { id: "nutrition", name: "Nutrition", color: 3 },
  { id: "responsibilities", name: "Responsibilities", color: 4 },
  { id: "growth", name: "Personal growth", color: 5 },
  { id: "social", name: "Social life", color: 6 },
  { id: "home", name: "Home", color: 7 },
];

export const newId = () => crypto.randomUUID();

export const newTask = (settings: Settings, over: Partial<Task> & { difficulty?: Difficulty } = {}): Task => ({
  id: newId(), kind: "task", spaceId: null, title: "", description: "", category: null, priority: "medium", difficulty: "moderate",
  status: "todo", due: null, subtasks: [], plan: EMPTY_PLAN,
  createdAt: new Date().toISOString(), completedAt: null,
  ...settings.points.task[over.difficulty ?? "moderate"],
  ...over,
});

export const newHabit = (settings: Settings, over: Partial<Habit> & { size?: HabitSize } = {}): Habit => ({
  id: newId(), name: "", description: "", category: null, frequency: "daily", days: [1, 2, 3, 4, 5],
  size: "small", plan: EMPTY_PLAN, active: true, createdAt: new Date().toISOString(),
  ...settings.points.habit[over.size ?? "small"],
  ...over,
});

export const newReward = (over: Partial<Reward> = {}): Reward => ({
  id: newId(), name: "", description: "", cost: 30, category: "Entertainment", active: true,
  createdAt: new Date().toISOString(), ...over,
});

export const newCheckIn = (date: Day): CheckIn => ({
  date, sleep: "", wake: "", energy: null, mood: null, meals: [], activity: null, notes: "", wentWell: "", wentBadly: "", improve: "",
});

export const newSpace = (kind: SpaceKind, over: Partial<Space> = {}): Space => ({
  id: newId(), kind, name: "", detail: "", link: "", color: 0, due: null, classes: [], stage: "saved",
  stageSince: dayOf(new Date(), null), archived: false, createdAt: new Date().toISOString(), ...over,
});

export const newNote = (over: Partial<Note> = {}): Note => ({
  id: newId(), text: "", color: null, pinned: false, spaceId: null,
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...over,
});

export const newReminder = (today: Day, over: Partial<Reminder> = {}): Reminder => ({
  id: newId(), title: "", date: addDays(today, 1), time: "09:00", repeat: "none", taskId: null, last: "", waiting: false, snoozed: null, ...over,
});

/** The category a course's or application's tasks go under. */
export const SPACE_CATEGORY: Record<SpaceKind, string> = { course: "academics", application: "career", goal: "growth" };

const starterMinimum: MinimumItem[] = [
  { id: "min-hygiene", label: "Brush teeth", habitId: "teeth" },
  { id: "min-meal", label: "Eat a proper meal", habitId: "meal" },
  { id: "min-water", label: "Drink water", habitId: "water" },
  { id: "min-move", label: "Move for five minutes", habitId: "walk" },
  { id: "min-one", label: "Do one small thing", habitId: null },
];

/** A small, editable starting point: five habits, a daily minimum, a few rewards, no tasks. */
export function starterState(now: Date, settings: Partial<Settings> = {}): State {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const createdAt = now.toISOString();
  const habit = (over: Partial<Habit>) => newHabit(s, { createdAt, ...over });
  const plan = (cue: string, minimum: string): Plan => ({ ...EMPTY_PLAN, cue, minimum });
  return {
    version: 2,
    sample: false,
    settings: s,
    categories: DEFAULT_CATEGORIES,
    tasks: [],
    habits: [
      habit({ id: "teeth", name: "Brush teeth", category: "hygiene", plan: plan("After waking up", "Thirty seconds counts") }),
      habit({ id: "shower", name: "Shower", category: "hygiene", plan: plan("Before getting dressed", "Wash face and change clothes") }),
      habit({ id: "meal", name: "Eat a proper meal", category: "nutrition", plan: plan("", "Anything with some protein") }),
      habit({ id: "water", name: "Drink water", category: "nutrition", plan: plan("With each meal", "One full glass") }),
      habit({ id: "walk", name: "Walk outside", category: "health", size: "moderate", plan: plan("After the first meal", "Five minutes") }),
    ],
    habitLogs: [],
    checkIns: [],
    rewards: [
      newReward({ id: "gaming", name: "30 minutes of gaming", cost: 15, category: "Gaming", createdAt }),
      newReward({ id: "hour", name: "An hour of entertainment", cost: 30, category: "Entertainment", createdAt }),
      newReward({ id: "movie", name: "Movie night", cost: 60, category: "Entertainment", createdAt }),
      newReward({ id: "treat", name: "A personal treat", cost: 200, category: "Personal treats", createdAt }),
    ],
    ledger: [],
    spaces: [],
    notes: [],
    reminders: [],
    focus: [],
    minimum: starterMinimum,
    minimumLogs: {},
    gentleDay: null,
    lastSeen: null,
  };
}
