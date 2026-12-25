import { activity, AREA_IDS, AREAS, areaHref, isUp, QUIET_AFTER, sleepHours, spaceArea } from "./areas.ts";
import { openTasksOf } from "./agenda.ts";
import { addDays, daysBetween, dayOf, formatClock, formatDay, formatMinutes } from "./dates.ts";
import { openToday } from "./engine.ts";
import { bedtime, exercise, shortNights } from "./health.ts";
import { tooFull } from "./load.ts";
import { costOf, money, moneyMonth, potNote, potOf, potPlan, upkeepNow } from "./money.ts";
import { lastTopic } from "./people.ts";
import { reviewDue } from "./review.ts";
import { buyAgain, toBuy } from "./shopping.ts";
import { spaceHref } from "./spaces.ts";
import type { AreaId, Day, Reminder, State, Task } from "./types.ts";
import { cycleDays, inWords, isTalk, upkeepNote } from "./upkeep.ts";

/**
 * Reads everything and says what needs the person most, why, and the one thing that would deal with it.
 * Plain rules, so every suggestion can be explained and nothing leaves the browser.
 */
export type Advice = {
  /** Stays the same while the reason does, so "Not now" can be remembered. */
  id: string;
  area: AreaId | null;
  title: string;
  reason: string;
  score: number;
  action:
    | { type: "upkeep"; id: string }
    | { type: "minimum" }
    | { type: "move"; moves: { task: Task; to: Day }[] }
    | { type: "schedule"; task: Task }
    | { type: "new-task"; label: string; now: boolean; task: Partial<Task> }
    | { type: "reminder"; label: string; reminder: Partial<Reminder> }
    | { type: "open"; label: string; href: string };
};

/** After this long without a change, an application is worth a follow-up. */
export const QUIET_DAYS = 10;
/** A goal nothing has happened to for this long has stalled. */
const STALLED = 14;
/** Nor has anything gone towards this savings goal. */
const IDLE = 31;
const SHORT_NIGHT = 6;
const BED = "Get ready for bed";

