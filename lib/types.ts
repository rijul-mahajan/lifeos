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

export type Category = { id: string; name: string; color: number };

export type SpaceKind = "course" | "application" | "goal";
export type Stage = "saved" | "applied" | "interview" | "offer" | "closed";
/** A weekly class. `day` is 0 = Sunday … 6 = Saturday; times are "HH:MM". */
export type ClassTime = { day: number; start: string; end: string; place: string };

/** Something tasks, notes and focus time can belong to. One shape for all three kinds; unused fields stay empty. */
export type Space = {
  id: string;
  kind: SpaceKind;
  name: string;
  /** Course code, company, or why a goal matters. */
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
  points: {
    task: Record<Difficulty, Points>;
    habit: Record<HabitSize, Points>;
    milestone: Points;
  };
};

export type State = {
  version: 2;
  sample: boolean;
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
  focus: FocusSession[];
  minimum: MinimumItem[];
  minimumLogs: Record<Day, string[]>;
  /** The day "just the minimum" was switched on. It expires by itself at midnight. */
  gentleDay: Day | null;
  lastSeen: Day | null;
};
