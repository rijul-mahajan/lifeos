/** Calendar date in the user's time zone, "YYYY-MM-DD". */
export type Day = string;

export type Priority = "low" | "medium" | "high";
export type Difficulty = "easy" | "moderate" | "difficult";
export type Status = "todo" | "doing" | "done";
export type Frequency = "daily" | "weekdays" | "weekly";
export type HabitSize = "small" | "moderate";
export type Theme = "dark" | "light" | "system";

export type Points = { xp: number; coins: number };

export type Subtask = { id: string; title: string; done: boolean };

/** Optional "when, how small, and what if" plan. Every field may be blank. */
export type Plan = { cue: string; minimum: string; obstacle: string; fallback: string };

/** Assignments and exams are tasks that belong to a course, so they show up everywhere tasks do. */
export type TaskKind = "task" | "assignment" | "exam";

export type Task = {
  id: string;
  kind: TaskKind;
  /** The course, application or goal this belongs to. */
  spaceId: string | null;
  title: string;
  description: string;
  category: string | null;
  priority: Priority;
  difficulty: Difficulty;
  status: Status;
  due: Day | null;
  xp: number;
  coins: number;
  subtasks: Subtask[];
  plan: Plan;
  createdAt: string;
  completedAt: string | null;
};

export type Habit = {
  id: string;
  name: string;
  description: string;
  category: string | null;
  frequency: Frequency;
  /** 0 = Sunday … 6 = Saturday. Only used when frequency is "weekdays". */
  days: number[];
  size: HabitSize;
  xp: number;
  coins: number;
  plan: Plan;
  active: boolean;
  createdAt: string;
};

export type HabitLog = { habitId: string; date: Day };

/** One per day. `notes` is the journal entry, so checking in and journaling never ask for the same thing twice. */
export type CheckIn = {
  date: Day;
  sleep: string;
  wake: string;
  energy: number | null;
  mood: number | null;
  meals: string[];
  activity: boolean | null;
  notes: string;
  wentWell: string;
  wentBadly: string;
  improve: string;
};

export type Reward = {
  id: string;
  name: string;
  description: string;
  cost: number;
  category: string;
  active: boolean;
  createdAt: string;
};

/**
 * One row per point change. Balances are always the sum of this list, and `key`
 * is unique, so the same completion can never pay out twice.
 */
export type LedgerEntry = Points & {
  key: string;
  type: "task" | "habit" | "milestone" | "redemption";
  sourceId: string;
  title: string;
  at: string;
  date: Day;
};

/** The ten parts of a life LifeOS looks after. The ids are also the page addresses. */
export type AreaId = "health" | "mind" | "career" | "money" | "relationships" | "growth" | "home" | "goals" | "leisure" | "admin";

/** `area` is where its tasks and habits count. Empty means nowhere in particular. */
export type Category = { id: string; name: string; color: number; area: AreaId | "" };

export type SpaceKind = "course" | "application" | "goal" | "person";
export type Stage = "saved" | "applied" | "interview" | "offer" | "closed";
/** A weekly class. `day` is 0 = Sunday … 6 = Saturday; times are "HH:MM". */
export type ClassTime = { day: number; start: string; end: string; place: string };

/** Something tasks, notes and focus time can belong to. One shape for every kind; unused fields stay empty. */
export type Space = {
  id: string;
  kind: SpaceKind;
  name: string;
  /** Only goals choose one. The other kinds always belong to the same area; see lib/areas.ts. */
  area: AreaId | null;
  /** Course code, company, why a goal matters, or how you know someone. */
  detail: string;
  link: string;
  color: number;
  due: Day | null;
  classes: ClassTime[];
  stage: Stage;
  stageSince: Day;
  /** Course finished, goal reached. */
  archived: boolean;
  createdAt: string;
};

