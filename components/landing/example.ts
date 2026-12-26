import { type Advice, advise } from "../../lib/advisor.ts";
import { addDays, relativeDay } from "../../lib/dates.ts";
import { newSpace, newTask, newUpkeep, starterState } from "../../lib/defaults.ts";
import { costOf, money } from "../../lib/money.ts";
import type { State, Task } from "../../lib/types.ts";
import { doneLabel, inWords, nextDue } from "../../lib/upkeep.ts";

const TODAY = "2026-03-12", AT = `${TODAY}T08:00:00Z`; // A Thursday. Fixed, so every build shows the same week.

/** A made-up person's morning. */
function morning(): State {
  const state = starterState(new Date(AT), { timeZone: "UTC", currency: "INR" });
  const early = `${addDays(TODAY, -40)}T08:00:00Z`;
  const task = (id: string, title: string, over: Partial<Task> = {}) => newTask(state.settings, { id, title, due: TODAY, difficulty: "moderate", createdAt: early, ...over });
  const upkeep = { createdAt: early, unit: "month" as const };
  return {
    ...state,
    spaces: [
      newSpace("person", { id: "kabir", name: "Kabir", createdAt: early }),
      newSpace("application", { id: "job", name: "Research assistant", detail: "Campus data lab", stage: "applied", stageSince: addDays(TODAY, -13), createdAt: early }),
      newSpace("goal", { id: "book", name: "Write a short story", createdAt: early }),
    ],
    tasks: [
      task("exam", "Statistics exam", { kind: "exam" }), task("slides", "Finish the slides", { priority: "high" }), task("call", "Call the dentist"),
      task("room", "Tidy the room", { priority: "low" }), task("photos", "Print the photos", { priority: "low" }),
      task("page", "Write the first page", { due: null, spaceId: "book", difficulty: "easy" }),
    ],
    upkeep: [
      newUpkeep(TODAY, { ...upkeep, id: "rent", area: "money", title: "Rent", fixed: true, start: addDays(TODAY, 2), due: addDays(TODAY, 2), lead: 3, amount: 9000 }),
      newUpkeep(TODAY, { ...upkeep, id: "kabir:talk", area: "relationships", title: "Catch up with Kabir", every: 2, unit: "week", last: addDays(TODAY, -23), due: addDays(TODAY, -9), spaceId: "kabir" }),
      newUpkeep(TODAY, { ...upkeep, id: "sheets", area: "home", title: "Change the bedsheets", every: 2, unit: "week", last: addDays(TODAY, -15), due: addDays(TODAY, -1) }),
    ],
  };
}

/** What the button says, and what happens after pressing it. The same words as components/areas/needs-you.tsx. */
function press(state: State, { action }: Advice): [label: string, result: string] | null {
  switch (action.type) {
    case "move": return [`Move ${action.moves.length} tasks`, `${action.moves.map((m) => `${m.task.title} to ${relativeDay(m.to, TODAY).replace("Tomorrow", "tomorrow")}`).join(". ")}.`];
    case "upkeep": {
      const u = state.upkeep.find((x) => x.id === action.id)!, cost = costOf(state, u);
      return [doneLabel(u), `${cost ? `${money(state, cost)} added to spending. ` : ""}Next ${inWords(nextDue(u, TODAY)!, TODAY)}.`];
    }
    case "schedule": return ["Do it today", `Added to today: ${action.task.title}.`];
    case "new-task": return [action.label, `Added to today: ${action.task.title}.`];
    default: return null; // The rest lead to other pages of the app.
  }
}

export const needs = () => {
  const state = morning();
  return advise(state, TODAY).flatMap((a) => {
    const [label, result] = press(state, a) ?? [];
    return label && result ? [{ id: a.id, area: a.area, title: a.title, reason: a.reason, label, result, later: a.score >= 70 ? "Back tomorrow." : "Back in 3 days." }] : [];
  });
};
