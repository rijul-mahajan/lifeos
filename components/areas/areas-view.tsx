"use client";

import Link from "next/link";
import { AREA_ICONS } from "@/components/layout/pages";
import { PageHeader } from "@/components/shared";
import { AREA_IDS, AREAS, areaHref, areaStatus } from "@/lib/areas";
import { useAppState, useToday } from "@/lib/store";
import { cn } from "@/lib/utils";

const TONE = { due: "text-brand", quiet: "text-coin", active: "text-soft", new: "text-muted-foreground", paused: "text-muted-foreground" };

/** Your whole life on one page: what's going well, what's waiting and what's been left alone. */
export function AreasView() {
  const state = useAppState();
  const today = useToday();
  return (
    <>
      <PageHeader title="Areas of life" note="Start with one or two. Pause any that don't matter right now." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AREA_IDS.map((id) => {
          const Icon = AREA_ICONS[id], status = areaStatus(state, id, today);
          return (
            <li key={id}>
              <Link href={areaHref(id)} className={cn("flex h-full min-h-32 flex-col rounded-xl border bg-card p-5 shadow-panel transition-[border-color,translate] duration-200 hover:border-input motion-safe:hover:-translate-y-0.5", status.kind === "paused" && "opacity-70")}>
                <h2 className="flex items-center gap-2.5 font-semibold tracking-[-0.01em]"><Icon aria-hidden strokeWidth={1.8} className="size-[18px] text-soft" />{AREAS[id].title}</h2>
                <p className="mt-1 text-[13px] text-muted-foreground">{AREAS[id].about}</p>
                <p className={cn("mt-auto pt-4 text-[13px]", TONE[status.kind])}>{status.text}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
