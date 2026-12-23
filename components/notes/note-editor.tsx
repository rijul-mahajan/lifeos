"use client";

import { ListPlus, Pin, Trash2 } from "lucide-react";
import { useState } from "react";
import { ColorPicker } from "@/components/color-picker";
import { DialogFrame } from "@/components/dialogs/frame";
import { IconButton } from "@/components/shared";
import { SpaceSelect } from "@/components/spaces/space-select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { newNote, SPACE_CATEGORY } from "@/lib/defaults";
import { dispatch, useAppState } from "@/lib/store";
import type { Note } from "@/lib/types";
import { closeDialog, openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { deleteNote, ExternalLinkText, linksIn } from "./note-card";

export function NoteEditor({ note, defaults }: { note?: Note; defaults?: Partial<Note> }) {
  const { spaces } = useAppState();
  const [draft, setDraft] = useState(() => note ?? newNote(defaults));
  const written = !!draft.text.trim();
  const links = linksIn(draft.text);

  const set = (patch: Partial<Note>) => {
    const next = { ...draft, ...patch, ...("text" in patch && { updatedAt: new Date().toISOString() }) };
    setDraft(next);
    dispatch({ type: "note/save", note: next });
  };
  const makeTask = () => {
    const [title, ...rest] = draft.text.trim().split("\n");
    const space = spaces.find((s) => s.id === draft.spaceId);
    openDialog({ type: "task", defaults: { title: title.slice(0, 200), description: rest.join("\n").trim(), spaceId: draft.spaceId, category: space ? SPACE_CATEGORY[space.kind] : null } });
  };

  return (
    <DialogFrame
      title={note ? "Note" : "New note"}
      onSubmit={closeDialog}
      footer={
        <>
          <div className="-ml-2 flex">
            <ColorPicker variant="ghost" none of="this note" value={draft.color} onChange={(color) => set({ color })} />
            <IconButton label={draft.pinned ? "Unpin" : "Pin to dashboard"} aria-pressed={draft.pinned} size="icon" onClick={() => set({ pinned: !draft.pinned })} className={cn(draft.pinned && "text-foreground")}><Pin className={cn(draft.pinned && "fill-current")} /></IconButton>
            <IconButton label="Make a task from this" size="icon" disabled={!written} onClick={makeTask}><ListPlus /></IconButton>
            <IconButton label="Delete note" size="icon" disabled={!written} onClick={() => { closeDialog(); deleteNote(draft); }}><Trash2 /></IconButton>
          </div>
          <p className="ml-auto text-[13px] text-muted-foreground max-sm:hidden">{written ? "Saved" : "Saves as you type"}</p>
          <Button type="submit" variant="default" className="max-sm:ml-auto">Done</Button>
        </>
      }
    >
      <Textarea
        data-autofocus
        aria-label="Note"
        placeholder="An idea, a link, something to remember…"
        maxLength={50_000}
        value={draft.text}
        onChange={(e) => set({ text: e.target.value })}
        className="min-h-52 resize-none rounded-none border-0 p-0 text-base leading-relaxed shadow-none focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
      />
      {links.length > 0 && <ul aria-label="Links in this note" className="space-y-1 text-[13px]">{links.map((l) => <li key={l}><ExternalLinkText href={l} /></li>)}</ul>}
      {spaces.length > 0 && <SpaceSelect aria-label="Belongs to" value={draft.spaceId} onChange={(spaceId) => set({ spaceId })} />}
    </DialogFrame>
  );
}
