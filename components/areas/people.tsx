"use client";

import { AnimatePresence } from "motion/react";
import { Check, Gift, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Collapse, Dot, EmptyState, Panel, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, relativeDay } from "@/lib/dates";
import { newRecord, SPACE_CATEGORY } from "@/lib/defaults";
import { lastTopic, talksWith } from "@/lib/people";
import { spaceHref } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Space } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { isTalk, upkeepNote } from "@/lib/upkeep";
import { cn } from "@/lib/utils";
import { finish } from "./needs-you";

export function People() {
  const state = useAppState();
  const today = useToday();
  const touch = (id: string) => state.upkeep.find((u) => u.spaceId === id && isTalk(u));
  const people = state.spaces.filter((s) => s.kind === "person").sort((a, b) => (touch(a.id)?.due ?? "9999").localeCompare(touch(b.id)?.due ?? "9999") || a.name.localeCompare(b.name));
  return (
    <Panel title="People">
      {people.length === 0 && <EmptyState title="Add someone you don't want to lose touch with. LifeOS remembers when you last talked."><Button type="button" variant="outline" onClick={() => openDialog({ type: "space", kind: "person" })}><Plus />Add person</Button></EmptyState>}
      <ul className={cn(people.length > 0 && "pb-2")}>
        {people.map((s) => {
          const u = touch(s.id), due = !!u && u.due <= today, topic = lastTopic(state, s.id);
          return (
            <li key={s.id} className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-accent">
              <Link href={spaceHref(s)} className="min-w-0 flex-1 rounded-sm">
                <span className="flex items-center gap-2.5 font-medium"><Dot color={s.color} /><span className="truncate">{s.name}</span></span>
                <span className={cn("block truncate pl-4 text-[13px]", due ? "text-brand" : "text-muted-foreground")}>{u ? upkeepNote(u, today) : s.detail || "No rhythm set"}</span>
                {topic && <span className="block truncate pl-4 text-[13px] text-muted-foreground">{topic}</span>}
              </Link>
              {u && <Button type="button" variant={due ? "outline" : "ghost"} size="sm" aria-label={`Talked to ${s.name}`} className={cn(!due && "text-muted-foreground")} onClick={() => finish(state, u, today)}><Check />Talked</Button>}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** Birthdays and other dates in the next three months, early enough to plan something. */
export function ComingUp() {
  const state = useAppState();
  const today = useToday();
  const dates = state.upkeep.filter((u) => u.spaceId && u.area === "relationships" && !isTalk(u) && u.due <= addDays(today, 90)).sort((a, b) => a.due.localeCompare(b.due));
  if (!dates.length) return null;
  return (
    <Panel title="Coming up">
      <ul className="pb-2">
        {dates.map((u) => (
          <li key={u.id} className="flex items-center gap-3 px-5 py-2">
            <RowButton onClick={() => openDialog({ type: "upkeep", upkeep: u })} className="min-w-0 flex-1">
              <span className="block truncate font-medium">{u.title}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{upkeepNote(u, today)}</span>
            </RowButton>
            <Button
              type="button" variant="outline" size="sm" aria-label={`Plan something for ${u.title}`}
              onClick={() => { const early = addDays(u.due, -3); openDialog({ type: "task", defaults: { title: `Get ready for ${u.title}`, spaceId: u.spaceId, category: SPACE_CATEGORY.person, due: early > today ? early : today } }); }}
            ><Gift />Plan</Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** On a person's page: say you talked, note what about, and look back. */
export function Talks({ person }: { person: Space }) {
  const state = useAppState();
  const today = useToday();
  const [note, setNote] = useState("");
  const talks = talksWith(state, person.id), rhythm = state.upkeep.find((u) => u.spaceId === person.id && isTalk(u));
  const save = () => {
    if (rhythm) finish(state, rhythm, today, note);
    else {
      const record = newRecord(today, { area: "relationships", kind: "talk", label: note, spaceId: person.id });
      dispatch({ type: "record/save", record });
      toast.success(`Talked to ${person.name}`, { action: { label: "Undo", onClick: () => dispatch({ type: "record/delete", id: record.id }) } });
    }
    setNote("");
  };
  return (
    <Panel title="Conversations">
      <form className="flex gap-2 px-5 pb-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Input aria-label="What you talked about" placeholder="What did you talk about? Optional" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" variant="outline"><Check />Talked</Button>
      </form>
      {talks.length > 0 && (
        <ul className="border-t py-2">
          <AnimatePresence initial={false}>
            {talks.slice(0, 8).map((r) => (
              <Collapse key={r.id}>
                <RowButton onClick={() => openDialog({ type: "record", record: r })} className="flex w-full items-baseline gap-4 rounded-none! px-5 py-1.5 hover:bg-accent! dark:hover:bg-accent!">
                  <span className={cn("min-w-0 flex-1 wrap-anywhere", !(r.kind === "talk" && r.label) && "text-muted-foreground")}>{(r.kind === "talk" && r.label) || "Talked"}</span>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{relativeDay(r.date, today)}</span>
                </RowButton>
              </Collapse>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  );
}
