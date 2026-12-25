import { external } from "./external";
import { play } from "./sound";
import type { Day, Habit, LifeRecord, Note, Reminder, Reward, Space, SpaceKind, Task, Upkeep } from "./types";

export type DialogContent =
  | { type: "task"; task?: Task; defaults?: Partial<Task> }
  | { type: "habit"; habit?: Habit }
  | { type: "habit-detail"; id: string }
  | { type: "check-in"; date?: Day }
  | { type: "reward"; reward?: Reward }
  | { type: "redeem"; id: string }
  | { type: "minimum" }
  | { type: "note"; note?: Note; defaults?: Partial<Note> }
  | { type: "reminder"; reminder?: Reminder; defaults?: Partial<Reminder> }
  | { type: "space"; kind: SpaceKind; space?: Space; defaults?: Partial<Space> }
  | { type: "focus"; taskId?: string; spaceId?: string }
  | { type: "upkeep"; upkeep?: Upkeep; defaults?: Partial<Upkeep> }
  | { type: "record"; record: LifeRecord }
  | { type: "fresh" }
  | { type: "welcome" };

export const dialog = external<{ id: number; open: boolean; content: DialogContent | null }>({ id: 0, open: false, content: null });
export function openDialog(content: DialogContent) {
  if (content.type === "fresh") play("warn");
  dialog.set({ id: dialog.get().id + 1, open: true, content });
}
export const closeDialog = () => dialog.set({ ...dialog.get(), open: false });

/** The Ctrl+K search and capture box. */
export const palette = external(false);

/** A question asked on top of whatever is open. */
export type Confirmation = { title: string; body: string; label: string; run: () => void };
export const confirmation = external<{ open: boolean; content: Confirmation | null }>({ open: false, content: null });
export function confirm(content: Confirmation) {
  play("warn");
  confirmation.set({ open: true, content });
}
