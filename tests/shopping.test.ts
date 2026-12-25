import assert from "node:assert/strict";
import { test } from "node:test";
import { advise } from "../lib/advisor.ts";
import { activity, areaStatus } from "../lib/areas.ts";
import { addDays } from "../lib/dates.ts";
import { newRecord, starterState } from "../lib/defaults.ts";
import { reduce } from "../lib/engine.ts";
import { boughtOn, buyAgain, itemKey, KEEP, newItems, toBuy } from "../lib/shopping.ts";
import type { State } from "../lib/types.ts";
import { parseState } from "../lib/validate.ts";

const now = new Date("2026-03-11T12:00:00Z"), today = "2026-03-11";
const start = () => starterState(now, { timeZone: "UTC" });
const add = (s: State, text: string) => reduce(s, { type: "shop/add", items: newItems(s, text, today) }, now);
const labels = (s: State) => toBuy(s).map((r) => r.label);
const bought = (label: string, ...ago: number[]) => ago.map((n) => newRecord(addDays(today, -n), { area: "home", kind: "bought", label }));

test("a line of text becomes separate things, without doubles", () => {
  let s = add(start(), " milk, Eggs ,, 1,5 l juice\nbread, EGGS");
  assert.deepEqual(labels(s), ["milk", "Eggs", "1,5 l juice", "bread"]);
  assert.equal(newItems(s, "Milk", today).length, 0);
  s = add(s, "2 milk");
  assert.deepEqual(labels(s), ["2 milk", "Eggs", "1,5 l juice", "bread"]);
});

test("amounts don't make it a different thing, but names stay whole", () => {
  assert.deepEqual(["2 kg Rice", "500g rice", "2 packs of rice", "3 rice", "rice"].map(itemKey), Array(5).fill("rice"));
  assert.deepEqual(["7up", "2 garlic", "3 limes", "12"].map(itemKey), ["7up", "garlic", "limes", "12"]);
});

test("ticking moves it off the list, unticking puts it back, and old purchases are dropped", () => {
  const s = add({ ...start(), records: bought("Milk", 60, 50, 40, 30, 20, 10) }, "milk"), id = toBuy(s)[0].id;
  const done = reduce(s, { type: "shop/tick", id }, now);
  assert.deepEqual([labels(done), boughtOn(done, today).length, done.records.length], [[], 1, KEEP]);
  assert(!done.records.some((r) => r.date === addDays(today, -60)));
  assert.deepEqual(labels(reduce(done, { type: "shop/tick", id }, now)), ["milk"]);
  assert(parseState(JSON.parse(JSON.stringify(done))));
});

test("running low needs a rhythm, and stops when the thing was given up", () => {
  const again = (...records: ReturnType<typeof bought>) => buyAgain({ ...start(), records }, today).map((x) => [x.label, x.low]);
  assert.deepEqual(again(...bought("Milk", 15, 10, 5)), [["Milk", true]]);
  assert.deepEqual(again(...bought("Milk", 14, 9, 4)), [["Milk", false]]);
  assert.deepEqual(again(...bought("Milk", 10, 5)), [["Milk", false]]); // Two purchases aren't a rhythm.
  assert.deepEqual(again(...bought("Milk", 5, 5, 5)), [["Milk", false]]);
  assert.deepEqual(again(...bought("Milk", 50, 45, 40)), [["Milk", false]]);
  assert.deepEqual(again(...bought("Milk", 10, 5, 0)), []);
  assert.deepEqual(buyAgain(add({ ...start(), records: bought("Milk", 15, 10, 5) }, "2 milk"), today), []);
});

test("the list is only mentioned after waiting, and one trip counts once", () => {
  const list = (createdAt: string) => ({ ...start(), records: [newRecord(today, { area: "home", kind: "buy", label: "Soap", createdAt })] });
  const said = (s: State) => advise(s, today).find((a) => a.id === "shopping")?.title;
  assert.equal(said(list("2026-03-10T09:00:00Z")), undefined);
  assert.equal(said(list("2026-03-09T09:00:00Z")), "1 thing to buy");
  assert.equal(said({ ...start(), records: [...bought("Milk", 15, 10, 5), ...bought("Eggs", 21, 14, 7)] }), "Time for a shop?");
  assert.equal(areaStatus(list(now.toISOString()), "home", today).text, "Nothing due");
  assert.deepEqual(activity({ ...start(), records: [...bought("Milk", 1), ...bought("Eggs", 1)] }, "home"), [addDays(today, -1)]);
});
