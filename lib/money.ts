import { addDays, addMonths, daysBetween, formatDay } from "./dates.ts";
import type { Day, LifeRecord, Space, State, Upkeep } from "./types.ts";
import { isPay, nextDue } from "./upkeep.ts";

export const money = (state: State, n: number) => {
  const { currency } = state.settings;
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  return new Intl.NumberFormat(undefined, { ...(currency && { style: "currency", currency, currencyDisplay: "narrowSymbol" }), minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(n);
};
export const total = (records: LifeRecord[]) => records.reduce((n, r) => n + r.amount, 0);
const cents = (n: number) => Math.round(n * 100) / 100;

/** "45 coffee" typed anywhere is spending. Null when it doesn't start with an amount and something to call it. */
export function spending(text: string) {
  const [, number, label] = /^(\d{1,9}(?:[.,]\d{1,2})?)\s+(\p{L}.*)$/u.exec(text.trim()) ?? [];
  const amount = number ? toAmount(number) : null;
  return amount ? { amount, label } : null;
}
/** What was typed as a number, or null. Both 4.50 and 4,50 are common. */
export function toAmount(text: string) {
  const n = cents(Number(text.trim().replace(",", ".")));
  return n > 0 && n < 1e9 ? n : null;
}

/* ---------- Saving up and paying off ---------- */

/** A goal with an amount. How much is kept in a record, so it syncs like any other and needs no column of its own. */
export const potIds = (spaceId: string) => ({ target: `${spaceId}:target`, start: `${spaceId}:start`, pay: `${spaceId}:pay` });

export type Pot = { space: Space; debt: boolean; target: number; done: number; left: number; pay?: Upkeep; /** The last day money went in. */ last: Day | null };
export function potOf(state: State, space: Space): Pot | null {
  const ids = potIds(space.id), goal = state.records.find((r) => r.id === ids.target);
  if (!goal || space.kind !== "goal") return null;
  const mine = state.records.filter((r) => r.spaceId === space.id);
  const put = mine.filter((r) => r.kind === "saved");
  const done = cents(total(put) - total(mine.filter((r) => r.kind === "withdrawn")));
  return {
    space, debt: goal.group === "debt", target: goal.amount, done, left: Math.max(0, cents(goal.amount - done)), pay: state.upkeep.find((u) => u.id === ids.pay),
    last: put.filter((r) => r.group !== "start").reduce<Day | null>((a, r) => (a && a > r.date ? a : r.date), null),
  };
}
export const potsIn = (state: State) => state.spaces.filter((s) => !s.archived).flatMap((s) => potOf(state, s) ?? []);

/** Everything that still comes round. A monthly amount rests once its goal is full, and wakes if money is taken out. */
export const upkeepNow = (state: State) => state.upkeep.filter((u) => {
  const space = isPay(u) && state.spaces.find((s) => s.id === u.spaceId);
  return !space || (!space.archived && potOf(state, space)?.left !== 0);
});
/** What doing it costs. The last payment is only what's left. */
export function costOf(state: State, u: Upkeep) {
  const space = isPay(u) && state.spaces.find((s) => s.id === u.spaceId), pot = space && potOf(state, space);
  return pot ? Math.min(u.amount, pot.left) : u.amount;
}

/** When it's done at the current pace, and what a month it takes to make the date. */
export function potPlan({ space, left, pay }: Pot, today: Day) {
  let ends: Day | null = null;
  if (pay && pay.amount > 0 && left > 0) {
    const times = Math.ceil(left / pay.amount);
    // shortcut: a plan longer than 600 payments has no end date, raise it if anyone needs one.
    if (times <= 600) for (let n = 0, at: Day | null = pay.due; n < times && at; n++) { ends = at; at = nextDue({ ...pay, due: at }, at); }
  }
  let months = 0;
  if (space.due && space.due >= today) while (addMonths(today, months) <= space.due) months++;
  return { ends, late: !!ends && !!space.due && ends > space.due, needed: months ? Math.ceil(left / months) : null };
}
const monthOf = (day: Day) => formatDay(day, { month: "long", year: "numeric" });
export function potNote(state: State, pot: Pot, today: Day) {
  if (!pot.left) return pot.debt ? "Paid off" : "All saved";
  const { ends, late, needed } = potPlan(pot, today), by = pot.space.due && monthOf(pot.space.due);
  if (late) return `Done in ${monthOf(ends!)}, after your date.${needed ? ` ${money(state, needed)} a month would make it.` : ""}`;
  if (ends) return `On course for ${monthOf(ends)}`;
  return needed ? `${money(state, needed)} a month gets there by ${by}` : `${money(state, pot.left)} to go`;
}

/* ---------- The month ---------- */

export function moneyMonth(state: State, today: Day) {
  const first = `${today.slice(0, 7)}-01`, end = addDays(addMonths(first, 1), -1);
  const month = state.records.filter((r) => r.date >= first && r.date <= end);
  const of = (kind: LifeRecord["kind"]) => month.filter((r) => r.kind === kind && r.group !== "start");
  const expenses = of("expense"), spent = total(expenses);
  // Money put towards something isn't spent, but it isn't there to spend either.
  const aside = total(of("saved")) - total(of("withdrawn"));
  // Every payment still to come this month, so a weekly one counts more than once.
  let bills = 0;
  for (const u of upkeepNow(state)) {
    if (!u.amount) continue;
    for (let at: Day | null = u.due; at && at <= end; at = nextDue({ ...u, due: at }, at)) bills += costOf(state, u);
  }
  const { budget, limits } = state.settings;
  const daysLeft = daysBetween(today, end) + 1;
  const used = spent + bills + aside, left = cents(budget - used);
  const sums = Object.groupBy(expenses, (r) => r.group || "Other");
  const groups = [...new Set([...Object.keys(sums), ...Object.keys(limits)])]
    .map((name) => ({ name, amount: total(sums[name] ?? []), limit: limits[name] ?? 0 })).sort((a, b) => b.amount - a.amount);
  return { spent, bills, aside, used, income: total(of("income")), left, daysLeft, perDay: Math.max(0, left) / daysLeft, groups, passed: Number(today.slice(8)) / Number(end.slice(8)) };
}

/** What buying something does to the rest of the month. */
export function afford(state: State, today: Day, price: number) {
  const m = moneyMonth(state, today), after = cents(m.left - price);
  if (after < 0) return { fits: false, text: `Not this month. It's ${money(state, -after)} more than what's left after bills.` };
  return { fits: true, text: `It fits. That leaves ${money(state, after)} until the month ends, about ${money(state, Math.floor(after / m.daysLeft))} a day instead of ${money(state, Math.floor(m.perDay))}.` };
}

/** Things written down the same way more than once lately, most often first, ready to add again. */
export function usual(state: State, kind: LifeRecord["kind"], today: Day) {
  const seen = new Map<string, { record: LifeRecord; times: number }>();
  for (const record of state.records) {
    if (record.kind !== kind || !record.label || record.group === "Bills" || record.date < addDays(today, -60)) continue;
    const key = `${record.label.toLowerCase()}|${record.amount}`;
    seen.set(key, { record, times: (seen.get(key)?.times ?? 0) + 1 });
  }
  return [...seen.values()].filter((x) => x.times > 1).sort((a, b) => b.times - a.times).slice(0, 3).map((x) => x.record);
}
