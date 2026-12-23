"use client";

import { Pause, Play, Square } from "lucide-react";
import { useState } from "react";
import { DialogFrame } from "@/components/dialogs/frame";
import { Bar, Choice, FormField, OptionSelect } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { focusMinutes } from "@/lib/agenda";
import { formatMinutes, weekStart } from "@/lib/dates";
import { openToday } from "@/lib/engine";
import { breakFor, startFocus, stopFocus, togglePause, useTimer } from "@/lib/focus";
import { dispatch, useAppState, useToday } from "@/lib/store";
import { closeDialog } from "@/lib/ui";

const LENGTHS = [{ value: "15", label: "15 min" }, { value: "25", label: "25 min" }, { value: "50", label: "50 min" }] as const;

export function useFocusTarget(t: { taskId: string | null; spaceId: string | null } | null) {
  const { tasks, spaces } = useAppState();
  return tasks.find((x) => x.id === t?.taskId)?.title ?? spaces.find((x) => x.id === t?.spaceId)?.name;
}

export function FocusDialog({ taskId, spaceId }: { taskId?: string; spaceId?: string }) {
  const state = useAppState();
  const today = useToday();
  const running = useTimer();
  const name = useFocusTarget(running);
  const [target, setTarget] = useState(taskId ? `t:${taskId}` : spaceId ? `s:${spaceId}` : "");
  const [length, setLength] = useState<(typeof LENGTHS)[number]["value"]>("25");

  const open = openToday(state, today);
  const chosen = state.tasks.find((t) => t.id === taskId);
  const tasks = chosen && !open.includes(chosen) ? [chosen, ...open] : open;
  const spaces = state.spaces.filter((s) => !s.archived && s.stage !== "closed");
  const day = focusMinutes(state, (f) => f.date === today);
  const week = focusMinutes(state, (f) => f.date >= weekStart(today));

  const start = () => {
    const id = target.slice(2);
    const task = target.startsWith("t:") ? state.tasks.find((t) => t.id === id) : undefined;
    if (task?.status === "todo") dispatch({ type: "task/status", id, status: "doing" });
    startFocus(Number(length), task?.id ?? null, task ? task.spaceId : target.startsWith("s:") ? id : null);
    closeDialog();
  };

  const totals = <p className="text-[13px] text-muted-foreground tabular-nums">{day ? `${formatMinutes(day)} today` : "Nothing yet today"}{week > day && `, ${formatMinutes(week)} this week`}</p>;

  if (running) {
    return (
      <DialogFrame title={running.phase === "focus" ? "Focus" : "Break"} footer={
        <>
          <Button type="button" variant="ghost" className="-ml-2" onClick={() => { stopFocus(); closeDialog(); }}><Square />{running.phase === "focus" ? "Finish early" : "Skip break"}</Button>
          <Button type="button" variant="default" className="ml-auto" onClick={togglePause}>{running.running ? <><Pause />Pause</> : <><Play />Resume</>}</Button>
        </>
      }>
        <div className="py-5 text-center">
          <p role="timer" className="text-[72px] leading-none font-semibold tracking-[-0.055em] tabular-nums">{running.clock}</p>
          <p className="mt-3 text-soft">{running.phase === "break" ? "Stand up, look far away, drink some water." : name ?? "One thing at a time."}</p>
        </div>
        <Bar value={running.fraction} label="Time passed" />
        {totals}
      </DialogFrame>
    );
  }

  return (
    <DialogFrame title="Focus" onSubmit={start} footer={<>{totals}<Button type="submit" variant="default" className="ml-auto"><Play />Start</Button></>}>
      <FormField label="On what?">
        {(p) => (
          <OptionSelect
            {...p}
            value={target}
            onChange={setTarget}
            options={[
              { value: "", label: "Nothing in particular" },
              ...tasks.map((t) => ({ value: `t:${t.id}`, label: t.title })),
              ...spaces.map((s) => ({ value: `s:${s.id}`, label: <span className="text-soft">{s.name}</span> })),
            ]}
          />
        )}
      </FormField>
      <Choice label="For how long?" note={`Then ${breakFor(Number(length))} minutes' break`} options={LENGTHS} value={length} onChange={setLength} />
      <p className="text-[13px] text-muted-foreground">The timer keeps going while you use the rest of LifeOS. Stopping early still counts the time you spent.</p>
    </DialogFrame>
  );
}
