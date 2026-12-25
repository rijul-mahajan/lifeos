import { activity, AREA_IDS, AREAS, areaHref, isUp, money, moneyMonth, QUIET_AFTER, sleepHours, spaceArea } from "./areas.ts";
import { openTasksOf } from "./agenda.ts";
import { daysBetween, dayOf } from "./dates.ts";
import { openToday } from "./engine.ts";
import type { AreaId, Day, State, Task } from "./types.ts";
import { cycleDays, inWords, upkeepNote } from "./upkeep.ts";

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
    | { type: "schedule"; task: Task }
    | { type: "new-task"; label: string; now: boolean; task: Partial<Task> }
    | { type: "open"; label: string; href: string };
};

/** After this long without a change, an application is worth a follow-up. */
export const QUIET_DAYS = 10;
/** A goal nothing has happened to for this long has stalled. */
const STALLED = 14;
const SHORT_NIGHT = 6;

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

  for (const u of state.upkeep) {
    if (!isUp(u, today)) continue;
    const late = daysBetween(u.due, today), dated = u.fixed || u.unit === "once";
    found.push({
      id: `upkeep:${u.id}`, area: u.area, title: u.title, action: { type: "upkeep", id: u.id },
      reason: [upkeepNote(u, today), u.amount > 0 && money(state, u.amount)].filter(Boolean).join(". "),
      // Missing a date has consequences. A chore only gets more pressing the longer it's left, for its own rhythm.
      score: dated ? (late >= 0 ? 90 + Math.min(late, 9) : 75 + Math.max(late, -30)) : 50 + Math.min(20, (20 * late) / cycleDays(u)),
    });
  }

  if (budget) {
    const m = moneyMonth(state, today), used = (m.spent + m.bills) / budget;
    const money$ = { area: "money" as const, action: { type: "open" as const, label: "See spending", href: areaHref("money") } };
    if (m.left < 0) found.push({ ...money$, id: `budget:over:${today.slice(0, 7)}`, score: 72, title: "This month is over budget", reason: `By ${money(state, -m.left)}, counting bills still to come.` });
    else if (used > 0.5 && used > m.passed + 0.15) found.push({ ...money$, id: `budget:fast:${today.slice(0, 7)}`, score: 52, title: "Spending is running ahead", reason: `${money(state, m.left)} left for ${m.daysLeft} ${m.daysLeft === 1 ? "day" : "days"}, about ${money(state, Math.floor(m.perDay))} a day.` });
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
    const area = spaceArea(s) ?? "goals";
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
