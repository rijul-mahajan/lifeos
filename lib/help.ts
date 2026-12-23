/** All the teaching text in LifeOS: the tour, page hints and Help. Change a feature, change it here too. */

import { connected } from "./config.ts";

export const shortcut = (key: string) => (typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform) ? `⌘${key}` : `Ctrl+${key}`);

/* ---------- Tour ---------- */

export type TourStep = {
  href: string;
  /** `data-tour` names, best first. The first one visible is lit up. */
  targets: string[];
  title: string;
  text: string;
  /** Something to do for real. The rest of the page is off limits until the next step. */
  attempt?: { what: "task" | "note" | "search"; ask: string; done: string };
};

export const TOUR: TourStep[] = [
  {
    href: "/dashboard", targets: ["today"], title: "Your day at a glance",
    text: "How much of today is done, and when you did it. On a hard day, “Just the minimum” narrows everything down to a few basics.",
  },
  {
    href: "/dashboard/tasks", targets: ["add-task"], title: "Get it out of your head",
    text: "Type a title and press Enter. Dates, steps and reminders can wait. Finishing things earns XP, and coins to spend on rewards you choose.",
    attempt: { what: "task", ask: "Try it: add something small for today", done: "Added. That's all it takes." },
  },
  {
    href: "/dashboard/planner", targets: ["planner"], title: "See the week",
    text: "Classes, tasks and reminders share one week. Press + on any day to add something. Open a task to move it, or drag it if you use a mouse.",
  },
  {
    href: "/dashboard/planner", targets: ["reminders"], title: "Be reminded",
    text: "Reminders ring while LifeOS is open in a tab. Any you miss are waiting when you come back.",
  },
  {
    href: "/dashboard/notes", targets: ["quick-note"], title: "Write things down",
    text: "Ideas, links, anything. Pin a note to keep it on the dashboard. For longer thoughts, Journal has a page for every day.",
    attempt: { what: "note", ask: "Try it: jot something down and add it", done: "Saved. It's in the list below." },
  },
  {
    href: "/dashboard/study", targets: ["areas", "more"], title: "The bigger things",
    text: "Study, Career and Goals each keep their tasks, notes and focus time together. They're in the menu, under More on a phone. Use only the ones that fit your life.",
  },
  {
    href: "/dashboard/study", targets: ["search"], title: "The fastest way around",
    text: "Find anything, go anywhere, or type a thought and save it as a task, note or reminder.",
    attempt: { what: "search", ask: "Try it: open search, then close it to come back", done: "That works from every page." },
  },
  {
    href: "/dashboard", targets: ["help", "more"], title: "That's the tour",
    text: "Help is in the menu, under More on a phone. It has guides, shortcuts, fixes and this tour. Start with one task and one habit. The rest can wait.",
  },
];

/* ---------- Page hints ---------- */

/** One or two sentences per page. `topic` is the guide in Help with the rest. */
export const HINTS: Record<string, { text: string; topic: string }> = {
  "/dashboard/planner": { topic: "planner", text: "Press + on a day to add a task or reminder, and drag tasks between days with a mouse. Unfinished tasks move along to today by themselves." },
  "/dashboard/tasks": { topic: "tasks", text: "Click a task's name to give it a date, smaller steps or a reminder. The bars on the right set its priority." },
  "/dashboard/habits": { topic: "habits", text: "Check off today, or any earlier day you forgot. Click a habit's name to see its history or edit it." },
  "/dashboard/notes": { topic: "notes", text: "The first line becomes the title. A note can belong to a course or goal, and web links in it can be opened from the card." },
  "/dashboard/journal": { topic: "journal", text: "Write as much or as little as you like. Not sure how to start? Click the question under the page to use it as an opener." },
  "/dashboard/study": { topic: "study", text: "Add a course with its class times and they appear in your planner. For an exam, “Plan revision” spreads three sessions over the week before." },
  "/dashboard/career": { topic: "career", text: "Move a role along with the menu on its right. Applications that go quiet get a gentle nudge to follow up." },
  "/dashboard/goals": { topic: "goals", text: "Break a goal into small steps. Each step is an ordinary task, and progress fills in as you finish them." },
  "/dashboard/rewards": { topic: "points", text: "These are yours to invent. Coins get spent when you redeem something, but your XP and level never go down." },
};

/* ---------- Help ---------- */

export type Topic = { id: string; title: string; text: string[]; link?: { href: string; label: string } };

