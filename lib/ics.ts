import { nextRing } from "./reminders.ts";
import type { Reminder } from "./types.ts";

const compact = (s: string) => s.replace(/[-:]/g, "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Calendar files allow 75 bytes a line. 24 characters is safe even when each takes three. */
const fold = (line: string) => (line.length <= 60 && /^[\x20-\x7e]*$/.test(line) ? line : line.match(/.{1,24}/gu)!.join("\r\n "));

function rule(r: Reminder, date: string): string | null {
  const day = Number(date.slice(8));
  // Matches addMonths: the 31st means the last day of a shorter month.
  const last = day > 28 ? `;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i).join(",")};BYSETPOS=-1` : "";
  switch (r.repeat) {
    case "none": return null;
    case "daily": return "FREQ=DAILY";
    case "weekdays": return "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR";
    case "weekly": return "FREQ=WEEKLY";
    case "monthly": return `FREQ=MONTHLY${last}`;
    case "yearly": return `FREQ=YEARLY${last && `;BYMONTH=${Number(date.slice(5, 7))}${last}`}`;
  }
}

/** A calendar file with an alert, so a phone can ring even when LifeOS is closed. */
export function toCalendar(reminders: Reminder[], now: Date): string {
  const events = reminders.flatMap((r) => {
    const at = nextRing(r);
    if (!at) return [];
    // The original date keeps "the 31st" from turning into "the 28th" when exported in February.
    const rrule = rule(r, r.date);
    return [
      "BEGIN:VEVENT", `UID:${r.id}@lifeos`, `DTSTAMP:${compact(now.toISOString().slice(0, 19))}Z`,
      `DTSTART:${compact(at)}00`, "DURATION:PT15M", ...(rrule ? [`RRULE:${rrule}`] : []), `SUMMARY:${escape(r.title)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${escape(r.title)}`, "END:VALARM", "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LifeOS//Reminders//EN", ...events, "END:VCALENDAR", ""].map((l) => l && fold(l)).join("\r\n");
}
