"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DialogFrame } from "@/components/dialogs/frame";
import { FormField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { starterState } from "@/lib/defaults";
import { dispatch, useAppState } from "@/lib/store";
import { closeDialog } from "@/lib/ui";

export function FreshDialog() {
  const { sample, settings } = useAppState();
  const [name, setName] = useState(sample ? "" : settings.name);
  const router = useRouter();
  return (
    <DialogFrame
      title="Start fresh"
      onSubmit={() => {
        const { timeZone, theme } = settings;
        dispatch({ type: "replace", state: starterState(new Date(), { name: name.trim(), timeZone, theme }) });
        closeDialog();
        router.push("/dashboard");
      }}
      footer={<><Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button><Button type="submit" variant="default">{sample ? "Start fresh" : "Erase and start fresh"}</Button></>}
    >
      <p className="text-soft">
        {sample
          ? "This clears the sample data and leaves you with five basic habits, a short daily minimum and a few rewards. Change or remove any of it."
          : "This permanently erases your tasks, habits, history and coins in this browser. Export a backup first if you might want them."}
      </p>
      <FormField label="What should I call you?" hint="Optional. Stays in this browser.">{(p) => <Input {...p} data-autofocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}</FormField>
    </DialogFrame>
  );
}
