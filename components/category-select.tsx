"use client";

import { Dot, OptionSelect } from "@/components/shared";
import { useAppState } from "@/lib/store";

export function CategorySelect({ value, onChange, none = "No category", ...props }: {
  id?: string; "aria-label"?: string; className?: string; none?: string; value: string | null; onChange: (id: string | null) => void;
}) {
  const { categories } = useAppState();
  return (
    <OptionSelect
      {...props}
      value={value ?? ""}
      onChange={(v) => onChange(v || null)}
      options={[{ value: "", label: none }, ...categories.map((c) => ({ value: c.id, label: <><Dot color={c.color} />{c.name}</> }))]}
    />
  );
}
