"use client";

import { plural } from "@/components/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatTime, minutesOf } from "@/lib/dates";
import { useAppState, useNow } from "@/lib/store";
import type { Day } from "@/lib/types";
import { cn } from "@/lib/utils";

const TICKS = 96; // one every fifteen minutes
const HOURS = [[0, "12 am"], [6, "6 am"], [12, "Noon"], [18, "6 pm"]] as const;

/** The day as a ruler. Past ticks are lit, and each thing finished leaves a taller green one. */
export function DayLine({ today }: { today: Day }) {
  const { ledger, settings } = useAppState();
  const now = useNow();
  const current = Math.floor(minutesOf(now, settings.timeZone) / 15);
  const done = new Map<number, string[]>();
  let total = 0;
  for (const e of ledger) {
    if (e.date !== today || (e.type !== "task" && e.type !== "habit")) continue;
    const tick = Math.floor(minutesOf(new Date(e.at), settings.timeZone) / 15);
    done.set(tick, [...(done.get(tick) ?? []), `${formatTime(e.at, settings.timeZone)}  ${e.title}`]);
    total++;
  }

  return (
    <div role="img" aria-label={`${plural(total, "thing")} finished so far today`}>
      <div className="flex h-14 items-end justify-between">
        {Array.from({ length: TICKS }, (_, i) => {
          const items = done.get(i);
          const isNow = i === current;
          const tick = (
            <span
              key={i}
              className={cn("group/tick flex h-full items-end justify-center", items || isNow ? "z-1" : i % 2 === 1 && "max-sm:hidden")}
            >
              <span
                key={items?.length ?? 0}
                style={{ height: isNow ? 52 : items ? Math.min(52, 30 + items.length * 7) : i % 24 === 0 ? 20 : 12 }}
                className={cn(
                  "block origin-bottom rounded-full",
                  items ? "w-[3px] animate-[tick-in_0.6s_var(--ease-out)] bg-brand" : isNow ? "w-0.5 bg-primary" : "w-px",
                  !items && !isNow && (i < current ? "bg-tick-past" : "bg-tick"),
                )}
              />
            </span>
          );
          return items ? (
            <Tooltip key={i}>
              <TooltipTrigger asChild>{tick}</TooltipTrigger>
              <TooltipContent className="whitespace-pre">{items.join("\n")}</TooltipContent>
            </Tooltip>
          ) : tick;
        })}
      </div>
      <div aria-hidden className="relative mt-2 h-4 text-xs text-muted-foreground">
        {HOURS.map(([h, label]) => <span key={h} className="absolute" style={{ left: `${(h / 24) * 100}%` }}>{label}</span>)}
      </div>
    </div>
  );
}
