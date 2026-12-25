import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, today } from "@/lib/dates";
import { LIMITS, PRESETS, layout, normalizeConfig, validate } from "@/lib/configurator/engine";
import { DEMO_SET, type MaterialSet } from "@/lib/configurator/materials";
import { DEFAULT_RULES, priceDesign, publicMaterials, quote } from "@/lib/configurator/pricing.server";
import { contribution, priceForMargin, priceWithMarkup } from "@/lib/pricing/money";
import { formulaOk, postcodeDigits, rulesErrors, type Rules, type Zone } from "@/lib/pricing/rules";
import type { Config } from "@/lib/configurator/types";

const rules = (p: Partial<Rules> = {}) => ({ rev: 7, rules: { ...DEFAULT_RULES, ...p } });
const wardrobe = (p: Partial<Config> = {}) => normalizeConfig({ ...PRESETS.wardrobe, ...p });
const zone = (p: Partial<Zone> = {}): Zone => ({ name: "A", from: 1000, to: 1999, delivery: 10, assembly: 20, ...p });

test("section 17: margin, commission, discount and VAT", () => {
  assert.equal(priceForMargin(2140, 0.2, 0.02), 2743.59);
  const a = contribution(2743.59, 2140, 0.02);
  assert.deepEqual([a.commission, a.left], [54.87, 548.72]);
  const b = contribution(2643.59, 2140, 0.02);
  assert.equal(b.left, 450.72);
  assert.ok(b.share < 0.2);
  assert.ok(formulaOk());
});
test("a margin and commission of 100 % or more have no price", () => assert.equal(priceForMargin(100, 0.9, 0.1), null));
test("half a cent rounds up", () => assert.equal(priceWithMarkup(1.005, 0), 1.01));

test("01-02 smallest and largest sizes are kept", () => {
  for (const i of [0, 1] as const) {
    const c = wardrobe({ width: LIMITS.width[i], height: LIMITS.height[i], depth: LIMITS.depth[i] });
    assert.deepEqual([c.width, c.height, c.depth], [LIMITS.width[i], LIMITS.height[i], LIMITS.depth[i]]);
  }
});
test("03-04 one step outside the limits never gets a price for that size", () => {
  assert.equal(wardrobe({ width: LIMITS.width[0] - 10 }).width, LIMITS.width[0]);
  assert.equal(wardrobe({ width: LIMITS.width[1] + 10 }).width, LIMITS.width[1]);
});
test("05-06 clear widths: one section, and 1800 mm in three", () => {
  const one = wardrobe({ width: 900, sections: [{ fill: "shelves", shelves: 2, drawers: 0 }] });
  assert.equal(Math.round(layout(one).sections[0].width), 864);
  const three = wardrobe({ width: 1800, sections: Array.from({ length: 3 }, () => ({ fill: "shelves" as const, shelves: 2, drawers: 0 })) });
  assert.deepEqual(layout(three).sections.map((s) => Math.round(s.width)), [576, 576, 576]);
});
test("09-11 too wide a shelf, too shallow for a rail, drawers that don't fit are reported", () => {
  const codes = (c: Partial<Config>) => validate(wardrobe(c)).map((i) => i.code);
  assert.ok(codes({ width: 1200, sections: [{ fill: "shelves", shelves: 3, drawers: 0 }] }).includes("sectionTooWide"));
  assert.ok(codes({ depth: 400, sections: [{ fill: "rod", shelves: 0, drawers: 0 }] }).includes("rodDepth"));
  assert.ok(codes({ height: 600, sections: [{ fill: "drawers", shelves: 0, drawers: 8 }] }).some((c) => c === "drawersDontFit" || c === "drawerTooLow"));
});

