"use client";

import { Bell, BookOpen, CircleQuestionMark, ListTodo, LogOut, NotebookPen, Repeat2, ShoppingBasket, StickyNote, Timer, Volume2, VolumeX, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { askToLogOut } from "@/components/settings/account";
import { Dot } from "@/components/shared";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { money, spending } from "@/lib/money";
import { connected } from "@/lib/config";
import { relativeDay } from "@/lib/dates";
import { newCheckIn, newNote, newRecord, newTask } from "@/lib/defaults";
import { matches, TOPICS } from "@/lib/help";
import { play, setSound, sound } from "@/lib/sound";
import { newItems } from "@/lib/shopping";
import { SPACE_META, spaceHref } from "@/lib/spaces";
import { dispatch, useAppState, useToday } from "@/lib/store";
import { dialog, openDialog, palette } from "@/lib/ui";
import { PAGES } from "./pages";

const MOST = 5;

/** Ctrl+K: find anything, go anywhere, or write something down without leaving the page. */
export function Palette() {
  const open = palette.use();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        palette.set(!palette.get());
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <Dialog open={open} onOpenChange={palette.set}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        // When a result opened a dialog, focus belongs there and not back on the search button.
        onCloseAutoFocus={(e) => { if (dialog.get().open) e.preventDefault(); }}
        className="top-[12dvh] translate-y-0 gap-0 overflow-hidden rounded-xl bg-card p-0 shadow-float sm:max-w-[560px]"
      >
        <DialogTitle className="sr-only">Search or add</DialogTitle>
        <Results />
      </DialogContent>
    </Dialog>
  );
}

