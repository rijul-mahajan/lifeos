import { addDays, daysBetween } from "./dates.ts";
import { newRecord } from "./defaults.ts";
import type { Day, LifeRecord, State } from "./types.ts";

/** Purchases kept for each thing. Enough to see how often it's bought without the list growing for ever. */
export const KEEP = 6;

/** "2 kg Rice" and "rice" are the same thing. */
export const itemKey = (label: string) =>
  label.trim().toLowerCase().replace(/^\d+(?:[.,]\d+)?\s*(?:(?:x|kg|g|l|ml|pcs|packs?|bottles?|dozen)\s+(?:of\s+)?|\s)(?=\S)/, "");

export const toBuy = (state: State) => state.records.filter((r) => r.kind === "buy").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
export const boughtOn = (state: State, day: Day) => state.records.filter((r) => r.kind === "bought" && r.date === day);

/** What typing "milk, eggs" adds. Something already on the list is only changed when it was typed differently, like "2 milk". */
export function newItems(state: State, text: string, today: Day): LifeRecord[] {
  const open = toBuy(state), items = new Map<string, LifeRecord>(), at = Date.now();
  // The comma in "1,5 l milk" isn't a new thing.
  for (const label of text.split(/,(?!\d)|\n/).map((t) => t.trim().slice(0, 120)).filter(Boolean)) {
    const key = itemKey(label), same = items.get(key) ?? open.find((r) => itemKey(r.label) === key);
    if (same?.label.toLowerCase() === label.toLowerCase()) continue;
    items.set(key, same ? { ...same, label } : newRecord(today, { area: "home", kind: "buy", label, createdAt: new Date(at + items.size).toISOString() }));
  }
  return [...items.values()];
}

/** Things bought before that aren't on the list: probably running low first, then the most usual. */
export function buyAgain(state: State, today: Day) {
  const open = new Set(toBuy(state).map((r) => itemKey(r.label))), seen = new Map<string, LifeRecord[]>();
  for (const r of state.records) if (r.kind === "bought" && !open.has(itemKey(r.label))) seen.set(itemKey(r.label), [...(seen.get(itemKey(r.label)) ?? []), r]);
  return [...seen.values()].flatMap((list) => {
    const days = [...new Set(list.map((r) => r.date))].sort(), last = days.at(-1)!, since = daysBetween(last, today);
    if (since <= 0) return [];
    // Three purchases show a rhythm. Long past it, they've simply stopped buying it.
    const gaps = days.slice(1).map((d, i) => daysBetween(days[i], d)).sort((a, b) => a - b), usual = gaps[Math.floor(gaps.length / 2)];
    return [{ label: list.find((r) => r.date === last)!.label, low: gaps.length >= 2 && since >= usual && since <= usual * 3, times: days.length, last }];
  }).filter((x) => x.low || x.last > addDays(today, -90)).sort((a, b) => Number(b.low) - Number(a.low) || b.times - a.times || b.last.localeCompare(a.last));
}
