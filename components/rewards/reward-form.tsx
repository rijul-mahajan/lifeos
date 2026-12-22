"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { DialogFrame } from "@/components/dialogs/frame";
import { Button, Field, Input, NumberInput, Select, Switch, Textarea } from "@/components/ui";
import { newReward, REWARD_CATEGORIES } from "@/lib/defaults";
import { isRedeemed, MAX_COST } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import type { Reward } from "@/lib/types";
import { closeDialog, toast } from "@/lib/ui";

export function RewardForm({ reward }: { reward?: Reward }) {
  const state = useAppState();
  const [draft, setDraft] = useState<Reward>(() => reward ?? newReward());
  const [error, setError] = useState<string>();
  const set = (patch: Partial<Reward>) => setDraft((d) => ({ ...d, ...patch }));
  const used = reward && isRedeemed(state, reward.id);

  const save = () => {
    if (!draft.name.trim()) return setError("Give the reward a name.");
    dispatch({ type: "reward/save", reward: draft });
    closeDialog();
  };
  const remove = () => {
    dispatch({ type: "reward/delete", id: draft.id });
    closeDialog();
    toast({ title: "Reward deleted", detail: draft.name, action: { label: "Undo", run: () => dispatch({ type: "reward/save", reward: reward! }) } });
  };

  return (
    <DialogFrame
      title={reward ? "Edit reward" : "New reward"}
      onSubmit={save}
      footer={
        <>
          {reward && !used && <Button variant="danger" className="-ml-2" onClick={remove}><Trash2 />Delete</Button>}
          <Button className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="primary">{reward ? "Save" : "Add reward"}</Button>
        </>
      }
    >
      <Field label="What would you enjoy?" error={error}>{(p) => <Input {...p} data-autofocus maxLength={100} value={draft.name} onChange={(e) => { set({ name: e.target.value }); setError(undefined); }} />}</Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Cost in coins">{(p) => <NumberInput {...p} min={1} max={MAX_COST} value={draft.cost} onChange={(cost) => set({ cost })} />}</Field>
        <Field label="Category">{(p) => <Select {...p} value={draft.category} onChange={(e) => set({ category: e.target.value })}>{REWARD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
      </div>
      <Field label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <p className="font-medium">Available</p>
          <p className="text-[13px] text-ink-3">{used ? "You've redeemed this before, so it can be turned off but not deleted." : "Turn off to hide it from the store."}</p>
        </div>
        <Switch label="Available" checked={draft.active} onChange={(active) => set({ active })} />
      </div>
    </DialogFrame>
  );
}
