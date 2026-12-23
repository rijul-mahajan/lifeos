"use client";

import { BellRing } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { formatClock } from "@/lib/dates";
import { resumeTimer, tick } from "@/lib/focus";
import { notify, prepareNotifications } from "@/lib/notify";
import { isDueNow, waitingReminders } from "@/lib/reminders";
import { dispatch, useAppState, useNow } from "@/lib/store";

/** The parts of LifeOS that keep time: reminders and the focus timer. Shows nothing itself. */
export function Ambient() {
  const state = useAppState();
  const now = useNow();

  useEffect(prepareNotifications, []);
  useEffect(resumeTimer, []);
  useEffect(() => {
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const due = state.reminders.filter((r) => isDueNow(state, r, new Date()));
    if (!due.length) return;
    dispatch({ type: "reminder/ring" });
    for (const r of due) notify(r.title, `Reminder, ${formatClock(r.time)}`, `lifeos-${r.id}`);
  }, [now, state]);

  // Drawn from saved state, so a reminder stays up in every tab and after a reload until it's dealt with.
  const waiting = waitingReminders(state);
  const shown = useRef(new Map<string, string>());
  useEffect(() => {
    const current = new Map(waiting.map((r) => [r.id, r.last]));
    for (const id of shown.current.keys()) if (!current.has(id)) toast.dismiss(`reminder-${id}`);
    for (const r of waiting) {
      if (shown.current.get(r.id) === r.last) continue;
      const settle = () => dispatch({ type: "reminder/done", id: r.id });
      toast(r.title, {
        id: `reminder-${r.id}`,
        duration: Infinity,
        icon: <BellRing className="size-4 text-brand" />,
        description: `Reminder, ${formatClock(r.time)}`,
        action: r.taskId
          ? { label: "Complete", onClick: () => dispatch({ type: "task/status", id: r.taskId!, status: "done" }) }
          : { label: "Done", onClick: settle },
        cancel: { label: "10 min", onClick: () => dispatch({ type: "reminder/snooze", id: r.id, minutes: 10 }) },
        onDismiss: settle, // Does nothing if it was snoozed or completed instead.
      });
    }
    shown.current = current;
  });
  return null;
}