test("17-18 delivery only, and delivery with installation", () => {
  const c = wardrobe();
  const full = quote(c, DEMO_SET, rules());
  const diy = quote(c, DEMO_SET, rules(), { assembly: false });
  assert.equal(full.status, "estimate");
  assert.equal(diy.status, "estimate");
  assert.deepEqual(diy.exclusions, ["assembly"]);
  const assembly = full.lines.find((l) => l.key === "assembly")!.amount;
  assert.equal(Math.round((full.net - diy.net) * 100), Math.round(assembly * 100));
  for (const q of [full, diy]) {
    assert.equal(Math.round(q.lines.reduce((a, l) => a + l.amount, 0) * 100), Math.round(q.net * 100));
    assert.equal(Math.round((q.net + q.vat) * 100), Math.round(q.total * 100));
  }
});
test("19 out-of-date rules give no full price", () => {
  const q = quote(wardrobe(), DEMO_SET, rules({ checkedUntil: addDays(today(), -1) }));
  assert.equal(q.status, "incomplete");
  assert.deepEqual(q.missing, ["prices"]);
  assert.equal(quote(wardrobe(), DEMO_SET, rules({ checkedUntil: today() })).status, "estimate");
});
test("20 a price below the smallest contribution can be seen by the owner", () => {
  const o = priceDesign(wardrobe(), DEMO_SET, rules({ markup: 1 })).owner;
  assert.ok(o.share < 0.05);
});
test("zones: tariff, on request, outside, unreadable postcode", () => {
  const v = rules({ zones: [zone(), zone({ name: "B", from: 2000, to: 2999, delivery: null })] });
  const base = quote(wardrobe(), DEMO_SET, rules());
  const a = quote(wardrobe(), DEMO_SET, v, { postcode: "1012 AB" });
  assert.equal(Math.round((a.net - base.net) * 100), 3000);
  assert.deepEqual(quote(wardrobe(), DEMO_SET, v, { postcode: "2000" }).missing, ["delivery"]);
  assert.deepEqual(quote(wardrobe(), DEMO_SET, v, { postcode: "9999" }).missing, ["delivery", "assembly"]);
  assert.equal(quote(wardrobe(), DEMO_SET, v, { postcode: "abc" }).status, "incomplete");
  assert.deepEqual(quote(wardrobe(), DEMO_SET, v).exclusions, ["zone"]);
  assert.equal(postcodeDigits("0123"), null);
});
test("a material without a price makes the total incomplete, not free", () => {
  const m: MaterialSet = { ...DEMO_SET, boards: DEMO_SET.boards.map((b) => ({ ...b, cost: 0 })) };
  const q = quote(wardrobe(), m, rules());
  assert.equal(q.status, "incomplete");
  assert.deepEqual(q.missing, ["material"]);
});
test("a set sent to a browser has no costs, and pricing refuses it", () => {
  const m: MaterialSet = { ...DEMO_SET, real: true, boards: DEMO_SET.boards.map((b) => ({ ...b, cost: 10 })) };
  const pub = publicMaterials(m);
  assert.ok(!JSON.stringify(pub).includes('"cost"'));
  assert.throws(() => quote(wardrobe(), pub, rules()));
});
test("the public quote says nothing about cost or margin", () => {
  assert.deepEqual(Object.keys(quote(wardrobe(), DEMO_SET, rules())).sort(), ["exclusions", "lines", "missing", "net", "rules", "status", "total", "validUntil", "vat"]);
});
test("smallest order", () => assert.equal(quote(wardrobe(), DEMO_SET, rules({ minOrder: 50_000 })).net, 50_000));
test("broken rules are refused", () => {
  assert.deepEqual(rulesErrors(DEFAULT_RULES), []);
  assert.equal(rulesErrors({ ...DEFAULT_RULES, markup: NaN })[0].field, "markup");
  assert.equal(rulesErrors({ ...DEFAULT_RULES, method: "margin", margin: 90, fee: 10 })[0].code, "margin");
  assert.equal(rulesErrors({ ...DEFAULT_RULES, zones: [zone(), zone({ from: 1500, to: 2500 })] })[0].code, "zoneOverlap");
});
