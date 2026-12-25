"use client";

import { Ellipsis, Pause, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Check, IconButton, PageHeader, Panel } from "@/components/shared";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskList } from "@/components/tasks/task-list";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { advise } from "@/lib/advisor";
import { AREAS, areaHref, habitsIn, metrics, tasksIn } from "@/lib/areas";
import { habitsDue, hasLog } from "@/lib/engine";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { AreaId } from "@/lib/types";
import { AdviceList } from "./needs-you";
import { LogPanel } from "./records";
import { UpkeepPanel } from "./upkeep";

/** The frame every area shares: what needs doing, how it's going, its own tools, then what comes round again. */
export function AreaPage({ area, action, children, tasks = true }: { area: AreaId; action?: ReactNode; children?: ReactNode; tasks?: boolean }) {
  const state = useAppState();
  const today = useToday();
  const { title, about } = AREAS[area];
  const { pausedAreas } = state.settings;
  const paused = pausedAreas.includes(area);
  const pause = () => dispatch({ type: "settings/set", settings: { pausedAreas: paused ? pausedAreas.filter((a) => a !== area) : [...pausedAreas, area] } });
  const advice = advise(state, today).filter((a) => a.area === area && a.id !== "shopping"); // The list itself is right there.
  const habits = habitsIn(state, area).filter((h) => habitsDue(state, today).includes(h));

  return (
    <>
      <PageHeader title={title} note={about}>
        {action}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><IconButton label="More" size="icon"><Ellipsis /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end"><DropdownMenuItem onSelect={pause}>{paused ? <Play /> : <Pause />}{paused ? "Resume this area" : "Pause this area"}</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </PageHeader>
      {paused && (
        <aside className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3">
          <p className="text-soft">Paused. Nothing here is suggested or counted as neglected.</p>
          <Button type="button" variant="outline" size="sm" onClick={pause}><Play />Resume</Button>
        </aside>
      )}
      <dl className="mb-5 grid gap-px overflow-hidden rounded-xl border bg-border shadow-panel sm:grid-cols-3">
        {metrics(state, area, today).map((m) => (
          <div key={m.label} className="min-w-0 bg-card px-5 py-3.5 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-4">
            <dt className="text-[13px] text-muted-foreground">{m.label}</dt>
            <dd className="font-semibold tracking-[-0.01em] wrap-anywhere tabular-nums max-sm:text-right sm:mt-1 sm:text-lg">{m.value}</dd>
          </div>
        ))}
      </dl>
      {advice.length > 0 && <Panel title="Needs you" className="mb-5"><AdviceList items={advice.slice(0, 3)} here={areaHref(area)} /></Panel>}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          {children}
          {tasks && (
            <Panel title="To do" className="overflow-clip">
              <TaskList tasks={tasksIn(state, area)} />
              <div className="border-t first:border-0"><QuickAdd due={null} area={area} placeholder="Add something to do" /></div>
            </Panel>
          )}
          {habits.length > 0 && (
            <Panel title="Habits today">
              <ul className="pb-3">{habits.map((h) => <li key={h.id} className="flex items-center gap-3.5 px-5 py-2"><Check checked={hasLog(state, h.id, today)} label={h.name} onChange={() => dispatch({ type: "habit/toggle", id: h.id, date: today })} />{h.name}</li>)}</ul>
            </Panel>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <LogPanel area={area} />
          <UpkeepPanel area={area} />
        </div>
      </div>
    </>
  );
}
