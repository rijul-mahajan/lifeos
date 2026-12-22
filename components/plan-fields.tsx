import { FormField } from "@/components/shared";
import { Input } from "@/components/ui/input";
import type { Plan } from "@/lib/types";

const FIELDS: { key: keyof Plan; label: string; placeholder: string }[] = [
  { key: "cue", label: "When, or after what?", placeholder: "After my first meal" },
  { key: "minimum", label: "Smallest version that counts", placeholder: "Five minutes" },
  { key: "obstacle", label: "What might get in the way?", placeholder: "It's raining" },
  { key: "fallback", label: "If that happens, I'll…", placeholder: "Stretch indoors instead" },
];

export function PlanFields({ plan, onChange }: { plan: Plan; onChange: (plan: Plan) => void }) {
  return FIELDS.map((f) => (
    <FormField key={f.key} label={f.label}>
      {(p) => <Input {...p} placeholder={f.placeholder} value={plan[f.key]} onChange={(e) => onChange({ ...plan, [f.key]: e.target.value })} />}
    </FormField>
  ));
}
