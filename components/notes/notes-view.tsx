"use client";

import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { EmptyState, PageHeader, Panel } from "@/components/shared";
import { SpaceSelect } from "@/components/spaces/space-select";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { newNote } from "@/lib/defaults";
import { play } from "@/lib/sound";
import { dispatch, useAppState } from "@/lib/store";
import type { Note } from "@/lib/types";
import { openDialog } from "@/lib/ui";
import { linksIn, NoteCard } from "./note-card";

const LINKS = "links";

/** Type and press Ctrl+Enter, or Add. Opening the editor is only for longer notes. */
function QuickNote({ spaceId }: { spaceId: string | null }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    dispatch({ type: "note/save", note: newNote({ text, spaceId }) });
    play("add");
    setText("");
  };
  return (
    <Panel data-tour="quick-note" className="mb-5 focus-within:border-input">
      <form onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Textarea
          aria-label="Quick note"
          placeholder="Write something down…"
          maxLength={50_000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); } }}
          className="min-h-14 resize-none border-0 bg-transparent px-5 py-4 shadow-none focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
        />
        {text.trim() && (
          <div className="flex animate-rise items-center justify-between px-5 pb-3.5">
            <span className="text-[13px] text-muted-foreground max-sm:hidden">The first line becomes the title</span>
            <Button type="submit" variant="default" size="sm" className="ml-auto">Add note</Button>
          </div>
        )}
      </form>
    </Panel>
  );
}

export function NotesView() {
  const { notes, spaces } = useAppState();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const shown = notes
    .filter((n) => n.text.toLowerCase().includes(q) && (!filter || (filter === LINKS ? linksIn(n.text).length > 0 : n.spaceId === filter)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pinned = shown.filter((n) => n.pinned);
  const others = shown.filter((n) => !n.pinned);
  const group = (title: string | null, list: Note[]) => list.length > 0 && (
    <section className="mb-7">
      {title && <h2 className="mb-2.5 text-[13px] font-medium text-muted-foreground">{title}</h2>}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">{list.map((n) => <NoteCard key={n.id} note={n} />)}</div>
    </section>
  );

  return (
    <>
      <PageHeader title="Notes"><Button type="button" variant="default" onClick={() => openDialog({ type: "note" })}><Plus />New note</Button></PageHeader>
      <QuickNote spaceId={spaces.some((s) => s.id === filter) ? filter : null} />
      {notes.length > 0 && (
        <div className="mb-5 flex gap-2">
          <InputGroup className="flex-1 pointer-coarse:h-10">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} />
          </InputGroup>
          <SpaceSelect aria-label="Show" value={filter} onChange={setFilter} before={[{ value: "", label: "All notes" }, { value: LINKS, label: "With links" }]} className="w-36 shrink-0 sm:w-48" />
        </div>
      )}
      {group(others.length ? "Pinned" : null, pinned)}
      {group(pinned.length ? "Others" : null, others)}
      {!shown.length && (
        <EmptyState title={notes.length ? "No notes match." : "Ideas, links, things to remember. Notes you pin show up on the dashboard."}>
          {notes.length > 0 && <Button type="button" variant="outline" onClick={() => { setQuery(""); setFilter(null); }}>Show all notes</Button>}
        </EmptyState>
      )}
    </>
  );
}
