"use client";

import { ArrowRight, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { NotificationNote } from "@/components/planner/reminder-form";
import { EmptyState, PageHeader, Panel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Switch } from "@/components/ui/switch";
import { guide, showAllHints, tour } from "@/lib/guide";
import { FAQ, FIXES, GUIDES, HINTS, matches, shortcuts, TIPS, type Topic } from "@/lib/help";

export function HelpView() {
  const asked = useSearchParams().get("topic");
  const [query, setQuery] = useState("");
  const { closed } = guide.use() ?? { closed: [] };
  const groups = [["Guides", GUIDES], ["Common questions", FAQ], ["Something isn't working", FIXES]] as const;
  const shown = groups.map(([title, topics]) => ({ title, topics: topics.filter((t) => matches(t, query)) })).filter((g) => g.topics.length);
  const searching = !!query.trim();

  return (
    <>
      <PageHeader title="Help" note="Short answers, and a tour when you want one." />
      <Panel className="mb-5 grid md:grid-cols-[1.5fr_1fr]">
        <div className="flex gap-5 p-5 sm:p-7">
          <LogoMark className="mt-1 size-9 shrink-0 max-sm:hidden" />
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">New here, or need a refresher?</h2>
            <p className="mt-1 text-soft">Eight short stops through the real app. You'll add your first task and note along the way.</p>
            <Button type="button" variant="default" className="mt-4" onClick={() => tour.set(0)}>Take the tour<ArrowRight /></Button>
          </div>
        </div>
        <div className="flex items-start justify-between gap-4 border-border p-5 max-md:border-t sm:p-7 md:border-l">
          <label htmlFor="hints"><span className="font-medium">Show page hints</span><span className="mt-1 block text-[13px] text-muted-foreground">One short tip at the top of each page until you dismiss it. The ? beside a title brings it back.</span></label>
          <Switch id="hints" checked={closed.length < Object.keys(HINTS).length} onCheckedChange={showAllHints} />
        </div>
      </Panel>

      <InputGroup className="mb-7 pointer-coarse:h-10">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput type="search" aria-label="Search help" placeholder="Search help" value={query} onChange={(e) => setQuery(e.target.value)} />
      </InputGroup>

      <div className={searching ? undefined : "grid grid-cols-1 items-start gap-x-5 gap-y-7 lg:grid-cols-[1.5fr_1fr]"}>
        <div className="grid min-w-0 grid-cols-1 gap-7">
          {shown.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2.5 pl-1 text-[15px] font-semibold tracking-[-0.01em]">{g.title}</h2>
              <Panel className="divide-y overflow-clip">
                {/* The key reopens a topic when it is asked for again from another page or a search. */}
                {g.topics.map((t) => <Answer key={`${t.id}-${asked === t.id}-${searching}`} topic={t} asked={asked === t.id && !searching} open={asked === t.id || (searching && shown.flatMap((s) => s.topics).length <= 3)} />)}
              </Panel>
            </section>
          ))}
          {!shown.length && <EmptyState title="Nothing matches. Try a single word, like “reminder” or “backup”."><Button type="button" variant="outline" onClick={() => setQuery("")}>Show everything</Button></EmptyState>}
        </div>
        {!searching && (
          <div className="grid min-w-0 grid-cols-1 gap-5 lg:pt-8.5">
            <Panel title="Shortcuts">
              <dl className="px-5 pb-4 text-[13px]">
                {shortcuts().map((s) => (
                  <div key={s.what} className="flex items-center justify-between gap-4 py-1.5"><dd className="text-soft">{s.what}</dd><dt className="shrink-0"><kbd className="rounded-md border bg-muted px-1.5 py-0.5 font-sans text-xs">{s.keys}</kbd></dt></div>
                ))}
              </dl>
            </Panel>
            <Panel title="Tips">
              <ul className="space-y-3 px-5 pb-5 text-[13px] text-soft">
                {TIPS.map((t) => <li key={t} className="flex gap-2.5"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" />{t}</li>)}
              </ul>
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}

function Answer({ topic, open, asked }: { topic: Topic; open: boolean; asked: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (asked) ref.current?.scrollIntoView({ block: "center" }); }, [asked]);
  return (
    <Collapsible ref={ref} defaultOpen={open}>
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" className="group h-auto min-h-12 w-full justify-between rounded-none px-5 py-2.5 text-left whitespace-normal focus-visible:ring-inset has-[>svg]:px-5">
          {topic.title}<ChevronRight className="text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-90" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="space-y-2.5 px-5 pt-0.5 pb-5 text-soft">
          {topic.text.map((p) => <p key={p}>{p}</p>)}
          {topic.id === "quiet" && <NotificationNote />}
          {topic.link && <Button asChild variant="outline" size="sm" className="mt-1"><Link href={topic.link.href}>{topic.link.label}</Link></Button>}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
