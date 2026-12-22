"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DialogFrame } from "@/components/dialogs/frame";
import { FormField, NumberInput, OptionSelect } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { newReward, REWARD_CATEGORIES } from "@/lib/defaults";
import { isRedeemed, MAX_COST } from "@/lib/engine";
import { dispatch, useAppState } from "@/lib/store";
import type { Reward } from "@/lib/types";
import { closeDialog } from "@/lib/ui";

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
    toast("Reward deleted", { description: draft.name, action: { label: "Undo", onClick: () => dispatch({ type: "reward/save", reward: reward! }) } });
  };

  return (
    <DialogFrame
      title={reward ? "Edit reward" : "New reward"}
      onSubmit={save}
      footer={
        <>
          {reward && !used && <Button type="button" variant="ghost" className="-ml-2 text-destructive hover:text-destructive" onClick={remove}><Trash2 />Delete</Button>}
          <Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="default">{reward ? "Save" : "Add reward"}</Button>
        </>
      }
    >
      <FormField label="What would you enjoy?" error={error}>{(p) => <Input {...p} data-autofocus maxLength={100} value={draft.name} onChange={(e) => { set({ name: e.target.value }); setError(undefined); }} />}</FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Cost in coins">{(p) => <NumberInput {...p} min={1} max={MAX_COST} value={draft.cost} onChange={(cost) => set({ cost })} />}</FormField>
        <FormField label="Category">{(p) => <OptionSelect {...p} value={draft.category} onChange={(category) => set({ category })} options={REWARD_CATEGORIES.map((c) => ({ value: c, label: c }))} />}</FormField>
      </div>
      <FormField label="Notes">{(p) => <Textarea {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</FormField>
      <Field orientation="horizontal" className="border-t pt-4">
        <FieldContent>
          <FieldLabel htmlFor="available">Available</FieldLabel>
          <FieldDescription>{used ? "You've redeemed this before, so it can be turned off but not deleted." : "Turn off to hide it from the store."}</FieldDescription>
        </FieldContent>
        <Switch id="available" checked={draft.active} onCheckedChange={(active) => set({ active })} />
      </Field>
    </DialogFrame>
  );
}
