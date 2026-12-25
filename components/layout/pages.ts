import {
  Brain, BriefcaseBusiness, CalendarCheck2, CalendarDays, CircleQuestionMark, ClipboardCheck, FileText, Gift, GraduationCap, HeartPulse, History, House, LayoutGrid, ListTodo, NotebookPen,
  Palmtree, Settings, Sprout, StickyNote, SunMedium, Target, UsersRound, Wallet, type LucideIcon,
} from "lucide-react";
import { AREA_IDS, AREAS, areaHref } from "@/lib/areas";
import type { AreaId } from "@/lib/types";

export const AREA_ICONS: Record<AreaId, LucideIcon> = {
  health: HeartPulse, mind: Brain, career: BriefcaseBusiness, money: Wallet, relationships: UsersRound, growth: Sprout, home: House, goals: Target, leisure: Palmtree, admin: FileText,
};

/** Every page, grouped the way the sidebar shows them. */
export const NAV = [
  { label: null, pages: [
    { href: "/dashboard", label: "Dashboard", icon: SunMedium },
    { href: "/dashboard/planner", label: "Planner", icon: CalendarDays },
    { href: "/dashboard/tasks", label: "Tasks", icon: ListTodo },
    { href: "/dashboard/habits", label: "Habits", icon: CalendarCheck2 },
    { href: "/dashboard/review", label: "Weekly review", icon: ClipboardCheck },
  ] },
  { label: "Write", pages: [
    { href: "/dashboard/notes", label: "Notes", icon: StickyNote },
    { href: "/dashboard/journal", label: "Journal", icon: NotebookPen },
  ] },
  { label: "Areas", pages: [
    { href: "/dashboard/areas", label: "All areas", icon: LayoutGrid },
    ...AREA_IDS.map((id) => ({ href: areaHref(id), label: AREAS[id].label, icon: AREA_ICONS[id] })),
  ] },
  { label: "Progress", pages: [
    { href: "/dashboard/rewards", label: "Rewards", icon: Gift },
    { href: "/dashboard/history", label: "History", icon: History },
  ] },
];
/** Part of Growth, so it isn't in the sidebar. */
export const STUDY = { href: "/dashboard/study", label: "Study", icon: GraduationCap };
export const SETTINGS = { href: "/dashboard/settings", label: "Settings", icon: Settings };
export const HELP = { href: "/dashboard/help", label: "Help", icon: CircleQuestionMark };
export const PAGES = [...NAV.flatMap((g) => g.pages), STUDY, SETTINGS, HELP];
