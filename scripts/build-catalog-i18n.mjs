// Compiles the catalogue's translation tables (catalog/i18n-src/*.tsv, columns uk ru en nl es) into
// catalog/i18n.json, which the site reads.
//
//   node scripts/build-catalog-i18n.mjs            build
//   node scripts/build-catalog-i18n.mjs --report   also list the commonest words still unknown
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const SRC = "catalog/i18n-src";
const LANGS = ["ru", "en", "nl", "es"];

function table(file) {
  const rows = readFileSync(`${SRC}/${file}`, "utf8").split("\n").slice(1).filter((l) => l.trim());
  const out = {};
  for (const [i, line] of rows.entries()) {
    const cols = line.split("\t");
    if (cols.length !== 5) throw new Error(`${file}:${i + 2}: ${cols.length} columns`);
    out[cols[0].trim()] = cols.slice(1).map((c) => c.trim());
  }
  return out;
}

const asObj = (t) =>
  Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Object.fromEntries(LANGS.map((l, i) => [l, v[i]]))]));
const words = Object.fromEntries(Object.entries(table("words.tsv")).map(([k, v]) => [k.toLowerCase(), v]));
// Whole phrases translated as phrases ("стіл обідній" → "dining table"), not word by word. Columns
// uk | en | nl | es; Russian keeps the word dictionary, whose word order already matches Ukrainian.
for (const line of readFileSync(`${SRC}/phrases.tsv`, "utf8").split("\n").slice(1)) {
  if (!line.trim()) continue;
  const c = line.split("|").map((x) => x.trim());
  if (c.length !== 4) throw new Error(`phrases.tsv: ${line}`);
  words[c[0].toLowerCase()] = ["", c[1], c[2], c[3]];
}
// Russian forms of phrases whose words do not agree when translated one by one ("холодне світло").
for (const line of readFileSync(`${SRC}/phrases-ru.tsv`, "utf8").split("\n").slice(1)) {
  if (!line.trim()) continue;
  const [uk, ru] = line.split("|").map((x) => x.trim());
  const k = uk.toLowerCase();
  words[k] = words[k] ? [ru, ...words[k].slice(1)] : [ru, "", "", ""];
}
const json = { cats: asObj(table("cats.tsv")), keys: asObj(table("keys.tsv")), words };
writeFileSync("catalog/i18n.json", JSON.stringify(json));
console.log(`catalog/i18n.json: ${Object.keys(json.cats).length} sections, ${Object.keys(json.keys).length} spec names, ${Object.keys(words).length} words`);

if (process.argv.includes("--report")) {
  // Runs the site's own translator (Node 24 strips the types) and counts what it had to transliterate.
  const { makeTranslator } = await import("../src/lib/catalog/translate.ts");
  const items = gunzipSync(readFileSync("catalog/products.jsonl.gz")).toString().trim().split("\n").map((l) => JSON.parse(l));
  const miss = new Map();
  let n = 0;
  const t = makeTranslator(words, "en", (w) => { n++; miss.set(w.toLowerCase(), (miss.get(w.toLowerCase()) ?? 0) + 1); });
  const all = new Set();
  for (const it of items) { all.add(it.name); for (const v of Object.values(it.specs ?? {})) all.add(String(v)); }
  let hit = 0;
  for (const s of all) { const before = n; t(s); if (n > before) hit++; }
  const top = [...miss.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`${all.size} distinct texts, ${hit} with a transliterated word (${((100 * hit) / all.size).toFixed(1)}%); ${top.length} distinct unknown words, ${n} uses`);
  writeFileSync("data/i18n/unknown.txt", top.map(([w, c]) => `${c}\t${w}`).join("\n"));
  console.log(top.slice(0, 50).map(([w, c]) => `${w}:${c}`).join("  "));
}
