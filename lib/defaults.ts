import type { Category, Difficulty, Habit, HabitSize, MinimumItem, Plan, Reward, Settings, State, Task } from "./types.ts";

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

export const DEFAULT_CATEGORIES: Category[] = [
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
  id: newId(), title: "", description: "", category: null, priority: "medium", difficulty: "moderate",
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
    version: 1,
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
    minimum: starterMinimum,
    minimumLogs: {},
    gentleDay: null,
    lastSeen: null,
  };
}
