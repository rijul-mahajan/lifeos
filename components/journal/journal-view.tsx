"use client";

import { ChevronLeft, ChevronRight, Search, Shuffle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Choice, EmptyState, FormField, IconButton, PageHeader, Panel, plural, RowButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { addDays, addMonths, formatDay, relativeDay } from "@/lib/dates";
import { newCheckIn } from "@/lib/defaults";
import { dispatch, useAppState, useToday } from "@/lib/store";
import { promptIndex, PROMPTS } from "@/lib/thoughts";
import type { CheckIn, Day } from "@/lib/types";
import { cn } from "@/lib/utils";

const SCALE = ["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }));
const LOOK_BACK = [["wentWell", "What went well?"], ["wentBadly", "What was hard?"], ["improve", "What would help tomorrow?"]] as const;
const textOf = (c: CheckIn) => [c.notes, ...LOOK_BACK.map(([key]) => c[key])].filter(Boolean).join("\n");
const long = (day: Day) => formatDay(day, { weekday: "long", month: "long", day: "numeric" });

export function JournalView() {
  const { checkIns } = useAppState();
  const today = useToday();
  const router = useRouter();
  const asked = useSearchParams().get("day");
  const day = asked && /^\d{4}-\d\d-\d\d$/.test(asked) && !Number.isNaN(Date.parse(asked)) && asked <= today ? asked : today;
  const go = (d: Day) => router.replace(d === today ? "/dashboard/journal" : `/dashboard/journal?day=${d}`, { scroll: false });

  return (
    <>
      <PageHeader title="Journal" note={long(day)}>
        <div className="flex items-center">
          <IconButton label="Previous day" size="icon" onClick={() => go(addDays(day, -1))}><ChevronLeft /></IconButton>
          <DatePicker variant="ghost" value={day} today={today} max={today} onChange={go} className="font-medium">{relativeDay(day, today)}</DatePicker>
          <IconButton label="Next day" size="icon" disabled={day >= today} onClick={() => go(addDays(day, 1))}><ChevronRight /></IconButton>
        </div>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <Entry key={day} day={day} entry={checkIns.find((c) => c.date === day) ?? newCheckIn(day)} />
        <Past day={day} today={today} go={go} />
      </div>
    </>
  );
}

function Entry({ day, entry }: { day: Day; entry: CheckIn }) {
  const page = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(() => promptIndex(day));
  const set = (patch: Partial<CheckIn>) => dispatch({ type: "checkin/save", checkIn: { ...entry, ...patch } });
  const words = entry.notes.trim() ? entry.notes.trim().split(/\s+/).length : 0;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Panel className="focus-within:border-input">
        <Textarea
          ref={page}
          aria-label={`Journal for ${long(day)}`}
          placeholder="Whatever is on your mind…"
          value={entry.notes}
          onChange={(e) => set({ notes: e.target.value })}
          className="min-h-[42vh] resize-none border-0 bg-transparent px-5 py-5 text-[17px] leading-[1.75] shadow-none focus-visible:ring-0 sm:px-8 sm:py-7 md:text-[17px] dark:bg-transparent"
        />
        <div className="flex min-h-13 items-center gap-1 border-t px-5 text-[13px] text-muted-foreground sm:px-8">
          {words ? <p className="tabular-nums">{plural(words, "word")}, saved in this browser</p> : (
            <>
              <Button
                type="button"
                variant="ghost"
                className="-ml-3 h-auto min-w-0 shrink justify-start py-1.5 text-left font-normal whitespace-normal text-soft"
                onClick={() => {
                  set({ notes: `${PROMPTS[prompt]}\n` });
                  // After the text is on the page, so the cursor lands below the question.
                  setTimeout(() => { const el = page.current; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); });
                }}
              >
                {PROMPTS[prompt]}
              </Button>
              <IconButton label="Another question" onClick={() => setPrompt((prompt + 1) % PROMPTS.length)}><Shuffle /></IconButton>
            </>
          )}
        </div>
      </Panel>
      <Panel title="How was the day?">
        <div className="space-y-5 px-5 pt-1 pb-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice label="Mood" note="5 is best" options={SCALE} value={String(entry.mood ?? "")} onChange={(v) => set({ mood: Number(v) })} />
            <Choice label="Energy" note="5 is best" options={SCALE} value={String(entry.energy ?? "")} onChange={(v) => set({ energy: Number(v) })} />
          </div>
          {LOOK_BACK.map(([key, label]) => (
            <FormField key={key} label={label}>{(p) => <Textarea {...p} rows={1} className="min-h-10" value={entry[key]} onChange={(e) => set({ [key]: e.target.value })} />}</FormField>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Past({ day, today, go }: { day: Day; today: Day; go: (d: Day) => void }) {
  const { checkIns } = useAppState();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const q = query.trim().toLowerCase();
  const written = checkIns.filter((c) => textOf(c).trim()).sort((a, b) => b.date.localeCompare(a.date));
  const found = written.filter((c) => textOf(c).toLowerCase().includes(q));
  const memory = written.find((c) => c.date === addMonths(today, -12)) ?? written.find((c) => c.date === addMonths(today, -1));

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      {memory && memory.date !== day && (
        <Panel title={memory.date === addMonths(today, -1) ? "A month ago" : "A year ago"}>
          <RowButton onClick={() => go(memory.date)} className="mx-5 mb-5 w-auto"><span className="line-clamp-5 leading-relaxed whitespace-pre-line text-soft">{textOf(memory)}</span></RowButton>
        </Panel>
      )}
      <Panel title="Entries">
        {!written.length ? <EmptyState title="Days you write about are kept here." /> : (
          <>
            <div className="px-5 pb-2">
              <InputGroup>
                <InputGroupAddon><Search /></InputGroupAddon>
                <InputGroupInput type="search" aria-label="Search journal" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
              </InputGroup>
            </div>
            <ul className="pb-2">
              {found.slice(0, limit).map((c) => (
                <li key={c.date}>
                  <RowButton aria-current={c.date === day || undefined} onClick={() => go(c.date)} className={cn("w-full rounded-none! px-5 py-2.5 hover:bg-accent! focus-visible:ring-inset", c.date === day && "bg-muted")}>
                    <span className="flex justify-between gap-3 text-[13px] text-muted-foreground"><span className="font-medium text-foreground">{relativeDay(c.date, today)}</span>{c.mood && <span>Mood {c.mood}</span>}</span>
                    <span className="mt-0.5 line-clamp-2 text-[13px] text-soft">{textOf(c)}</span>
                  </RowButton>
                </li>
              ))}
            </ul>
            {!found.length && <p className="px-5 pb-6 text-[13px] text-muted-foreground">Nothing matches “{query}”.</p>}
            {found.length > limit && <div className="border-t p-2"><Button type="button" variant="ghost" size="sm" onClick={() => setLimit(limit + 30)}>Show older</Button></div>}
          </>
        )}
      </Panel>
    </div>
  );
}
