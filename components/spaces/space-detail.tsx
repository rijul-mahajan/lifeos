"use client";

import { Archive, ArchiveRestore, ChevronLeft, Ellipsis, Pencil, Plus, Timer, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { LogPanel } from "@/components/areas/records";
import { Talks } from "@/components/areas/people";
import { ExternalLinkText, NoteCard } from "@/components/notes/note-card";
import { Bar, Dot, EmptyState, IconButton, Panel, plural, RowButton } from "@/components/shared";
import { QuickAdd } from "@/components/tasks/quick-add";
import { TaskList } from "@/components/tasks/task-list";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { focusMinutes, openTasksOf } from "@/lib/agenda";
import { AREAS, areaHref } from "@/lib/areas";
import { addDays, daysBetween, formatClock, formatDay, formatMinutes, weekStart } from "@/lib/dates";
import { SPACE_CATEGORY } from "@/lib/defaults";
import { money, potNote, potOf } from "@/lib/money";
import { safeLink, SPACE_META } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Space } from "@/lib/types";
import { confirm, openDialog } from "@/lib/ui";
import { everyLabel, inWords, isPay, isTalk, upkeepNote } from "@/lib/upkeep";
import { StageSelect } from "./stage-select";

const ARCHIVE = { course: ["Mark as finished", "Bring back"], goal: ["Mark as reached", "Reopen"] };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex items-baseline justify-between gap-4 py-2"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 text-right">{children}</dd></div>;
}

