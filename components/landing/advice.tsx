import { CalendarDays } from "lucide-react";
import { AREA_ICONS } from "@/components/layout/pages";
import { needs } from "./example";
import { Needs } from "./needs";

/** Worked out while the page is built, so visitors get the app's own suggestions without downloading its rules. */
export function Advice() {
  return <Needs items={needs().map(({ area, ...item }) => { const Icon = area ? AREA_ICONS[area] : CalendarDays; return { ...item, icon: <Icon aria-hidden strokeWidth={1.8} /> }; })} />;
}