export type Unit = "day" | "week" | "month" | "year" | "once";
/** Something that comes round again: a chore, a bill, a check-up, catching up with someone. */
export type Upkeep = {
  id: string;
  area: AreaId;
  title: string;
  every: number;
  unit: Unit;
  /** Keeps its own dates, like a bill or birthday. Otherwise it counts from when it was last done. */
  fixed: boolean;
  /** The first date. Later fixed dates are worked out from it. */
  start: Day;
  due: Day;
  last: Day | null;
  /** Days before `due` it's worth mentioning. */
  lead: number;
  /** What it costs. Doing it records the spending. 0 when it's free. */
  amount: number;
  /** The person it's about. It goes when they do. */
  spaceId: string | null;
  createdAt: string;
};

export type RecordKind = "expense" | "income" | "workout" | "weight" | "practice" | "moment" | "done"
  /** Money in and out of a goal, and how much that goal needs. */
  | "saved" | "withdrawn" | "target"
  | "talk"
  /** On the shopping list, and off it again. Ticking turns one into the other. */
  | "buy" | "bought";
/** Something that happened on a day, usually with a number. What the number means depends on `kind`. */
export type LifeRecord = {
  id: string;
  area: AreaId;
  kind: RecordKind;
  date: Day;
  amount: number;
  label: string;
  /** What kind of spending. For a target, "save" or "debt". "start" is what was already saved. */
  group: string;
  spaceId: string | null;
  createdAt: string;
};

/** The first line is the title. A note containing a link doubles as a bookmark. */
export type Note = {
  id: string; text: string; color: number | null; pinned: boolean; spaceId: string | null; createdAt: string; updatedAt: string;
};

export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly";
export type Reminder = {
  id: string;
  title: string;
  /** First occurrence, in the user's time zone. */
  date: Day;
  time: string;
  repeat: Repeat;
  taskId: string | null;
  /** Local "YYYY-MM-DDTHH:MM". Occurrences up to here have rung or were already past. */
  last: string;
  /** Rang and not yet dealt with. */
  waiting: boolean;
  snoozed: string | null;
};

export type FocusSession = { id: string; at: string; date: Day; minutes: number; taskId: string | null; spaceId: string | null };

/** When linked to a habit, checking one checks the other. */
export type MinimumItem = { id: string; label: string; habitId: string | null };

export type Settings = {
  name: string;
  timeZone: string | null;
  theme: Theme;
  showStreaks: boolean;
  showThought: boolean;
  taskTarget: number;
  habitTarget: number;
  coinCap: number;
  /** Like "INR". Empty shows plain numbers. */
  currency: string;
  /** To spend in a month. 0 is no budget. */
  budget: number;
  /** Most to spend in a month on one type of spending. */
  limits: Record<string, number>;
  weightUnit: "kg" | "lb";
  /** Minutes a week. 0 is no target. */
  exerciseTarget: number;
  /** Hours a night. 0 is no target. */
  sleepTarget: number;
  /** 0 = Sunday … 6 = Saturday. -1 never asks. */
  reviewDay: number;
  lastReview: Day | null;
  /** Left alone on purpose, so nothing there is suggested. */
  pausedAreas: AreaId[];
  /** Suggestions put off with "Not now", and the day they may come back. */
  hushed: Record<string, Day>;
  points: {
    task: Record<Difficulty, Points>;
    habit: Record<HabitSize, Points>;
    milestone: Points;
  };
};

export type State = {
  version: 2;
  settings: Settings;
  categories: Category[];
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  checkIns: CheckIn[];
  rewards: Reward[];
  ledger: LedgerEntry[];
  spaces: Space[];
  notes: Note[];
  reminders: Reminder[];
  upkeep: Upkeep[];
  records: LifeRecord[];
  focus: FocusSession[];
  minimum: MinimumItem[];
  minimumLogs: Record<Day, string[]>;
  /** The day "just the minimum" was switched on. It expires by itself at midnight. */
  gentleDay: Day | null;
  lastSeen: Day | null;
};