export function SpaceDetail({ space }: { space: Space }) {
  const state = useAppState();
  const today = useToday();
  const router = useRouter();
  const { page, title, noun } = SPACE_META[space.kind];
  const open = openTasksOf(state, space.id);
  const done = state.tasks.filter((t) => t.spaceId === space.id && t.status === "done").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const notes = state.notes.filter((n) => n.spaceId === space.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  const total = focusMinutes(state, (f) => f.spaceId === space.id);
  const week = focusMinutes(state, (f) => f.spaceId === space.id && f.date >= weekStart(today));
  const upkeep = state.upkeep.filter((u) => u.spaceId === space.id);
  const pot = potOf(state, space);
  const goalArea = space.kind === "goal" ? space.area : null;
  const defaults = { spaceId: space.id, category: SPACE_CATEGORY[space.kind] };

  const remove = () => confirm({
    title: `Delete “${space.name}”?`, label: "Delete",
    body: "Its tasks and notes stay in LifeOS. They just won't be grouped here any more.",
    run: () => { dispatch({ type: "space/delete", id: space.id }); router.replace(page); },
  });

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3 text-soft"><Link href={page}><ChevronLeft />{title}</Link></Button>
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-3 text-[28px] leading-tight font-semibold tracking-[-0.03em] wrap-anywhere [&>span]:size-2.5"><Dot color={space.color} />{space.name}</h1>
          {space.detail && <p className="mt-1 text-soft">{space.detail}</p>}
          {space.link && <p className="mt-1.5 text-[13px]"><ExternalLinkText href={safeLink(space.link)} /></p>}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => openDialog({ type: "focus", spaceId: space.id })}><Timer />Focus</Button>
          <Button type="button" variant="outline" onClick={() => openDialog({ type: "space", kind: space.kind, space })}><Pencil />Edit</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><IconButton label="More" size="icon"><Ellipsis /></IconButton></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(space.kind === "course" || space.kind === "goal") && (
                <>
                  <DropdownMenuItem onSelect={() => dispatch({ type: "space/save", space: { ...space, archived: !space.archived } })}>{space.archived ? <ArchiveRestore /> : <Archive />}{ARCHIVE[space.kind][Number(space.archived)]}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem variant="destructive" onSelect={remove}><Trash2 />Delete {noun}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          {space.kind === "person" && <Talks person={space} />}
          <Panel title={space.kind === "course" ? "Work" : space.kind === "person" ? "To do" : "Steps"} className="overflow-clip" action={<Button type="button" variant="ghost" size="sm" className="-mr-3 text-soft" onClick={() => openDialog({ type: "task", defaults: space.kind === "course" ? { ...defaults, kind: "assignment" } : defaults })}><Plus />{space.kind === "course" ? "Assignment or exam" : "With details"}</Button>}>
            {open.length > 0 && <TaskList tasks={open} hideSpace />}
            {!open.length && !done.length && <EmptyState title={space.kind === "goal" ? "What's the first small step?" : "Nothing to do here yet."} />}
            <div className="border-t"><QuickAdd due={null} defaults={defaults} placeholder={space.kind === "course" || space.kind === "person" ? "Add something to do" : "Add a step"} /></div>
            {done.length > 0 && (
              <section className="border-t">
                <h3 className="flex justify-between px-5 pt-4 pb-1 text-[13px] font-medium text-muted-foreground">Done<span className="tabular-nums">{done.length}</span></h3>
                <TaskList tasks={done.slice(0, 8)} hideSpace />
              </section>
            )}
          </Panel>
          <section>
            <div className="mb-2.5 flex items-center justify-between pl-1">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Notes</h2>
              <Button type="button" variant="ghost" size="sm" className="text-soft" onClick={() => openDialog({ type: "note", defaults: { spaceId: space.id } })}><Plus />Note</Button>
            </div>
            {notes.length ? <div className="grid gap-3.5 sm:grid-cols-2">{notes.map((n) => <NoteCard key={n.id} note={n} hideSpace />)}</div>
              : <p className="rounded-xl border border-dashed px-5 py-7 text-center text-[13px] text-muted-foreground">{space.kind === "course" ? "Lecture notes, links and definitions can live here." : space.kind === "person" ? "Gift ideas, stories and things to ask about can live here." : "Research, links and thoughts can live here."}</p>}
          </section>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-5">
        <Panel title="At a glance" action={space.kind === "person" && <Button type="button" variant="ghost" size="sm" className="-mr-3 text-soft" onClick={() => openDialog({ type: "upkeep", defaults: { area: "relationships", spaceId: space.id, unit: "year", fixed: true, lead: 7 } })}><Plus />Date to remember</Button>}>
          <div className="px-5 pb-4">
            {pot && (
              <div className="pb-3">
                <p className="mb-2.5 text-2xl font-semibold tracking-[-0.03em] tabular-nums">{money(state, pot.done)}<span className="text-sm font-normal tracking-normal text-muted-foreground"> {pot.debt ? "paid of" : "of"} {money(state, pot.target)}</span></p>
                <Bar value={pot.done / pot.target} label={pot.debt ? "Paid off" : "Saved"} className="h-1.5" />
                <p className="mt-2.5 text-[13px] text-muted-foreground">{potNote(state, pot, today)}</p>
              </div>
            )}
            {space.kind === "goal" && !pot && open.length + done.length > 0 && (
              <div className="pb-3">
                <p className="mb-2.5 text-2xl font-semibold tracking-[-0.03em] tabular-nums">{done.length}<span className="text-sm font-normal tracking-normal text-muted-foreground"> of {plural(open.length + done.length, "step")}</span></p>
                <Bar value={done.length / (open.length + done.length)} label="Progress towards this goal" className="h-1.5" />
              </div>
            )}
            <dl className="divide-y text-[13px]">
              {space.archived && <Row label="Status">{space.kind === "goal" ? "Reached" : "Finished"}</Row>}
              {space.kind === "application" && <div className="flex items-center justify-between gap-4 py-2"><dt className="text-muted-foreground">Stage</dt><dd><StageSelect space={space} /></dd></div>}
              {goalArea && <Row label="Area"><Link href={areaHref(goalArea)} className="hover:underline">{AREAS[goalArea].title}</Link></Row>}
              {upkeep.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 py-2">
                  <dt className="min-w-0"><RowButton onClick={() => openDialog({ type: "upkeep", upkeep: u })} className="text-[13px]"><span className="block">{isTalk(u) ? everyLabel(u) : isPay(u) ? `${money(state, u.amount)} ${everyLabel(u).toLowerCase()}` : u.title}</span><span className="block text-muted-foreground">{isTalk(u) ? u.last ? `Last talked ${inWords(u.last, today)}` : "Not talked yet" : pot && !pot.left ? "Finished" : upkeepNote(u, today)}</span></RowButton></dt>
                </div>
              ))}
              {space.kind === "application" && <Row label="In this stage">{daysBetween(space.stageSince, today) ? plural(daysBetween(space.stageSince, today), "day") : "Since today"}</Row>}
              {space.due && <Row label={space.kind === "goal" ? "Aim for" : "Apply by"}>{formatDay(space.due, { month: "short", day: "numeric", year: "numeric" })}</Row>}
              {[...space.classes].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7) || a.start.localeCompare(b.start)).map((c, i) => (
                <Row key={i} label={formatDay(addDays("2024-01-07", c.day), { weekday: "long" })}>{formatClock(c.start)} to {formatClock(c.end)}{c.place && <span className="block truncate text-muted-foreground">{c.place}</span>}</Row>
              ))}
              <Row label="Focus this week">{week ? formatMinutes(week) : "None yet"}</Row>
              {total > week && <Row label="Focus in total">{formatMinutes(total)}</Row>}
            </dl>
          </div>
        </Panel>
        {pot && <LogPanel area="money" space={space} />}
        </div>
      </div>
    </>
  );
}
