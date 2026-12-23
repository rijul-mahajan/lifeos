"use client";

import { ArrowRight, CalendarDays, Gift, NotebookPen, Target } from "lucide-react";
import { DialogFrame } from "@/components/dialogs/frame";
import { LogoMark } from "@/components/logo";
import { FormField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLACE } from "@/lib/config";
import { tour } from "@/lib/guide";
import { dispatch, useAppState } from "@/lib/store";
import { closeDialog } from "@/lib/ui";

const PARTS = [
  { icon: CalendarDays, title: "Plan", text: "Tasks, habits and reminders in one week you can see." },
  { icon: NotebookPen, title: "Write", text: "Quick notes, and a journal page for every day." },
  { icon: Target, title: "Move forward", text: "Courses, applications and goals with their next steps." },
  { icon: Gift, title: "Enjoy it", text: "Small wins earn coins for rewards you choose." },
];

export function Welcome() {
  const { name } = useAppState().settings;
  const start = () => { closeDialog(); tour.set(0); };
  return (
    <DialogFrame
      title="Welcome"
      onSubmit={start}
      footer={
        <>
          <Button type="button" variant="ghost" className="-ml-2" onClick={closeDialog}>Skip the tour</Button>
          <Button type="submit" variant="default" data-autofocus className="ml-auto">Take the tour<ArrowRight /></Button>
        </>
      }
    >
      <div className="pt-3">
        <LogoMark className="size-11 animate-rise" />
        <h2 className="mt-5 text-2xl leading-tight font-semibold tracking-[-0.03em]">A calm place to run your life</h2>
        <p className="mt-2 text-soft">LifeOS helps you decide what to do next, and leaves out the rest. Everything stays in {PLACE}.</p>
      </div>
      {/* Saved as it's typed, so it's kept however this is closed. */}
      <FormField label="What should I call you?" hint="Optional. You can change it in Settings.">{(p) => <Input {...p} maxLength={60} autoComplete="given-name" value={name} onChange={(e) => dispatch({ type: "settings/set", settings: { name: e.target.value } })} />}</FormField>
      <ul className="grid gap-x-6 gap-y-5 pt-2 sm:grid-cols-2">
        {PARTS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex animate-rise gap-3" style={{ animationDelay: `${120 + i * 70}ms`, animationFillMode: "backwards" }}>
            <Icon aria-hidden strokeWidth={1.8} className="mt-0.5 size-[18px] shrink-0 text-brand" />
            <div><h3 className="font-medium">{title}</h3><p className="text-[13px] text-soft">{text}</p></div>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">A few basic habits and rewards are ready for you to change. The tour has eight short stops, and you can find it again in Help.</p>
    </DialogFrame>
  );
}
