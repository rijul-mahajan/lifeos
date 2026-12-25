"use client";

import { ArrowRight, GraduationCap, NotebookPen, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Dot, Panel } from "@/components/shared";
import { SpaceDetail } from "@/components/spaces/space-detail";
import { Button } from "@/components/ui/button";
import { openTasksOf } from "@/lib/agenda";
import { goalsIn } from "@/lib/areas";
import { spaceHref } from "@/lib/spaces";
import { useAppState } from "@/lib/store";
import type { AreaId } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { AreaPage } from "./area-page";
import { Week, Weight } from "./health";
import { Pots, Spending } from "./money";
import { Patterns } from "./patterns";
import { ComingUp, People } from "./people";
import { Shopping } from "./shopping";

/** The areas without a page of their own from before: Career and Goals are in components/spaces. */
export function AreaView({ area }: { area: AreaId }) {
  const { spaces } = useAppState();
  const id = useSearchParams().get("id");
  const person = area === "relationships" && spaces.find((s) => s.id === id && s.kind === "person");
  if (person) return <SpaceDetail key={person.id} space={person} />;
  const checkIn = <Button type="button" variant="default" onClick={() => openDialog({ type: "check-in" })}><NotebookPen />Check in</Button>;
  const action = area === "relationships" ? <Button type="button" variant="default" onClick={() => openDialog({ type: "space", kind: "person" })}><Plus />New person</Button>
    : area === "health" || area === "mind" ? checkIn
      : area === "growth" ? <Button asChild variant="outline"><Link href="/dashboard/study"><GraduationCap />Study</Link></Button> : undefined;
  return (
    <AreaPage area={area} action={action}>
      {area === "money" && <><Spending /><Pots /></>}
      {area === "health" && <><Week /><Weight /></>}
      {area === "home" && <Shopping />}
      {area === "mind" && <Patterns />}
      {area === "relationships" && <><People /><ComingUp /></>}
      {area === "growth" && <Courses />}
      {area !== "money" && <GoalList area={area} />}
    </AreaPage>
  );
}

function GoalList({ area }: { area: AreaId }) {
  const state = useAppState();
  const goals = goalsIn(state, area);
  if (!goals.length) return null;
  return (
    <Panel title="Goals">
      <ul className="pb-2">
        {goals.map((g) => (
          <li key={g.id}><Link href={spaceHref(g)} className="block px-5 py-2 transition-colors hover:bg-accent">
            <span className="flex items-center gap-2.5 font-medium"><Dot color={g.color} /><span className="truncate">{g.name}</span></span>
            <span className="flex items-center gap-1.5 pl-4 text-[13px] text-muted-foreground"><ArrowRight aria-hidden className="size-3.5 shrink-0 text-brand" /><span className="truncate">{openTasksOf(state, g.id)[0]?.title ?? "Choose the next step"}</span></span>
          </Link></li>
        ))}
      </ul>
    </Panel>
  );
}

function Courses() {
  const state = useAppState();
  const courses = state.spaces.filter((s) => s.kind === "course" && !s.archived);
  if (!courses.length) return null;
  return (
    <Panel title="Courses">
      <ul className="pb-2">
        {courses.map((c) => <li key={c.id}><Link href={spaceHref(c)} className="flex items-center gap-2.5 px-5 py-2 transition-colors hover:bg-accent"><Dot color={c.color} /><span className="min-w-0 flex-1 truncate font-medium">{c.name}</span><span className="text-[13px] text-muted-foreground">{openTasksOf(state, c.id).length || "Nothing"} to do</span></Link></li>)}
      </ul>
    </Panel>
  );
}
