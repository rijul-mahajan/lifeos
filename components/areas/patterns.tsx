"use client";

import { Bar, Panel, plural } from "@/components/shared";
import { answered, ENOUGH, type Pattern, patterns } from "@/lib/patterns";
import { useAppState, useToday } from "@/lib/store";

export function PatternRow({ pattern: { about, yes, no } }: { pattern: Pattern }) {
  return (
    <li>
      <p className="font-medium">{about} is {yes.average > no.average ? "higher" : "lower"} {yes.label[0].toLowerCase()}{yes.label.slice(1)}</p>
      <dl className="mt-2 space-y-2 text-[13px]">
        {[yes, no].map((side) => (
          <div key={side.label}>
            <div className="mb-1 flex justify-between gap-3"><dt className="text-soft">{side.label} <span className="text-muted-foreground">({plural(side.days, "day")})</span></dt><dd className="shrink-0 tabular-nums">{side.average.toFixed(1)} of 5</dd></div>
            <Bar value={side.average / 5} label={`${side.label}, average ${about.toLowerCase()}`} />
          </div>
        ))}
      </dl>
    </li>
  );
}

/** What tends to go together in the check-ins. Says so when there isn't enough to tell. */
export function Patterns() {
  const state = useAppState();
  const today = useToday();
  const found = patterns(state, today), days = answered(state, today).length;
  return (
    <Panel title="What tends to go together">
      <div className="px-5 pb-5">
        {found.length > 0 ? (
          <>
            <ul className="space-y-6">{found.map((p) => <PatternRow key={p.id} pattern={p} />)}</ul>
            <p className="mt-5 text-[13px] text-muted-foreground">These go together in your check-ins. That doesn't mean one causes the other.</p>
          </>
        ) : days < ENOUGH ? (
          <>
            <Bar value={days / ENOUGH} label="Check-ins towards the first patterns" className="h-1.5" />
            <p className="mt-2.5 text-[13px] text-muted-foreground">{plural(days, "day")} of {ENOUGH} with energy or mood filled in. After that, LifeOS looks for what your better days have in common.</p>
          </>
        ) : <p className="text-[13px] text-muted-foreground">Nothing clear so far. LifeOS only mentions a pattern when the difference is big and shows up on plenty of days.</p>}
      </div>
    </Panel>
  );
}