function Results() {
  const state = useAppState();
  const today = useToday();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { on } = sound.use();
  const text = query.trim();
  const q = text.toLowerCase();
  const has = (...values: string[]) => values.some((v) => v.toLowerCase().includes(q));

  const run = (action: () => void) => () => { palette.set(false); action(); };
  const go = (href: string) => run(() => router.push(href));
  const item = (key: string, icon: ReactNode, label: ReactNode, onSelect: () => void, hint?: string) => (
    <CommandItem key={key} value={key} onSelect={onSelect} className="gap-3 rounded-lg px-3 py-2.5">
      {icon}<span className="min-w-0 flex-1 truncate">{label}</span>{hint && <span className="shrink-0 text-[13px] text-muted-foreground">{hint}</span>}
    </CommandItem>
  );
  const pages = PAGES.filter((p) => has(p.label)).map((p) => item(p.href, <p.icon strokeWidth={1.8} />, p.label, go(p.href)));
  if (["shopping list", "grocery list", "groceries"].some((w) => w.includes(q))) pages.push(item("shopping", <ShoppingBasket strokeWidth={1.8} />, "Shopping list", go("/dashboard/home")));

  const addToList = () => {
    const items = newItems(state, text, today);
    if (!items.length) return toast("Already on the list");
    dispatch({ type: "shop/add", items });
    toast.success("Added to the shopping list", { description: items.map((r) => r.label).join(", ") });
  };

  const spent = spending(text);

  const addToJournal = () => {
    const entry = state.checkIns.find((c) => c.date === today) ?? newCheckIn(today);
    dispatch({ type: "checkin/save", checkIn: { ...entry, notes: [entry.notes.trimEnd(), text].filter(Boolean).join("\n") } });
    play("add");
    toast.success("Added to today's journal");
  };

  return (
    <Command shouldFilter={false} loop className="bg-transparent [&_[cmdk-group-heading]]:px-3 [&_[data-slot=command-input-wrapper]]:h-13 [&_[data-slot=command-input-wrapper]]:px-4.5">
      <CommandInput aria-label="Search or add" placeholder="Search, or type something to add…" value={query} onValueChange={setQuery} maxLength={200} className="text-[15px]" />
      <CommandList className="max-h-[min(60dvh,440px)] p-1.5">
        {!text ? (
          <>
            <CommandGroup heading="Add">
              {item("task", <ListTodo />, "Task", run(() => openDialog({ type: "task", defaults: { due: today } })))}
              {item("note", <StickyNote />, "Note", run(() => openDialog({ type: "note" })))}
              {item("reminder", <Bell />, "Reminder", run(() => openDialog({ type: "reminder" })))}
              {item("upkeep", <Repeat2 />, "Bill, chore or renewal", run(() => openDialog({ type: "upkeep" })))}
              {item("focus", <Timer />, "Focus session", run(() => openDialog({ type: "focus" })))}
            </CommandGroup>
            <CommandGroup heading="Go to">{pages}</CommandGroup>
          </>
        ) : (
          <>
            {pages.length > 0 && <CommandGroup heading="Go to">{pages}</CommandGroup>}
            {["mute", "unmute", "sound", "volume", "audio"].some((w) => q.length > 2 && w.includes(q)) && (
              <CommandGroup heading="Sound">{item("sound", on ? <VolumeX /> : <Volume2 />, on ? "Mute sounds" : "Turn sounds on", run(() => setSound({ on: !on })))}</CommandGroup>
            )}
            {connected && q.length > 2 && ["log out", "sign out", "logout"].some((w) => w.includes(q)) && (
              <CommandGroup heading="Account">{item("log-out", <LogOut />, "Log out", run(() => askToLogOut()))}</CommandGroup>
            )}
            <Found heading="Courses, applications, goals and people">
              {state.spaces.filter((s) => has(s.name, s.detail)).slice(0, MOST).map((s) => item(s.id, <span className="grid size-4 place-items-center [&>span]:size-2"><Dot color={s.color} /></span>, s.name, go(spaceHref(s)), SPACE_META[s.kind].title))}
            </Found>
            <Found heading="Tasks">
              {state.tasks.filter((t) => has(t.title, t.description)).sort((a, b) => Number(a.status === "done") - Number(b.status === "done")).slice(0, MOST)
                .map((t) => item(t.id, <ListTodo />, t.title, run(() => openDialog({ type: "task", task: t })), t.status === "done" ? "Done" : t.due ? relativeDay(t.due, today) : undefined))}
            </Found>
            <Found heading="Comes round again">
              {state.upkeep.filter((u) => has(u.title)).slice(0, MOST).map((u) => item(u.id, <Repeat2 />, u.title, run(() => openDialog({ type: "upkeep", upkeep: u })), relativeDay(u.due, today)))}
            </Found>
            <Found heading="Notes">
              {state.notes.filter((n) => has(n.text)).slice(0, MOST).map((n) => item(n.id, <StickyNote />, n.text.trim().split("\n")[0], run(() => openDialog({ type: "note", note: n }))))}
            </Found>
            <Found heading="Journal">
              {state.checkIns.filter((c) => has(c.notes, c.wentWell, c.wentBadly, c.improve)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, MOST)
                .map((c) => item(c.date, <BookOpen />, [c.notes, c.wentWell, c.wentBadly, c.improve].find((v) => has(v))!, go(`/dashboard/journal?day=${c.date}`), relativeDay(c.date, today)))}
            </Found>
            <Found heading="Help">
              {TOPICS.filter((t) => matches(t, q)).sort((a, b) => Number(has(b.title)) - Number(has(a.title))).slice(0, 3).map((t) => item(`help-${t.id}`, <CircleQuestionMark />, t.title, go(`/dashboard/help?topic=${t.id}`)))}
            </Found>
            <CommandGroup heading={`Add “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”`}>
              {spent && item("add-spending", <Wallet />, `As spending: ${money(state, spent.amount)}, ${spent.label}`, run(() => { dispatch({ type: "record/save", record: newRecord(today, spent) }); toast.success("Spending added", { description: `${money(state, spent.amount)}, ${spent.label}` }); }))}
              {item("add-task", <ListTodo />, "As a task for today", run(() => { dispatch({ type: "task/save", task: newTask(state.settings, { title: text, due: today, difficulty: "easy" }) }); toast.success("Added to today", { description: text }); }))}
              {item("add-shopping", <ShoppingBasket />, "To the shopping list", run(addToList))}
              {item("add-note", <StickyNote />, "As a note", run(() => { dispatch({ type: "note/save", note: newNote({ text }) }); play("add"); toast.success("Note added", { description: text }); }))}
              {item("add-reminder", <Bell />, "As a reminder…", run(() => openDialog({ type: "reminder", defaults: { title: text } })))}
              {item("add-journal", <NotebookPen />, "To today's journal", run(addToJournal))}
            </CommandGroup>
          </>
        )}
        <CommandEmpty>Nothing found.</CommandEmpty>
      </CommandList>
    </Command>
  );
}

const Found = ({ heading, children }: { heading: string; children: ReactNode[] }) => children.length > 0 && <CommandGroup heading={heading}>{children}</CommandGroup>;