export const GUIDES: Topic[] = [
  { id: "dashboard", title: "Dashboard", link: { href: "/dashboard", label: "Open dashboard" }, text: [
    "Your three most important tasks, today's classes and reminders, habits, and any notes you've pinned.",
    "The percentage counts today's tasks and habits. “Just the minimum” hides everything except your basics until midnight, and “Reset today” moves unfinished tasks to Someday.",
  ] },
  { id: "planner", title: "Planner and reminders", link: { href: "/dashboard/planner", label: "Open planner" }, text: [
    "The week runs Monday to Sunday. Drag a task onto a day, or to Someday when it has no date. Without a mouse, click the task and change its date.",
    "Reminders can repeat, and can stand alone or belong to a task. When one rings you can mark it done or snooze it. The calendar button above the list exports them for your phone's calendar.",
  ] },
  { id: "tasks", title: "Tasks", link: { href: "/dashboard/tasks", label: "Open tasks" }, text: [
    "Add one by typing and pressing Enter. Click its name for a date, priority, smaller steps, a reminder or a plan.",
    "Steps are the best trick for something you keep avoiding: only the next one is shown. Finishing a step marks the task as started.",
  ] },
  { id: "habits", title: "Habits", link: { href: "/dashboard/habits", label: "Open habits" }, text: [
    "Habits can be daily, on certain days, or once a week. You can fill in earlier days, back to when the habit was created.",
    "Pausing keeps a habit's history. Missing a day never costs points, and you can hide streaks in Settings.",
  ] },
  { id: "notes", title: "Notes", link: { href: "/dashboard/notes", label: "Open notes" }, text: [
    "The first line is the title. Give a note a colour, pin it to the dashboard, or attach it to a course, application or goal.",
    "Inside a note, the list button turns it into a task. Choose “With links” in the filter to use notes as bookmarks.",
  ] },
  { id: "journal", title: "Journal and check-ins", link: { href: "/dashboard/journal", label: "Open journal" }, text: [
    "One page a day, saved as you type. The dashboard's check-in edits the same day and adds sleep, food and movement.",
    "Past entries can be searched, and a page from a month or a year ago appears when there is one.",
  ] },
  { id: "study", title: "Study", link: { href: "/dashboard/study", label: "Open study" }, text: [
    "Each course holds its class times, assignments, exams, notes and focus time. Class times show in your planner.",
    "“Plan revision” adds sessions seven, three and one days before an exam, skipping any day that has passed.",
  ] },
  { id: "career", title: "Career", link: { href: "/dashboard/career", label: "Open career" }, text: [
    "Follow each application from saved to offer. Add tasks to it for next steps, such as preparing for an interview.",
  ] },
  { id: "goals", title: "Goals", link: { href: "/dashboard/goals", label: "Open goals" }, text: [
    "A goal is a set of small steps with an optional date. Open one and use its menu to mark it as reached.",
  ] },
  { id: "focus", title: "Focus timer", text: [
    "Choose 15, 25 or 50 minutes and, if you like, what it's for. It keeps running while you move around LifeOS, and after a reload. A break follows.",
    "Stopping early still counts the time. Start it from Focus in the menu, a course or goal, or the timer beside a task on larger screens.",
  ] },
  { id: "points", title: "Points and rewards", link: { href: "/dashboard/rewards", label: "Open rewards" }, text: [
    "Tasks and habits earn XP and coins. XP raises your level and never goes down. Coins are for rewards you make up yourself.",
    "There's a limit on coins per day, so there's no reason to overdo it. You can change it, and the points for new tasks and habits, in Settings.",
  ] },
];

export const TIPS: string[] = [
  "Start with one habit you'd manage on a bad day. Add the next when it feels boring.",
  "Make the first step of a task tiny, like “open the document”. Starting is usually the hard part.",
  "Pick a few things for today and leave the rest in Someday. Three finished beats ten carried over.",
  "Low on energy? Use “Just the minimum” before you've fallen behind, not after.",
  "Pin the notes you look up every week: opening hours, your timetable, a meeting link.",
  connected ? "Export a backup from Settings now and then, so you own a copy too." : "Export a backup from Settings now and then. Your data lives only in this browser.",
];

