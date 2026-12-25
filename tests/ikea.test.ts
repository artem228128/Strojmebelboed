import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_SET } from "@/lib/configurator/materials";
import { DEFAULT_RULES } from "@/lib/configurator/pricing.server";
import { matchRow, type Reference, type Row } from "@/lib/ikea/model";
import { priceIkea } from "@/lib/ikea/price.server";

const row = (p: Partial<Row> = {}): Row => ({ id: Math.random().toString(36), series: "metod", part: "door", w: 600, h: 800, side: "left", opening: "handle", module: "", qty: 1, ...p });
// Test data, not real drilling schemes.
const ref = (p: Partial<Reference> = {}): Reference => ({ id: "t1", series: "metod", part: "door", nominal_w: 600, nominal_h: 800, opening: "handle", width: 597, height: 797, module: null, template: "TEST", source: "test", ...p });
const sheet = { L: 2800, W: 2070, grain: true };
const v = { rev: 1, rules: DEFAULT_RULES };
const price = (rows: Row[], refs: Reference[] = [], assembly = true) => priceIkea({ decor: "white-w980", rows, assembly }, DEMO_SET, refs, v, {});

test("13-15 one reference: finished size and scheme", () => {
  assert.deepEqual(matchRow(row({ id: "a" }), [ref()], sheet), { id: "a", status: "ready", why: "reference", width: 597, height: 797, reference: "t1" });
});
test("PAX and BESTÅ match only their own references", () => {
  const pax = row({ series: "pax", w: 500, h: 2290 });
  assert.equal(matchRow(pax, [ref({ series: "pax", nominal_w: 500, nominal_h: 2290, width: 497, height: 2287 })], sheet).status, "ready");
  assert.equal(matchRow(pax, [ref({ nominal_w: 500, nominal_h: 2290 })], sheet).why, "noReference");
  assert.equal(matchRow(row({ series: "besta", h: 640 }), [ref({ nominal_h: 640 })], sheet).status, "check");
});
test("16 an extended door goes to a person, without a price", () => {
  const long = row({ series: "pax", w: 500, h: 2500 });
  assert.equal(matchRow(long, [], sheet).status, "manual");
  assert.equal(price([long]).quote, null);
  const both = price([row(), long]);
  assert.equal(both.quote!.status, "incomplete");
  assert.deepEqual(both.quote!.missing, ["rows"]);
});
test("two references for one front: not guessed; a cabinet's own reference wins", () => {
  assert.equal(matchRow(row(), [ref(), ref({ id: "t2" })], sheet).why, "ambiguous");
  assert.equal(matchRow(row({ module: "m1" }), [ref(), ref({ id: "t2", module: "M1" })], sheet).reference, "t2");
  assert.equal(matchRow(row(), [ref({ opening: "push" })], sheet).status, "check");
});
test("repeats are counted together, left and right stay apart", () => {
  const rows = [row({ id: "1", module: "A" }), row({ id: "2", module: "B", qty: 2 }), row({ id: "3", side: "right" })];
  const { groups } = price(rows, [ref()]);
  assert.deepEqual(groups.map((g) => [g.side, g.qty, g.rows]), [["left", 3, ["1", "2"]], ["right", 1, ["3"]]]);
});
test("a front without a reference is priced and marked for a check", () => assert.deepEqual(price([row()]).quote!.exclusions, ["check"]));
test("a front larger than the board has no price", () => assert.equal(price([row({ part: "panel", w: 2500, h: 2500 })]).quote, null));
test("twice the fronts cost twice the fronts", () => {
  const f = (q: number) => price([row({ qty: q })]).quote!.lines[0].amount;
  // The line is rounded once, at the end: up to one cent of difference.
  assert.ok(Math.abs(Math.round(f(2) * 100) - 2 * Math.round(f(1) * 100)) <= 1);
});
