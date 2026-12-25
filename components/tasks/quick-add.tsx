"use client";

import { CornerDownLeft, Plus } from "lucide-react";
import { useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { categoryFor, newTask } from "@/lib/defaults";
import { dispatch, useAppState } from "@/lib/store";
import type { AreaId, Day, Task } from "@/lib/types";

/** Type a title, press Enter. Everything else can wait. */
export function QuickAdd({ due, placeholder, defaults, area }: { due: Day | null; placeholder: string; defaults?: Partial<Task>; area?: AreaId }) {
  const state = useAppState();
  const [title, setTitle] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        const category = area && categoryFor(state, area);
        if (category && !state.categories.includes(category)) dispatch({ type: "category/set", categories: [...state.categories, category] });
        dispatch({ type: "task/save", task: newTask(state.settings, { title, due, difficulty: "easy", ...(category && { category: category.id }), ...defaults }) });
        setTitle("");
      }}
      className="px-2"
    >
      <InputGroup className="h-12 border-0 bg-transparent shadow-none has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-transparent">
        <InputGroupAddon className="pr-1.5 group-focus-within/input-group:text-brand"><Plus className="size-[22px] p-0.5" /></InputGroupAddon>
        <InputGroupInput aria-label={placeholder} placeholder={placeholder} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} enterKeyHint="done" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton type="submit" size="sm" disabled={!title.trim()} className="disabled:opacity-0">Add<CornerDownLeft /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
