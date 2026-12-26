import assert from "node:assert/strict";
import { test } from "node:test";
import { needs } from "../components/landing/example.ts";

// The landing page shows what the real rules say, so a change to them can empty or reorder its demo.
test("the landing page's demo still has something worth showing", () => {
  const items = needs();
  assert.deepEqual(items.slice(0, 3).map((x) => [x.title, x.label]), [["Today is too full", "Move 2 tasks"], ["Rent", "Paid"], ["Catch up with Kabir", "Talked"]]);
  assert(items.length >= 5);
  assert(!items.some((x) => /undefined|NaN/.test(JSON.stringify(x))));
});
