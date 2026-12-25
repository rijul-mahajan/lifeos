"use client";

import { useEffect, useRef } from "react";
import { RecordForm } from "@/components/areas/records";
import { UpkeepForm } from "@/components/areas/upkeep";
import { MinimumDialog } from "@/components/dashboard/minimum";
import { FocusDialog } from "@/components/focus/focus-dialog";
import { Welcome } from "@/components/help/welcome";
import { HabitDetail } from "@/components/habits/habit-detail";
import { HabitForm } from "@/components/habits/habit-form";
import { NoteEditor } from "@/components/notes/note-editor";
import { ReminderForm } from "@/components/planner/reminder-form";
import { RedeemDialog } from "@/components/rewards/redeem-dialog";
import { RewardForm } from "@/components/rewards/reward-form";
import { FreshDialog } from "@/components/settings/fresh-dialog";
import { SpaceForm } from "@/components/spaces/space-form";
import { TaskForm } from "@/components/tasks/task-form";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent as DialogSurface } from "@/components/ui/dialog";
import { closeDialog, confirmation, dialog, type DialogContent } from "@/lib/ui";
import { CheckInDialog } from "./check-in";

/** Forms with a Save button. A stray click outside must not throw away something half-written. */
const FORMS: DialogContent["type"][] = ["task", "habit", "reward", "reminder", "space", "upkeep", "record", "fresh", "welcome"];

const focusFirst = (root: HTMLElement | null) => {
  const target = root?.querySelector<HTMLElement>("[data-autofocus]");
  target?.focus();
  return !!target;
};

export function DialogHost() {
  const { id, open, content } = dialog.use();
  const ref = useRef<HTMLDivElement>(null);
  // Going straight from one dialog to another keeps the surface, so move focus by hand.
  useEffect(() => { focusFirst(ref.current); }, [id]);

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => { if (!next) closeDialog(); }}>
        <DialogSurface
          ref={ref}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Without a field to start in, focus the dialog itself: focusing its first button would pop that button's tooltip open.
            e.preventDefault();
            if (!focusFirst(ref.current)) ref.current?.focus();
          }}
          onInteractOutside={(e) => {
            const onToast = (e.target as HTMLElement).closest("[data-sonner-toaster]");
            if (onToast || (content && FORMS.includes(content.type))) e.preventDefault();
          }}
          className="block overflow-hidden rounded-xl bg-card p-0 shadow-float duration-300 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=open]:slide-in-from-bottom sm:max-w-[480px]"
        >
          {content && <Content key={id} content={content} />}
        </DialogSurface>
      </Dialog>
      <Confirm />
    </>
  );
}

function Confirm() {
  const { open, content } = confirmation.use();
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) confirmation.set({ open: false, content }); }}>
      {content && (
        <AlertDialogContent className="bg-card shadow-float sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{content.title}</AlertDialogTitle>
            <AlertDialogDescription>{content.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={content.run}>{content.label}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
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
    case "note": return <NoteEditor note={content.note} defaults={content.defaults} />;
    case "reminder": return <ReminderForm reminder={content.reminder} defaults={content.defaults} />;
    case "space": return <SpaceForm kind={content.kind} space={content.space} defaults={content.defaults} />;
    case "focus": return <FocusDialog taskId={content.taskId} spaceId={content.spaceId} />;
    case "upkeep": return <UpkeepForm upkeep={content.upkeep} defaults={content.defaults} />;
    case "record": return <RecordForm record={content.record} />;
    case "fresh": return <FreshDialog />;
    case "welcome": return <Welcome />;
  }
}
