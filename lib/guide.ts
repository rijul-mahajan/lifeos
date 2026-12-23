"use client";

import { external } from "./external";
import { HINTS } from "./help";

/** What this browser has already been shown. Kept apart from your data, so backups and "Start fresh" don't touch it. */
type Guide = { closed: string[] };
const KEY = "lifeos:guide";

/** Null until read, so hints never flash up and vanish. */
export const guide = external<Guide | null>(null);
/** The tour step on screen, or null when it isn't running. */
export const tour = external<number | null>(null);

function set(next: Guide) {
  guide.set(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {} // Blocked storage only means the welcome shows again next time.
}

/** True the first time LifeOS opens in this browser. */
export function loadGuide() {
  let saved: Guide | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {}
  const first = !Array.isArray(saved?.closed);
  set(first ? { closed: [] } : saved!);
  return first;
}

export function toggleHint(path: string) {
  const { closed } = guide.get()!;
  set({ closed: closed.includes(path) ? closed.filter((p) => p !== path) : [...closed, path] });
}
export const showAllHints = (on: boolean) => set({ closed: on ? [] : Object.keys(HINTS) });