export const shortcuts = () => [
  { keys: shortcut("K"), what: "Search, go somewhere or add something" },
  { keys: shortcut("B"), what: "Collapse or expand the sidebar" },
  { keys: shortcut("Enter"), what: "Save a quick note" },
  { keys: "Enter", what: "Add a quick task" },
  { keys: "Esc", what: "Close whatever is open" },
];

export const FAQ: Topic[] = [
  { id: "storage", title: "Where is my data kept?", text: [connected ? "In your account, where other people using LifeOS can't see it. This browser keeps a copy so LifeOS opens quickly and nothing is lost when your connection drops. Logging out removes that copy." : "In this browser, on this device, and nowhere else. There's no account and nothing is sent anywhere. That also means another browser or device won't see it."] },
  { id: "move", title: "Can I move to another device?", link: { href: "/dashboard/settings", label: "Open settings" }, text: [connected ? "Yes. Log in there and everything is waiting. Changes made on one device show up on the others within about half a minute." : "Yes. Export a backup in Settings, copy the file across, and import it there. The two copies won't stay in sync afterwards."] },
  { id: "fresh", title: "How do I start over?", link: { href: "/dashboard/settings", label: "Open settings" }, text: ["Choose “Start fresh” in Settings. It erases everything and gives you a few starter habits and rewards again, all editable. Export a backup first if you might want anything back."] },
  { id: "late", title: "What happens to unfinished tasks?", text: ["They move along to today, with no penalty. If they pile up, “Reset today” sends them all to Someday, and you can undo that."] },
  { id: "undo", title: "I checked something off by mistake", text: ["Uncheck it. You keep the points, and checking it off again won't pay twice. Deleted tasks and notes offer an Undo for a few seconds."] },
  { id: "sounds", title: "How do I mute or change the sounds?", link: { href: "/dashboard/settings", label: "Open settings" }, text: ["Use the speaker at the top of the dashboard on a larger screen, or press the search button and type “mute” anywhere. Settings has the volume, and a switch for button presses only."] },
  { id: "hints", title: "Can I turn the hints off?", text: ["Yes, with the switch at the top of this page. The ? beside a page's title brings back that page's hint whenever you want it."] },
];

export const FIXES: Topic[] = [
  { id: "quiet", title: "A reminder didn't ring", link: { href: "/dashboard/settings", label: "Notification settings" }, text: [
    "Reminders can only ring while LifeOS is open in a tab. If it was closed, the reminder shows as soon as you come back.",
    "If LifeOS was open, check that notifications are allowed in Settings and that your device isn't in a do-not-disturb mode. For alerts while it's closed, export your reminders to a calendar app.",
  ] },
  { id: "silent", title: "I can't hear any sounds", link: { href: "/dashboard/settings", label: "Sound settings" }, text: ["Browsers keep a page silent until you've pressed something on it, so the first reminder after opening LifeOS may only show. Otherwise check that sounds are on in Settings, that the browser tab isn't muted, and your device's volume."] },
  { id: "gone", title: "My data has disappeared", text: [
    connected ? "Check that you're logged in with the same email as before. Settings shows which one. Google and a password reach the same account when the email is the same." : "Check that you're in the same browser and profile as before, and not in a private window. Clearing site data also clears LifeOS.",
    "If you have a backup file, import it in Settings.",
  ] },
  { id: "unsaved", title: "It says a change wasn't saved", link: { href: "/dashboard/settings", label: "Export a backup" }, text: [connected ? "Your account couldn't be reached. The change is kept in this browser and sent when you're back online. Don't log out until Settings says everything is saved." : "Browser storage is full or blocked. Export a backup before you close the tab, then allow storage for this site or free some space and reload."] },
  { id: "import", title: "My backup won't import", text: ["Only files exported from LifeOS work, and they need to be unedited. When an import fails, nothing is changed."] },
  { id: "coins", title: "I didn't get any coins", link: { href: "/dashboard/rewards", label: "Open rewards" }, text: ["You've probably reached today's coin limit, or finished this task before. XP has no limit. Rewards shows how many coins you've earned today."] },
  { id: "wrong-day", title: "Today shows the wrong date", link: { href: "/dashboard/settings", label: "Check your time zone" }, text: ["LifeOS follows the time zone in Settings. Set it to Automatic to use your device's."] },
];

export const TOPICS = [...GUIDES, ...FAQ, ...FIXES];

/** Every word has to appear somewhere in the topic, in any order. */
export const matches = (topic: Topic, query: string) => {
  const text = [topic.title, ...topic.text].join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word));
};
