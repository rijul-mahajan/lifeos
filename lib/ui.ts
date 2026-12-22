import { external } from "./external";
import type { Day, Habit, Reward, Task } from "./types";

export type Toast = {
  id: number;
  title: string;
  detail?: string;
  tone?: "done" | "milestone" | "error";
  action?: { label: string; run: () => void };
};

let nextId = 1;
export const toasts = external<Toast[]>([]);
export const dismiss = (id: number) => toasts.set(toasts.get().filter((t) => t.id !== id));
export function toast(t: Omit<Toast, "id">) {
  toasts.set([...toasts.get(), { ...t, id: nextId++ }].slice(-3));
}

export type DialogContent =
  | { type: "task"; task?: Task; defaults?: Partial<Task> }
  | { type: "habit"; habit?: Habit }
  | { type: "habit-detail"; id: string }
  | { type: "check-in"; date?: Day }
  | { type: "reward"; reward?: Reward }
  | { type: "redeem"; id: string }
  | { type: "minimum" }
  | { type: "fresh" }
  | { type: "confirm"; title: string; body: string; label: string; run: () => void };

export const dialog = external<{ id: number; open: boolean; content: DialogContent | null }>({ id: 0, open: false, content: null });
export const openDialog = (content: DialogContent) => dialog.set({ id: dialog.get().id + 1, open: true, content });
export const closeDialog = () => dialog.set({ ...dialog.get(), open: false });
