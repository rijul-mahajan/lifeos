"use client";

import type { ComponentProps } from "react";
import { Dot, OptionSelect } from "@/components/shared";
import { useAppState } from "@/lib/store";

const ORDER = { course: 0, application: 1, goal: 2, person: 3 };

/** Pick the course, application, goal or person something belongs to. */
export function SpaceSelect({ value, onChange, before = [{ value: "", label: "Nothing in particular" }], ...props }: Omit<ComponentProps<typeof OptionSelect>, "options" | "value" | "onChange"> & {
  value: string | null; onChange: (id: string | null) => void; before?: ComponentProps<typeof OptionSelect>["options"];
}) {
  const { spaces } = useAppState();
  const options = spaces.filter((s) => s.id === value || (!s.archived && s.stage !== "closed")).sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  return (
    <OptionSelect
      {...props}
      value={value ?? ""}
      onChange={(id) => onChange(id || null)}
      options={[...before, ...options.map((s) => ({ value: s.id, label: <span className="inline-flex min-w-0 items-center gap-2"><Dot color={s.color} /><span className="truncate">{s.name}</span></span> }))]}
    />
  );
}
