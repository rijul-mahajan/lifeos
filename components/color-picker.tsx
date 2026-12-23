"use client";

import { CATEGORY_COLORS, Dot, IconButton, ToggleTip } from "@/components/shared";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup } from "@/components/ui/toggle-group";

const EMPTY = <span aria-hidden className="rounded-full border-[1.5px] border-current" />;

/** `none` allows no colour at all. `of` names the thing being coloured, for screen readers. */
export function ColorPicker({ value, onChange, of, none, variant = "outline" }: {
  value: number | null; onChange: (color: number | null) => void; of: string; none?: boolean; variant?: "outline" | "ghost";
}) {
  const name = value === null ? "None" : CATEGORY_COLORS[value % CATEGORY_COLORS.length];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton variant={variant} size="icon" label={`Colour of ${of}: ${name}`} tip={`Colour: ${name}`} className="[&_span]:size-2.5">{value === null ? EMPTY : <Dot color={value} />}</IconButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <ToggleGroup type="single" spacing={1} aria-label="Colour" value={value === null ? "none" : String(value)} onValueChange={(v) => v && onChange(v === "none" ? null : Number(v))} className="grid grid-cols-4">
          {CATEGORY_COLORS.map((label, i) => <ToggleTip key={label} value={String(i)} label={label} className="[&_span]:size-3"><Dot color={i} /></ToggleTip>)}
          {none && <ToggleTip value="none" label="No colour" className="text-muted-foreground [&_span]:size-3">{EMPTY}</ToggleTip>}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  );
}
