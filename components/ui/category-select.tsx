"use client";

import { Select } from "@/components/ui";
import { useAppState } from "@/lib/store";

export function CategorySelect({ value, onChange, ...props }: { id?: string; value: string | null; onChange: (id: string | null) => void }) {
  const { categories } = useAppState();
  return (
    <Select {...props} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">No category</option>
      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </Select>
  );
}
