import type { State } from "./types";
import { parseState } from "./validate";

/**
 * Everything the app saves goes through this interface. lib/cloud.ts keeps it in the person's account. The one below
 * keeps it in this browser, for running LifeOS without Supabase.
 */
export interface DataStore {
  load(): Promise<State | null>;
  save(state: State): Promise<void>;
  /** Called when the data changes somewhere else, such as another tab or device. */
  subscribe(onChange: (state: State) => void): () => void;
}

export class DamagedDataError extends Error {}

export const KEY = "lifeos:state";

export const browserStore: DataStore = {
  async load() {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    let state: State | null = null;
    try {
      state = parseState(JSON.parse(raw));
    } catch {}
    if (!state) {
      localStorage.setItem(`${KEY}:damaged`, raw);
      throw new DamagedDataError();
    }
    return state;
  },
  async save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  },
  subscribe(onChange) {
    const listener = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const state = parseState(JSON.parse(e.newValue));
        if (state) onChange(state);
      } catch {} // Not LifeOS data. Keep what this tab has.
    };
    addEventListener("storage", listener);
    return () => removeEventListener("storage", listener);
  },
};
