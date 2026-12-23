"use client";

import { Sparkles } from "lucide-react";
import { createElement } from "react";
import { toast } from "sonner";
import { cloudStore } from "./cloud";
import { connected } from "./config";
import { dayOf, daysBetween } from "./dates";
import { starterState } from "./defaults";
import { type Action, progression, reduce } from "./engine";
import { external } from "./external";
import { browserStore, DamagedDataError } from "./storage";
import { play, soundFor } from "./sound";
import type { State } from "./types";

const dataStore = connected ? cloudStore : browserStore;
const store = external<State | null>(null);

/** Days since the last visit, for the welcome-back note. */
export const away = external(0);

export const useLoaded = () => store.use() !== null;

/** For the error page, which has to hand over a backup whatever else is broken. */
export const backup = () => store.get();

/** Current state. Only use below the dashboard layout, which waits for loading. */
export function useAppState(): State {
  const state = store.use();
  if (!state) throw new Error("State read before it was loaded");
  return state;
}

let failing = false; // One sound when saving starts to fail, not one per letter typed.

const persist = (state: State) =>
  dataStore.save(state).then(() => { failing = false; }, () => {
    if (!failing) play("error");
    failing = true;
    toast.error("That change wasn't saved", {
      duration: 12_000,
      description: "Browser storage is full or blocked. Export a backup from Settings before closing this tab.",
    });
  });

export async function init() {
  if (store.get()) return;
  let state: State | null = null;
  try {
    state = await dataStore.load();
  } catch (e) {
    toast.error(e instanceof DamagedDataError ? "Your saved data couldn't be read" : "Browser storage is blocked", {
      duration: 12_000,
      description: e instanceof DamagedDataError
        ? "A copy was kept in this browser. LifeOS has started fresh for now."
        : "You can look around, but changes will be lost when this tab closes.",
    });
  }
  if (store.get()) return;
  const first = !state;
  state ??= starterState(new Date());
  const today = dayOf(new Date(), state.settings.timeZone);
  away.set(state.lastSeen ? daysBetween(state.lastSeen, today) : 0);
  store.set(state);
  if (first) persist(state);
  dataStore.subscribe((s) => store.set(s));
}

export function dispatch(action: Action) {
  const prev = store.get();
  if (!prev) return;
  const next = reduce(prev, action, new Date());
  if (next === prev) return;
  store.set(next);
  persist(next);
  const cue = soundFor(prev, next, action);
  if (cue) play(cue);
  if (action.type !== "replace") announce(prev, next, action);
}

const points = (xp: number, coins: number) =>
  [xp && `+${xp} XP`, coins && `+${coins} ${coins === 1 ? "coin" : "coins"}`].filter(Boolean).join("  ");

const celebrate = (title: string, description: string) =>
  toast(title, { description, icon: createElement(Sparkles, { className: "size-4 text-coin" }) });

/** Tells the user what an action earned, by comparing the ledger before and after. */
function announce(prev: State, next: State, action: Action) {
  const undo =
    action.type === "task/status" && action.status === "done"
      ? {
          label: "Undo",
          onClick: () => dispatch({
            type: "task/status", id: action.id,
            status: prev.tasks.find((t) => t.id === action.id)?.status ?? "todo",
          }),
        }
      : undefined;

  const earned = next.ledger.slice(prev.ledger.length);
  const main = earned.find((e) => e.type === "task" || e.type === "habit");
  if (main) {
    const listed = main.type === "task"
      ? next.tasks.find((t) => t.id === main.sourceId)?.coins
      : next.habits.find((h) => h.id === main.sourceId)?.coins;
    const capped = main.coins < (listed ?? 0);
    toast.success(main.title, {
      description: [points(main.xp, main.coins), capped && "Daily coin limit reached"].filter(Boolean).join(". "),
      action: undo,
    });
  } else if (undo) {
    toast.success("Done again", { description: "Points were already earned the first time.", action: undo });
  } else if (
    (action.type === "habit/toggle" && next.habitLogs.length < prev.habitLogs.length) ||
    (action.type === "task/status" && prev.tasks.some((t) => t.id === action.id && t.status === "done"))
  ) {
    toast("Marked as not done", { description: "You keep the points you earned." });
  }
  for (const e of earned) {
    if (e.type === "milestone") celebrate(`Milestone: ${e.title}`, points(e.xp, e.coins));
  }
  const level = progression(next).level;
  if (level > progression(prev).level) celebrate(`Level ${level}`, "You've moved up a level.");
}

/** One clock for the whole app. */
const clock = external(new Date());

/** Ticks every half minute and whenever the tab is looked at again. */
export function startClock() {
  const tick = () => clock.set(new Date());
  tick();
  const timer = setInterval(tick, 30_000);
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}

export const useNow = () => clock.use();

export function useToday() {
  const { timeZone } = useAppState().settings;
  return clock.use((now) => dayOf(now, timeZone));
}
