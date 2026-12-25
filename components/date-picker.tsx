"use client";

import { CalendarIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Tip } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, dayOf } from "@/lib/dates";
import type { Day } from "@/lib/types";
import { cn } from "@/lib/utils";

// The calendar speaks local Dates. Noon keeps a day intact where clocks change at midnight.
const toDate = (day: Day) => new Date(`${day}T12:00:00`);

const MONTH_BUTTONS = {
  PreviousMonthButton: (props: ComponentProps<"button">) => <Tip label="Previous month"><button {...props} /></Tip>,
  NextMonthButton: (props: ComponentProps<"button">) => <Tip label="Next month"><button {...props} /></Tip>,
};

export function DatePicker({ value, onChange, today, max, years, children, ...props }: Omit<ComponentProps<typeof Button>, "value" | "onChange"> & {
  value: Day | null; onChange: (day: Day) => void; today: Day; max?: Day;
  /** Adds menus for the month and year, for dates far ahead. */
  years?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? toDate(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" {...props} className={cn("justify-start font-normal", !value && "text-muted-foreground", props.className)}>
          <CalendarIcon className="text-muted-foreground" />{children}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          required
          autoFocus
          components={MONTH_BUTTONS}
          weekStartsOn={1}
          {...(years && { captionLayout: "dropdown" as const, startMonth: toDate(today), endMonth: toDate(addDays(today, 365 * 15)) })}
          today={toDate(today)}
          selected={selected}
          defaultMonth={selected ?? toDate(today)}
          disabled={max ? { after: toDate(max) } : undefined}
          onSelect={(date) => { onChange(dayOf(date, null)); setOpen(false); }}
        />
      </PopoverContent>
    </Popover>
  );
}
