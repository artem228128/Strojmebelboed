import assert from "node:assert/strict";
import { test } from "node:test";
import { kitState, partsText, readParts, type KitLine } from "@/lib/kits/model";
import { compareList, parseCsv, readList } from "@/lib/pricing/list";

const part = (p: Partial<KitLine>): KitLine => ({ sku: "1", qty: 2, required: true, name: "x", price: 10, unit: "pc", inStock: true, found: true, ...p });
const kit = [part({}), part({ sku: "2", qty: 1, price: 5, required: false })];
test("two kits need twice the parts", () => {
  const s = kitState(kit, new Set(), 2);
  assert.deepEqual(s.lines.map((l) => l.qty), [4, 2]);
  assert.equal(s.total, 50);
});
test("without a required part there is no kit price; without an optional one there is", () => {
  assert.equal(kitState(kit, new Set(["1"]), 1).total, null);
  assert.deepEqual(kitState(kit, new Set(["1"]), 1).removed, ["1"]);
  assert.equal(kitState(kit, new Set(["2"]), 1).total, 20);
  assert.equal(kitState([part({ found: false }), kit[1]], new Set(), 1).total, null);
});
test("parts text", () => {
  const known = new Set(["007", "8"]);
  const r = readParts("007; 2; +; a; b\n8; 1; -", known);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(readParts(partsText(r.parts), known).parts, r.parts);
  assert.deepEqual(readParts("9; 1; +\n8; x; +\n8; 1; ?\n8; 1; +\n8; 1; +", known).errors.map((e) => e.code), ["unknown", "qty", "format", "duplicate"]);
});

const known = [{ sku: "0012", name: "A", cost: 10, stock: true }, { sku: "13", name: "B", cost: 20, stock: true }, { sku: "14", name: "C", cost: 30, stock: true }];
const csv = 'код;цена;наличие\n0012;"1 200,00";да\n13;abc;да\n14;960;\n14;970;\n99;5;\n;7;\n0012;1200;так\n';
test("quotes, separators and a byte order mark", () => assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""",2'), [["a", "b"], ['x, "y"', "2"]]));
test("unclear rows are set aside and the rest is compared", () => {
  const r = readList(csv, 20, "UAH")!;
  assert.deepEqual(Object.keys(r.prices).sort(), ["0012", "99"]);
  assert.deepEqual(r.rejected.map((x) => x.why).sort(), ["badPrice", "conflict", "conflict", "noSku"]);
  assert.equal(r.duplicates, 1);
  const { merged, report } = compareList(r, { "13": [500, "UAH", null] }, known, 50);
  assert.deepEqual(merged["13"], [500, "UAH", null]); // not in the file as a good row: stays
  assert.deepEqual([report.accepted, report.unknown, report.absent, report.changed, report.bigCount], [1, 1, 2, 1, 1]);
  assert.deepEqual(report.big[0], { sku: "0012", name: "A", before: 10, after: 20 });
});
test("the same file again changes nothing", () => {
  const r = readList("code;price;currency\n0012;10;EUR", 0, "UAH")!;
  assert.deepEqual([compareList(r, {}, known, 50).report.changed, compareList(r, {}, known, 50).report.unchanged], [0, 1]);
});
test("number formats", () => {
  const p = (v: string) => readList(`sku;price\n1;${v}`, 0, "EUR")!.prices["1"]?.[0];
  assert.deepEqual([p("1.234,56"), p("1,234.56"), p("1 234,5"), p("0"), p("-4")], [1234.56, 1234.56, 1234.5, undefined, undefined]);
});
test("a file without a price column is refused", () => assert.equal(readList("a;b\n1;2", 0, "UAH"), null));
