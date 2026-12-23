import type { Action } from "./engine";
import type { State } from "./types";
import { parseState } from "./validate";

/**
 * INTEGRATION POINT: database.
 *
 * Everything the app saves goes through this interface. To move to Supabase, write
 * another DataStore and export it as `dataStore` below. `save` also receives the action,
 * so a remote store can send one small change (see supabase/schema.sql, which has
 * matching functions for completing tasks, completing habits and redeeming rewards)
 * instead of the whole state.
 */
export interface DataStore {
  load(): Promise<State | null>;
  save(state: State, action: Action): Promise<void>;
  /** Called when the data changes somewhere else, such as another tab. */
  subscribe(onChange: (state: State) => void): () => void;
}

export class DamagedDataError extends Error {}

const KEY = "lifeos:state";

const browserStore: DataStore = {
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

export const dataStore = browserStore;
