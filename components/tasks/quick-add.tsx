"use client";

import { CornerDownLeft, Plus } from "lucide-react";
import { useState } from "react";
import { newTask } from "@/lib/defaults";
import { dispatch, useAppState } from "@/lib/store";
import type { Day } from "@/lib/types";

/** Type a title, press Enter. Everything else can wait. */
export function QuickAdd({ due, placeholder }: { due: Day | null; placeholder: string }) {
  const { settings } = useAppState();
  const [title, setTitle] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        dispatch({ type: "task/save", task: newTask(settings, { title, due, difficulty: "easy" }) });
        setTitle("");
      }}
      className="group flex items-center gap-3.5 px-5"
    >
      <Plus aria-hidden className="size-[22px] shrink-0 p-0.5 text-ink-3 transition-colors group-focus-within:text-accent" />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        enterKeyHint="done"
        className="h-12 min-w-0 flex-1 bg-transparent outline-none max-sm:text-base"
      />
      <button type="submit" disabled={!title.trim()} className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-ink-2 transition duration-200 hover:bg-hover hover:text-ink disabled:opacity-0">
        Add<CornerDownLeft className="size-3.5" />
      </button>
    </form>
  );
}
