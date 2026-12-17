// Packs the imported VIYAR catalogue (data/viyar/products.jsonl, not in git) into
// catalog/products.jsonl.gz, which is committed so hosted builds (Vercel) have the catalogue.
// Run after an import:  node scripts/pack-catalog.mjs   then commit catalog/products.jsonl.gz
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const SRC = "data/viyar/products.jsonl";
const OUT = "catalog/products.jsonl.gz";
const KEEP = ["url", "sku", "name", "brand", "priceUAH", "unit", "availability", "images", "categories", "specs"];

const seen = new Set();
const out = [];
let bad = 0;
for (const line of readFileSync(SRC, "utf8").split("\n")) {
  if (!line.trim()) continue;
  let r;
  try {
    r = JSON.parse(line);
  } catch {
    bad++;
    continue;
  }
  if (!r.sku || seen.has(r.sku)) continue;
  seen.add(r.sku);
  out.push(JSON.stringify(Object.fromEntries(KEEP.map((k) => [k, r[k] ?? null]))));
}
const gz = gzipSync(out.join("\n") + "\n", { level: 9 });
writeFileSync(OUT, gz);
console.log(`${out.length} products → ${OUT} (${(gz.length / 1024 / 1024).toFixed(2)} MB)${bad ? `, ${bad} bad lines skipped` : ""}`);
