"use client";

import { Check, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { AnimatedNumber, Bar, EmptyState, IconButton, PageHeader, Panel, plural } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { relativeDay } from "@/lib/dates";
import { coinsEarnedOn, MILESTONES, progression } from "@/lib/engine";
import { useAppState, useToday } from "@/lib/store";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

export function RewardsView() {
  const state = useAppState();
  const today = useToday();
  const p = progression(state);
  const { coinCap } = state.settings;
  const earned = coinsEarnedOn(state, today);
  const byCost = [...state.rewards].sort((a, b) => a.cost - b.cost);
  const store = byCost.filter((r) => r.active);
  const hidden = byCost.filter((r) => !r.active);
  const redemptions = state.ledger.filter((e) => e.type === "redemption").reverse();
  const unlocked = new Map(state.ledger.filter((e) => e.type === "milestone").map((e) => [e.sourceId, e.date]));

  return (
    <>
      <PageHeader title="Rewards" note="Something to look forward to, never something you need permission for.">
        <Button type="button" variant="default" onClick={() => openDialog({ type: "reward" })}><Plus />New reward</Button>
      </PageHeader>

      <Panel className="mb-5 grid sm:grid-cols-[1.35fr_1fr]">
        <div className="p-5 sm:p-7">
          <p className="text-[40px] leading-none font-semibold tracking-[-0.045em] sm:text-[52px]">Level <AnimatedNumber value={p.level} /></p>
          <Bar value={p.fraction} label="Progress to next level" className="mt-7 h-1.5" />
          <p className="mt-3 text-soft tabular-nums">{p.xp.toLocaleString("en-US")} of {p.next.toLocaleString("en-US")} XP. {(p.next - p.xp).toLocaleString("en-US")} to level {p.level + 1}.</p>
        </div>
        <div className="border-border p-5 max-sm:border-t sm:border-l sm:p-7">
          <p className="text-[40px] leading-none font-semibold tracking-[-0.045em] text-coin sm:text-[52px]"><AnimatedNumber value={p.coins} /></p>
          <Bar value={coinCap ? earned / coinCap : 1} label="Coins earned today" tone="coin" className="mt-7 h-1.5" />
          <p className="mt-3 text-soft tabular-nums">{plural(p.coins, "coin")} to spend. {earned} of up to {coinCap} earned today.</p>
        </div>
      </Panel>

      {store.length === 0 ? (
        <Panel><EmptyState title="Create something you would enjoy earning."><Button type="button" variant="outline" onClick={() => openDialog({ type: "reward" })}><Plus />Add reward</Button></EmptyState></Panel>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {store.map((r) => {
            const short = r.cost - p.coins;
            return (
              <li key={r.id}>
              <Card className="h-full gap-0 p-5 shadow-panel transition duration-300 hover:border-input">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><h2 className="text-[15px] font-semibold tracking-[-0.01em]">{r.name}</h2><p className="text-[13px] text-muted-foreground">{r.category}</p></div>
                  <IconButton label={`Edit ${r.name}`} tip="Edit reward" className="-mt-1 -mr-2" onClick={() => openDialog({ type: "reward", reward: r })}><Pencil /></IconButton>
                </div>
                {r.description && <p className="mt-2 text-soft">{r.description}</p>}
                <div className="mt-auto pt-6">
                  {short > 0 && <Bar value={p.coins / r.cost} label={`Saved towards ${r.name}`} tone="coin" className="mb-3" />}
                  <div className="flex h-9 items-center justify-between max-sm:h-10">
                    <span className="font-medium text-coin tabular-nums">{plural(r.cost, "coin")}</span>
                    {short > 0
                      ? <span className="text-[13px] text-muted-foreground tabular-nums">{short} to go</span>
                      : <Button type="button" variant="outline" onClick={() => openDialog({ type: "redeem", id: r.id })} aria-label={`Redeem ${r.name}`}>Redeem</Button>}
                  </div>
                </div>
              </Card>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 px-1 text-[13px] text-muted-foreground">Meals, rest, hygiene and care never belong on this list. They're yours regardless.</p>

      <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Panel title="Milestones" action={<span className="text-[13px] text-muted-foreground tabular-nums">{MILESTONES.filter((m) => unlocked.has(m.id)).length} of {MILESTONES.length}</span>}>
          <ul className="grid gap-x-6 px-5 pb-4 sm:grid-cols-2">
            {MILESTONES.map((m) => {
              const date = unlocked.get(m.id);
              const value = Math.min(m.goal, m.value(state));
              return (
                <li key={m.id} className="flex gap-3 py-3">
                  <span className={cn("mt-px grid size-[22px] shrink-0 place-items-center rounded-full", date ? "bg-coin/15 text-coin" : "border-[1.5px] border-dashed border-input")}>{date && <Check className="size-3" strokeWidth={3} />}</span>
                  <div className="min-w-0">
                    <p className={cn("font-medium", !date && "text-soft")}>{m.title}</p>
                    <p className="text-[13px] text-muted-foreground">{m.description}</p>
                    <p className="text-[13px] text-muted-foreground tabular-nums">{date ? relativeDay(date, today) : m.goal > 1 && `${value} of ${m.goal}`}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <Panel title="Redeemed" action={redemptions.length > 5 && <Link href="/dashboard/history?show=rewards" className="rounded text-[13px] font-medium text-soft hover:text-foreground">See all</Link>}>
            {redemptions.length === 0 ? <p className="px-5 pb-5 text-soft">Rewards you redeem will be listed here.</p> : (
              <ul className="pb-3">
                {redemptions.slice(0, 5).map((e) => (
                  <li key={e.key} className="flex justify-between gap-4 px-5 py-2">
                    <span className="min-w-0"><span className="block truncate font-medium">{e.title}</span><span className="text-[13px] text-muted-foreground">{relativeDay(e.date, today)}</span></span>
                    <span className="shrink-0 text-soft tabular-nums">{plural(-e.coins, "coin")}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {hidden.length > 0 && (
            <Panel title="Turned off">
              <ul className="pb-3">
                {hidden.map((r) => (
                  <li key={r.id} className="flex items-center justify-between px-5 py-1.5"><span className="truncate text-soft">{r.name}</span><Button type="button" variant="ghost" className="-mr-3" onClick={() => openDialog({ type: "reward", reward: r })}>Edit</Button></li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
