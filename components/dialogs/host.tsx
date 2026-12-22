"use client";

import { useEffect, useRef } from "react";
import { MinimumDialog } from "@/components/dashboard/minimum";
import { HabitDetail } from "@/components/habits/habit-detail";
import { HabitForm } from "@/components/habits/habit-form";
import { RedeemDialog } from "@/components/rewards/redeem-dialog";
import { RewardForm } from "@/components/rewards/reward-form";
import { FreshDialog } from "@/components/settings/fresh-dialog";
import { TaskForm } from "@/components/tasks/task-form";
import { Button } from "@/components/ui";
import { closeDialog, dialog, type DialogContent } from "@/lib/ui";
import { CheckInDialog } from "./check-in";
import { DialogFrame } from "./frame";

export function DialogHost() {
  const { id, open, content } = dialog.use();
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);

  useEffect(() => {
    const el = ref.current!;
    dirty.current = false;
    if (open && !el.open) el.showModal();
    if (open) el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    if (!open && el.open) el.close();
  }, [id, open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClose={closeDialog}
      onInput={() => { dirty.current = true; }}
      // A stray click outside must not throw away something half-written. Check-ins save as you go.
      onPointerDown={(e) => {
        if (e.target === ref.current && (!dirty.current || content?.type === "check-in")) closeDialog();
      }}
      className="sheet w-[480px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-raised p-0 text-ink shadow-float max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0"
    >
      {content && <Content key={id} content={content} />}
    </dialog>
  );
}

function Content({ content }: { content: DialogContent }) {
  switch (content.type) {
    case "task": return <TaskForm task={content.task} defaults={content.defaults} />;
    case "habit": return <HabitForm habit={content.habit} />;
    case "habit-detail": return <HabitDetail id={content.id} />;
    case "check-in": return <CheckInDialog date={content.date} />;
    case "reward": return <RewardForm reward={content.reward} />;
    case "redeem": return <RedeemDialog id={content.id} />;
    case "minimum": return <MinimumDialog />;
    case "fresh": return <FreshDialog />;
    case "confirm":
      return (
        <DialogFrame
          title={content.title}
          onSubmit={() => { content.run(); closeDialog(); }}
          footer={<><Button className="ml-auto" onClick={closeDialog} data-autofocus>Cancel</Button><Button type="submit" variant="primary">{content.label}</Button></>}
        >
          <p className="text-ink-2">{content.body}</p>
        </DialogFrame>
      );
  }
}