export function advise(state: State, today: Day): Advice[] {
  const { pausedAreas, hushed, budget } = state.settings;
  const found: Advice[] = [];
  const dayAt = (at: string) => dayOf(new Date(at), state.settings.timeZone);

  const checkIn = state.checkIns.find((c) => c.date === today), slept = sleepHours(checkIn);
  const tired = slept !== null && slept < SHORT_NIGHT, low = checkIn?.energy != null && checkIn.energy <= 2;
  if ((tired || low) && state.gentleDay !== today && openToday(state, today).length > 0) {
    found.push({
      id: `low:${today}`, area: null, score: 100, title: "Make today lighter", action: { type: "minimum" },
      reason: `${tired ? `You slept about ${Math.round(slept * 10) / 10} hours` : "Your energy is low"}. The basics are enough, and the rest can wait.`,
    });
  }

  // A worn-out day has its own answer above, and today's basics are already all that's asked for.
  const full = tooFull(state, today, tired || low || state.gentleDay === today ? addDays(today, 1) : today);
  if (full) {
    const n = daysBetween(today, full.day), exams = full.tasks.filter((t) => t.kind === "exam").length, tasks = full.tasks.length - exams;
    const parts = [exams && (exams === 1 ? "an exam" : `${exams} exams`), tasks && `${tasks} ${tasks === 1 ? "task" : "tasks"}`, full.classes && `${full.classes} ${full.classes === 1 ? "class" : "classes"}`].filter((p): p is string => !!p);
    const list = new Intl.ListFormat("en").format(parts);
    found.push({
      id: `busy:${full.day}`, area: null, score: n ? 68 : 78, title: `${n === 0 ? "Today" : n === 1 ? "Tomorrow" : formatDay(full.day, { weekday: "long" })} is too full`,
      reason: `${list[0].toUpperCase()}${list.slice(1)}, more than you usually get through. ${full.moves.length === 1 ? "One of them" : `${full.moves.length} of them`} can wait.`,
      action: { type: "move", moves: full.moves },
    });
  }
  if (reviewDue(state, today)) {
    found.push({ id: `review:${today}`, area: null, score: 56, title: "Look back at your week", reason: "About five minutes: what went well, what slipped, and what matters next.", action: { type: "open", label: "Start", href: "/dashboard/review" } });
  }

  const nights = shortNights(state, today), bed = bedtime(state, today);
  if (nights && bed && !state.reminders.some((r) => r.title === BED && r.date >= today)) {
    found.push({
      id: `sleep:${today}`, area: "health", score: 62, title: "Go to bed earlier tonight",
      reason: `${nights.short} of your last ${nights.of} nights were short of ${formatMinutes(Math.round(state.settings.sleepTarget * 60))}. For your usual ${formatClock(bed.wake)} start, that's bed by ${formatClock(bed.time)}.`,
      action: { type: "reminder", label: "Remind me", reminder: { title: BED, date: bed.remind.slice(0, 10), time: bed.remind.slice(11) } },
    });
  }
  // Someone worn out needs rest, not a push.
  const move = exercise(state, today);
  if (move.behind && !tired && !low && state.gentleDay !== today) {
    found.push({
      id: `move:${today}`, area: "health", score: 47, title: `${formatMinutes(move.left)} of exercise to go this week`,
      reason: move.daysLeft === 1 ? "Today is the last day of the week. Some is better than none." : `About ${formatMinutes(move.perDay)} a day gets you there. A walk counts.`,
      action: { type: "open", label: "See your week", href: areaHref("health") },
    });
  }

  for (const u of upkeepNow(state)) {
    if (!isUp(u, today)) continue;
    const late = daysBetween(u.due, today), dated = u.fixed || u.unit === "once";
    found.push({
      id: `upkeep:${u.id}`, area: u.area, title: u.title, action: { type: "upkeep", id: u.id },
      reason: [upkeepNote(u, today), u.amount > 0 && money(state, costOf(state, u)), isTalk(u) && lastTopic(state, u.spaceId!)].filter(Boolean).join(". "),
      // Missing a date has consequences. A chore only gets more pressing the longer it's left, for its own rhythm.
      score: dated ? (late >= 0 ? 90 + Math.min(late, 9) : 75 + Math.max(late, -30)) : 50 + Math.min(20, (20 * late) / cycleDays(u)),
    });
  }

  const m = moneyMonth(state, today), month = today.slice(0, 7);
  const money$ = { area: "money" as const, action: { type: "open" as const, label: "See spending", href: areaHref("money") } };
  if (budget) {
    const used = m.used / budget;
    if (m.left < 0) found.push({ ...money$, id: `budget:over:${month}`, score: 72, title: "This month is over budget", reason: `By ${money(state, -m.left)}, counting bills still to come.` });
    else if (used > 0.5 && used > m.passed + 0.15) found.push({ ...money$, id: `budget:fast:${month}`, score: 52, title: "Spending is running ahead", reason: `${money(state, m.left)} left for ${m.daysLeft} ${m.daysLeft === 1 ? "day" : "days"}, about ${money(state, Math.floor(m.perDay))} a day.` });
  }
  // Once the whole month is over, which type did it is on the Money page.
  for (const g of budget && m.left < 0 ? [] : m.groups) {
    if (!g.limit) continue;
    if (g.amount > g.limit) found.push({ ...money$, id: `limit:over:${g.name}:${month}`, score: 60, title: `${g.name} is over its limit`, reason: `${money(state, g.amount)} of ${money(state, g.limit)} this month.` });
    else if (g.amount / g.limit > Math.max(0.75, m.passed + 0.15)) found.push({ ...money$, id: `limit:near:${g.name}:${month}`, score: 51, title: `${g.name} is close to its limit`, reason: `${money(state, g.limit - g.amount)} left for ${m.daysLeft} ${m.daysLeft === 1 ? "day" : "days"}.` });
  }

  const list = toBuy(state), out = buyAgain(state, today).filter((x) => x.low);
  const names = (items: { label: string }[]) => new Intl.ListFormat("en").format(items.length > 4 ? [...items.slice(0, 3).map((x) => x.label), `${items.length - 3} more`] : items.map((x) => x.label));
  if (list.length ? daysBetween(dayAt(list[0].createdAt), today) >= 2 : out.length > 1) {
    found.push({
      id: "shopping", area: "home", score: 46, action: { type: "open", label: "Open list", href: areaHref("home") },
      ...(list.length ? { title: `${list.length} ${list.length === 1 ? "thing" : "things"} to buy`, reason: `${names(list)}.` } : { title: "Time for a shop?", reason: `Probably running low, going by how often you buy them: ${names(out)}.` }),
    });
  }

  for (const s of state.spaces) {
    if (s.archived || (s.kind !== "goal" && s.kind !== "application")) continue;
    const next = openTasksOf(state, s.id)[0];
    if (s.kind === "application") {
      const days = daysBetween(s.stageSince, today);
      if (s.stage === "applied" && days >= QUIET_DAYS && !next) {
        found.push({
          id: `quiet:${s.id}`, area: "career", score: 55, title: `Follow up on ${s.name}`, reason: `${s.detail ? `${s.detail} has been quiet` : "It's been quiet"} for ${days} days.`,
          action: { type: "new-task", label: "Add to today", now: true, task: { title: `Follow up: ${s.name}`, spaceId: s.id, category: "career" } },
        });
      }
      continue;
    }
    const area = spaceArea(s) ?? "goals", pot = potOf(state, s);
    if (pot) {
      const action = { type: "open" as const, label: "Open it", href: spaceHref(s) }, idle = daysBetween(pot.last ?? dayAt(s.createdAt), today);
      if (!pot.left) found.push({ id: `full:${s.id}`, area, score: 58, title: pot.debt ? `“${s.name}” is paid off` : `You've saved enough for “${s.name}”`, reason: "Mark it as reached when you're ready.", action });
      else if (potPlan(pot, today).late) found.push({ id: `late:${s.id}`, area, score: 44, title: `“${s.name}” won't make its date`, reason: potNote(state, pot, today), action });
      else if (!pot.pay && idle >= IDLE) found.push({ id: `idle:${s.id}`, area, score: 43, title: `Put something towards “${s.name}”`, reason: `Nothing for ${inWords(pot.last ?? dayAt(s.createdAt), today).replace(" ago", "")}. ${potNote(state, pot, today)}.`, action });
      continue;
    }
    if (!next) {
      found.push({
        id: `step:${s.id}`, area, score: 45, title: `“${s.name}” needs a next step`, reason: "A goal without one tends to stay where it is. Make it small.",
        action: { type: "new-task", label: "Choose a step", now: false, task: { spaceId: s.id, category: "growth", due: today } },
      });
    } else if (!next.due) {
      const since = [s.createdAt, ...state.tasks.filter((t) => t.spaceId === s.id && t.completedAt).map((t) => t.completedAt!)].map(dayAt).sort().at(-1)!;
      if (daysBetween(since, today) >= STALLED) {
        found.push({ id: `stalled:${s.id}`, area, score: 42, title: next.title, reason: `The next step for “${s.name}”. Nothing has moved for ${daysBetween(since, today)} days.`, action: { type: "schedule", task: next } });
      }
    }
  }

  // Goals have their own rules above, and life admin is quiet when it's going well.
  for (const area of AREA_IDS) {
    if (area === "goals" || area === "admin" || found.some((a) => a.area === area)) continue;
    const last = activity(state, area).reduce((a, b) => (a > b ? a : b), "");
    if (last && daysBetween(last, today) >= QUIET_AFTER) {
      found.push({
        id: `quiet:${area}`, area, score: 35, title: `${AREAS[area].title} has gone quiet`, reason: `Nothing there for ${inWords(last, today).replace(" ago", "")}. Do one small thing, or pause it.`,
        action: { type: "open", label: "Take a look", href: areaHref(area) },
      });
    }
  }

  return found
    .filter((a) => !(a.area && pausedAreas.includes(a.area)) && !(hushed[a.id] > today))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** What the dashboard shows. More than this is a list, not advice. */
export const MOST_ADVICE = 3;
