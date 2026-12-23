"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { external } from "./external";
import { notify } from "./notify";
import { dispatch } from "./store";

export type Timer = {
  /** When it started. Also the id of the session it will record. */
  id: string;
  phase: "focus" | "break";
  minutes: number;
  /** Null while paused, when `left` holds the remaining milliseconds. */
  endsAt: number | null;
  left: number;
  taskId: string | null;
  spaceId: string | null;
};

const KEY = "lifeos:focus";
const MINUTE = 60_000;
export const breakFor = (minutes: number) => (minutes >= 50 ? 10 : 5);

export const timer = external<Timer | null>(null);

function parse(raw: string | null): Timer | null {
  try {
    const t = JSON.parse(raw ?? "null");
    return t && typeof t.id === "string" && Number.isFinite(t.left) && Number.isFinite(t.minutes) ? t : null;
  } catch {
    return null;
  }
}

function set(next: Timer | null) {
  timer.set(next);
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {} // Without storage the timer still runs, but not past a reload.
}

/** Picks up a timer from before a reload and follows changes made in other tabs. */
export function resumeTimer() {
  try {
    timer.set(parse(localStorage.getItem(KEY)));
  } catch {}
  const follow = (e: StorageEvent) => { if (e.key === KEY) timer.set(parse(e.newValue)); };
  addEventListener("storage", follow);
  return () => removeEventListener("storage", follow);
}

export const remaining = (t: Timer) => (t.endsAt === null ? t.left : Math.max(0, t.endsAt - Date.now()));

export function startFocus(minutes: number, taskId: string | null, spaceId: string | null) {
  set({ id: new Date().toISOString(), phase: "focus", minutes, endsAt: Date.now() + minutes * MINUTE, left: minutes * MINUTE, taskId, spaceId });
}

export function togglePause() {
  const t = timer.get();
  if (t) set(t.endsAt === null ? { ...t, endsAt: Date.now() + t.left } : { ...t, endsAt: null, left: remaining(t) });
}

const log = (t: Timer, minutes: number, at: number) =>
  dispatch({ type: "focus/log", session: { id: t.id, at: new Date(at).toISOString(), minutes, taskId: t.taskId, spaceId: t.spaceId } });

/** Ends early. Time already spent still counts. */
export function stopFocus() {
  const t = timer.get();
  if (t?.phase === "focus") log(t, Math.floor(t.minutes - remaining(t) / MINUTE), Date.now());
  set(null);
}

/** Called every second. Works from the clock, so sleeping or throttled tabs catch up correctly. */
export function tick() {
  const t = timer.get();
  if (!t?.endsAt || Date.now() < t.endsAt) return;
  if (t.phase === "break") {
    set(null);
    toast("Break's over", { description: "Ready when you are." });
    notify("Break's over", "Ready when you are.", "lifeos-focus");
    return;
  }
  log(t, t.minutes, t.endsAt);
  const pause = breakFor(t.minutes);
  const endsAt = t.endsAt + pause * MINUTE;
  set(endsAt > Date.now() ? { ...t, phase: "break", minutes: pause, endsAt, left: pause * MINUTE } : null);
  toast.success(`${t.minutes} minutes of focus`, { description: `Take ${pause} minutes away from the screen.` });
  notify(`${t.minutes} minutes of focus`, `Take ${pause} minutes away from the screen.`, "lifeos-focus", "finish");
}

/** The running timer with its time left, updated every second. */
export function useTimer() {
  const t = timer.use();
  const [, update] = useState(0);
  const running = !!t?.endsAt;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => update((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  if (!t) return null;
  const left = Math.ceil(remaining(t) / 1000);
  return { ...t, running, clock: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, fraction: 1 - left / (t.minutes * 60) };
}
