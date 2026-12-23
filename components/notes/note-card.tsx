"use client";

import { ExternalLink, Pin, PinOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dot, IconButton } from "@/components/shared";
import { formatDay, relativeDay, dayOf } from "@/lib/dates";
import { linkName } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Note } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { cn } from "@/lib/utils";

const URL_PATTERN = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/gi;
export const linksIn = (text: string) => [...new Set(text.match(URL_PATTERN) ?? [])];

export function deleteNote(note: Note) {
  dispatch({ type: "note/delete", id: note.id });
  toast("Note deleted", { action: { label: "Undo", onClick: () => dispatch({ type: "note/save", note }) } });
}

export const noteTint = (color: number | null) =>
  color === null ? undefined : { background: `color-mix(in oklab, var(--c${color}) 9%, var(--card))`, borderColor: `color-mix(in oklab, var(--c${color}) 26%, var(--border))` };

export function ExternalLinkText({ href, className }: { href: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex max-w-full items-center gap-1 rounded-sm align-bottom text-foreground underline decoration-tick underline-offset-3 hover:decoration-current", className)}>
      <span className="truncate">{linkName(href)}</span><ExternalLink aria-hidden className="size-3 shrink-0" /><span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** Splitting on the captured pattern leaves links at the odd positions. */
const linked = (text: string) => text.split(URL_PATTERN).map((part, i) => (i % 2 ? <ExternalLinkText key={i} href={part} className="pointer-events-auto relative z-1" /> : part));

export function NoteCard({ note, hideSpace }: { note: Note; hideSpace?: boolean }) {
  const { spaces, settings } = useAppState();
  const today = useToday();
  const [title, ...rest] = note.text.trim().split("\n");
  const body = rest.join("\n").trim();
  const space = hideSpace ? undefined : spaces.find((s) => s.id === note.spaceId);
  const edited = dayOf(new Date(note.updatedAt), settings.timeZone);
  return (
    <article style={noteTint(note.color)} className="group relative flex min-h-32 flex-col rounded-xl border bg-card p-4 shadow-panel transition-[border-color,translate] duration-200 hover:border-input motion-safe:hover:-translate-y-0.5">
      <button type="button" aria-label={`Open note: ${linkName(title)}`} onClick={() => openDialog({ type: "note", note })} className="absolute inset-0 rounded-xl" />
      <div className="pointer-events-none relative min-w-0 flex-1 wrap-anywhere">
        <h3 className={cn("line-clamp-3 font-medium", note.pinned ? "pr-8" : "pointer-fine:group-hover:pr-14")}>{linked(title)}</h3>
        {body && <p className="mt-1.5 line-clamp-6 text-[13px] leading-relaxed whitespace-pre-line text-soft">{linked(body)}</p>}
      </div>
      <p className="pointer-events-none relative mt-3 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        {space && <><Dot color={space.color} /><span className="truncate">{space.name}</span><span aria-hidden>·</span></>}
        <span className="shrink-0">{edited > today ? formatDay(edited, { month: "short", day: "numeric" }) : relativeDay(edited, today)}</span>
      </p>
      <div className="absolute top-2 right-2 flex">
        <IconButton label={`Delete note: ${linkName(title)}`} tip="Delete note" size="icon-sm" onClick={() => deleteNote(note)} className="transition-opacity focus-visible:opacity-100 pointer-coarse:hidden pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"><Trash2 /></IconButton>
        <IconButton
          label={`${note.pinned ? "Unpin" : "Pin"} note: ${linkName(title)}`}
          tip={note.pinned ? "Unpin" : "Pin to dashboard"}
          onClick={() => dispatch({ type: "note/save", note: { ...note, pinned: !note.pinned } })}
          className={cn("transition-opacity focus-visible:opacity-100", note.pinned ? "text-foreground" : "pointer-coarse:hidden pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100")}
        >
          {note.pinned ? <><Pin className="fill-current pointer-fine:group-hover:hidden" /><PinOff className="hidden pointer-fine:group-hover:block" /></> : <Pin />}
        </IconButton>
      </div>
    </article>
  );
}
