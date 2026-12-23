"use client";

import { BellRing, CalendarPlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { DialogFrame } from "@/components/dialogs/frame";
import { FormField, OptionSelect, TimeInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDay, stampOf } from "@/lib/dates";
import { newReminder } from "@/lib/defaults";
import { toCalendar } from "@/lib/ics";
import { allowNotifications, permission } from "@/lib/notify";
import { REPEATS } from "@/lib/reminders";
import { play } from "@/lib/sound";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Day, Reminder, Repeat } from "@/lib/types";
import { closeDialog } from "@/lib/ui";

export function downloadCalendar(reminders: Reminder[]) {
  const url = URL.createObjectURL(new Blob([toCalendar(reminders, new Date())], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: "lifeos-reminders.ics" }).click();
  play("done");
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Says plainly what a reminder can and can't do in this browser. */
export function NotificationNote() {
  const state = permission.use();
  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted px-3.5 py-3 text-[13px] text-soft">
      <BellRing className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p>
          {state === "granted" ? "Reminders ring while LifeOS is open in a tab, even in the background."
            : state === "denied" ? "Notifications are blocked in this browser's site settings. Reminders will still show inside LifeOS."
              : state === "unsupported" ? "This browser can't show notifications here. Reminders will still show inside LifeOS."
                : "Turn on notifications to hear about reminders while you're in another tab."}
          {" "}Missed ones are waiting when you come back. For alerts while LifeOS is closed, add them to your calendar app.
        </p>
        {state === "default" && <Button type="button" variant="outline" size="sm" className="mt-2.5" onClick={allowNotifications}>Turn on notifications</Button>}
      </div>
    </div>
  );
}

export function DateTimeFields({ date, time, today, onChange, id }: {
  date: Day; time: string; today: Day; onChange: (patch: { date?: Day; time?: string }) => void; id?: string;
}) {
  return (
    <div className="grid flex-1 grid-cols-[1.4fr_1fr] gap-2">
      <DatePicker id={id} value={date} today={today} onChange={(d) => onChange({ date: d })}>{formatDay(date, { weekday: "short", month: "short", day: "numeric" })}</DatePicker>
      <TimeInput aria-label="Time" value={time} onChange={(e) => onChange({ time: e.target.value })} />
    </div>
  );
}

export function ReminderForm({ reminder, defaults }: { reminder?: Reminder; defaults?: Partial<Reminder> }) {
  const { settings } = useAppState();
  const today = useToday();
  const [draft, setDraft] = useState(() => reminder ?? newReminder(today, defaults));
  const [errors, setErrors] = useState<{ title?: string; when?: string }>({});
  const set = (patch: Partial<Reminder>) => { setDraft((d) => ({ ...d, ...patch })); setErrors({}); };

  const save = () => {
    const past = draft.repeat === "none" && `${draft.date}T${draft.time}` <= stampOf(new Date(), settings.timeZone);
    const next = {
      title: draft.title.trim() ? undefined : "What should it say?",
      when: !draft.time ? "Choose a time." : past ? "That time has already passed." : undefined,
    };
    if (next.title || next.when) return setErrors(next);
    dispatch({ type: "reminder/save", reminder: draft });
    closeDialog();
  };

  const remove = (old: Reminder) => {
    dispatch({ type: "reminder/delete", id: old.id });
    closeDialog();
    toast("Reminder deleted", { description: old.title, action: { label: "Undo", onClick: () => dispatch({ type: "reminder/restore", reminder: old }) } });
  };

  return (
    <DialogFrame
      title={reminder ? "Edit reminder" : "New reminder"}
      onSubmit={save}
      footer={
        <>
          {reminder && <Button type="button" variant="ghost" className="-ml-2 text-destructive hover:text-destructive" onClick={() => remove(reminder)}><Trash2 />Delete</Button>}
          <Button type="button" variant="outline" className="ml-auto" onClick={closeDialog}>Cancel</Button>
          <Button type="submit" variant="default">{reminder ? "Save" : "Add reminder"}</Button>
        </>
      }
    >
      <FormField label="Remind me to" error={errors.title}>{(p) => <Input {...p} data-autofocus maxLength={200} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}</FormField>
      <FormField label="When" error={errors.when}>{(p) => <DateTimeFields id={p.id} date={draft.date} time={draft.time} today={today} onChange={set} />}</FormField>
      <FormField label="Repeat">{(p) => <OptionSelect {...p} value={draft.repeat === "none" ? "" : draft.repeat} onChange={(v) => set({ repeat: (v || "none") as Repeat })} options={REPEATS.map((r) => ({ value: r.value === "none" ? "" : r.value, label: r.label }))} />}</FormField>
      <NotificationNote />
      {reminder && <Button type="button" variant="outline" onClick={() => downloadCalendar([reminder])}><CalendarPlus />Add to calendar app</Button>}
    </DialogFrame>
  );
}
