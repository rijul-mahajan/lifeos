"use client";

import { useState } from "react";
import { DialogFrame } from "@/components/dialogs/frame";
import { plural } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { newId } from "@/lib/defaults";
import { progression } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import { closeDialog } from "@/lib/ui";

export function RedeemDialog({ id }: { id: string }) {
  const state = useAppState();
  // One id per dialog, so a double press can only ever redeem once.
  const [redemptionId] = useState(newId);
  const reward = state.rewards.find((r) => r.id === id);
  if (!reward) return null;
  const { coins } = progression(state);
  const done = state.ledger.some((e) => e.key === `redemption:${redemptionId}`);

  if (done) {
    return (
      <DialogFrame title="Redeemed" onSubmit={closeDialog} footer={<Button type="submit" variant="default" className="ml-auto">Done</Button>}>
        <div className="flex animate-rise flex-col items-center py-6 text-center" role="status">
          <span className="ripple relative mb-5 grid size-14 place-items-center rounded-full bg-brand text-brand-foreground" aria-hidden>
            <svg viewBox="0 0 12 12" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5 5 9l4.5-5.5" /></svg>
          </span>
          <p className="text-xl font-semibold tracking-[-0.02em]">{reward.name}</p>
          <p className="mt-1 text-soft">You earned it. Enjoy it properly. {plural(coins, "coin")} left.</p>
        </div>
      </DialogFrame>
    );
  }
  return (
    <DialogFrame
      title="Redeem reward"
      onSubmit={() => dispatch({ type: "reward/redeem", id, redemptionId })}
      footer={<><Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Not now</Button><Button type="submit" variant="default" disabled={coins < reward.cost || !reward.active} data-autofocus>Redeem for {reward.cost}</Button></>}
    >
      <p className="text-xl font-semibold tracking-[-0.02em]">{reward.name}</p>
      {reward.description && <p className="!mt-1 text-soft">{reward.description}</p>}
      <dl className="space-y-2 rounded-xl bg-muted p-4 tabular-nums">
        <div className="flex justify-between"><dt className="text-soft">You have</dt><dd>{plural(coins, "coin")}</dd></div>
        <div className="flex justify-between"><dt className="text-soft">Cost</dt><dd>{plural(reward.cost, "coin")}</dd></div>
        <div className="flex justify-between border-t border-border pt-2 font-medium"><dt>Left afterwards</dt><dd>{plural(Math.max(0, coins - reward.cost), "coin")}</dd></div>
      </dl>
      <p className="text-[13px] text-muted-foreground">Your XP and level don't change.</p>
    </DialogFrame>
  );
}
