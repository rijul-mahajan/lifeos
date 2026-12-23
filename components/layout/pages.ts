import { BriefcaseBusiness, CalendarCheck2, CalendarDays, CircleQuestionMark, Gift, GraduationCap, History, ListTodo, NotebookPen, Settings, StickyNote, SunMedium, Target } from "lucide-react";

/** Every page, grouped the way the sidebar shows them. */
export const NAV = [
  { label: null, pages: [
    { href: "/dashboard", label: "Dashboard", icon: SunMedium },
    { href: "/dashboard/planner", label: "Planner", icon: CalendarDays },
    { href: "/dashboard/tasks", label: "Tasks", icon: ListTodo },
    { href: "/dashboard/habits", label: "Habits", icon: CalendarCheck2 },
  ] },
  { label: "Write", pages: [
    { href: "/dashboard/notes", label: "Notes", icon: StickyNote },
    { href: "/dashboard/journal", label: "Journal", icon: NotebookPen },
  ] },
  { label: "Areas", pages: [
    { href: "/dashboard/study", label: "Study", icon: GraduationCap },
    { href: "/dashboard/career", label: "Career", icon: BriefcaseBusiness },
    { href: "/dashboard/goals", label: "Goals", icon: Target },
  ] },
  { label: "Progress", pages: [
    { href: "/dashboard/rewards", label: "Rewards", icon: Gift },
    { href: "/dashboard/history", label: "History", icon: History },
  ] },
];
export const SETTINGS = { href: "/dashboard/settings", label: "Settings", icon: Settings };
export const HELP = { href: "/dashboard/help", label: "Help", icon: CircleQuestionMark };
export const PAGES = [...NAV.flatMap((g) => g.pages), SETTINGS, HELP];
