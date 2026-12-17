// Fast VIYAR catalogue import from category listing pages (permission from VIYAR's director).
//
// scripts/import-viyar.mjs reads one ~1 MB product page per product (50 000 requests). Each public
// category page (/ua/catalog/<slug>/page-N/) already carries 20 products with code, title, price,
// brand, unit, stock, a photo and characteristics in its embedded Nuxt data, so this needs about
// 20 times fewer requests. Same polite pace: one request at a time, a pause between them, and a
// long back-off on HTTP 429 / 5xx.
//
//   node scripts/import-viyar-listings.mjs            # resume-safe; appends to data/viyar/products.jsonl
//   node scripts/import-viyar-listings.mjs --limit 30 # only the first 30 categories (a test run)
//
// Products already in products.jsonl (with a full photo gallery from import-viyar.mjs) are kept;
// listing products get one photo. Progress of pages is kept in data/viyar/listing-progress.json.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";

const UA = "Strojmebelboed-catalog-import/1.1";
const BASE = "https://viyar.ua";
const SITEMAP = `${BASE}/site_maps/kiyv/sitemap-pages-ua.xml`;
const OUT = "data/viyar/products.jsonl";
const PROGRESS = "data/viyar/listing-progress.json";
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const LIMIT = Number(arg("limit", Infinity));
const DELAY = Number(arg("delay", 1500));

mkdirSync("data/viyar", { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- polite fetching with adaptive back-off
let factor = 1;
async function get(url, tries = 4) {
  for (let a = 1; a <= tries; a++) {
    const t0 = Date.now();
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "uk", "accept-encoding": "br, gzip" }, signal: AbortSignal.timeout(30000) });
      const ms = Date.now() - t0;
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        factor = Math.min(8, factor * 2);
        console.log(`~ HTTP ${res.status}: slowing down x${factor}, pausing 60 s`);
        await sleep(60_000);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (ms < 2500) factor = Math.max(1, factor * 0.95);
      await sleep(DELAY * factor);
      return text;
    } catch (e) {
      console.log(`! ${url}: ${e.message} (try ${a}/${tries})`);
      await sleep(10_000 * a);
    }
  }
  return null;
}

// ---- Nuxt payload (devalue format: a flat array where objects point at other entries by index)
const WRAPPERS = new Set(["Reactive", "ShallowReactive", "Ref", "ShallowRef", "EmptyRef", "EmptyShallowRef", "NuxtError", "Set", "Map"]);
function payload(html) {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  const a = JSON.parse(m[1]);
  const memo = new Map();
  const res = (i, depth = 0) => {
    if (typeof i !== "number" || i < 0) return null;
    if (memo.has(i)) return memo.get(i);
    if (depth > 40) return null;
    const v = a[i];
    let out = v;
    if (Array.isArray(v)) {
      if (typeof v[0] === "string" && WRAPPERS.has(v[0])) out = v.length > 1 ? res(v[1], depth + 1) : null;
      else out = v.map((x) => res(x, depth + 1));
    } else if (v && typeof v === "object") {
      out = {};
      for (const [k, x] of Object.entries(v)) out[k] = res(x, depth + 1);
    }
    memo.set(i, out);
    return out;
  };
  const idx = a.findIndex((v) => v && typeof v === "object" && !Array.isArray(v) && "pagination" in v && "products" in v && "category_link" in v);
  return idx < 0 ? null : res(idx);
}

// ---- state
const have = new Set();
if (existsSync(OUT))
  for (const line of readFileSync(OUT, "utf8").split("\n")) {
    if (!line) continue;
    try {
      have.add(JSON.parse(line).sku);
    } catch {
      // half-written line
    }
  }
const progress = existsSync(PROGRESS) ? JSON.parse(readFileSync(PROGRESS, "utf8")) : { cats: {}, done: {} };
const saveProgress = () => writeFileSync(PROGRESS, JSON.stringify(progress));

const catUrl = (slug) => `${BASE}/ua/catalog/${slug}/`;
let added = 0;
let pages = 0;
const started = Date.now();

// A product is filed under its own category only (never under a promo list it was found in).
// If that category's page hasn't been read, the product waits in `pending` until the end.
const pending = new Map();
function record(p) {
  if (!p?.product_code || have.has(p.product_code) || p.price == null) return;
  const meta = progress.cats[p.site_category_slug];
  if (!meta?.link) {
    pending.set(String(p.product_code), p);
    return;
  }
  const chain = meta.link.split("/").filter((x) => x && x !== "catalog");
  const categories = chain.map((slug) => ({ name: progress.cats[slug]?.name ?? slug, url: catUrl(slug) }));
  const specs = {};
  for (const at of p.attributes ?? []) {
    const v = at?.characteristic_value;
    if (at?.characteristic_name && v != null && v !== "" && v !== "False" && v !== "True") specs[at.characteristic_name] = String(v);
  }
  const image = p.preview_path_old || p.preview_path;
  const r = {
    url: catUrl(p.slug),
    sku: String(p.product_code),
    name: p.product_title,
    brand: p.brand || null,
    priceUAH: Number(p.price),
    unit: p.base_measure?.name ?? null,
    availability: p.availability_status_type === "in_stock" ? "InStock" : "OutOfStock",
    images: image ? [image] : [],
    categories,
    specs,
    source: "listing",
  };
  appendFileSync(OUT, JSON.stringify(r) + "\n");
  have.add(r.sku);
  pending.delete(r.sku);
  added++;
}

function status(label) {
  const min = (Date.now() - started) / 60000;
  console.log(`${label}  pages ${pages}  +${added} products (${have.size} total)  ${(added / Math.max(min, 0.1)).toFixed(0)}/min  x${factor.toFixed(2)}`);
}

// ---- 1. every category's first page: names, tree, page counts (and its first 20 products)
const xml = await get(SITEMAP);
if (!xml) throw new Error("sitemap unavailable");
const slugs = [...new Set([...xml.matchAll(/<loc>https:\/\/viyar\.ua\/ua\/catalog\/([^/<]+)\/<\/loc>/g)].map((m) => m[1]))].slice(0, LIMIT);
console.log(`${slugs.length} categories; ${have.size} products already imported; ${DELAY} ms pause`);

const firstPages = new Map();
for (const slug of slugs) {
  if (progress.cats[slug]?.seen) continue;
  const html = await get(catUrl(slug));
  pages++;
  const c = html && payload(html);
  if (!c) {
    progress.cats[slug] = { seen: true, name: slug, link: "", pages: 0, leaf: false };
    continue;
  }
  progress.cats[c.slug ?? slug] = progress.cats[slug] = {
    seen: true,
    name: c.name ?? c.breadcrumb_title ?? slug,
    link: c.category_link ?? "",
    pages: c.pagination?.pages ?? 0,
    total: c.pagination?.total ?? 0,
    leaf: !(c.children ?? []).length,
    // Promo lists (e.g. "Black Weeks") sit in the tree but hold products of other categories.
    promo: (c.products ?? []).length > 0 && (c.products ?? []).filter((p) => p?.site_category_slug === (c.slug ?? slug)).length < (c.products ?? []).length / 2,
    type: c.catalog_type ?? null,
  };
  firstPages.set(slug, c.products ?? []);
  if (pages % 20 === 0) {
    saveProgress();
    status(`categories ${Object.keys(progress.cats).length}/${slugs.length}`);
  }
}
saveProgress();

// ---- 1b. names of parent categories missing from the sitemap (e.g. "modulnaya_mebel"):
// their page is read once for the name only.
// First from products imported page by page (their breadcrumbs carry names), then from the page's <h1>.
const namesFromRecords = new Map();
for (const line of readFileSync(OUT, "utf8").split("\n")) {
  if (!line || line.includes('"source":"listing"')) continue;
  try {
    for (const c of JSON.parse(line).categories ?? []) namesFromRecords.set(c.url.replace(/\/+$/, "").split("/").pop(), c.name);
  } catch {
    // half-written line
  }
}
const chainSlugs = new Set(Object.values(progress.cats).flatMap((c) => (c.link ?? "").split("/").filter((x) => x && x !== "catalog")));
for (const slug of chainSlugs) {
  const known = progress.cats[slug];
  if (known?.name && known.name !== slug) continue;
  let name = namesFromRecords.get(slug);
  if (!name) {
    const html = await get(catUrl(slug));
    pages++;
    const c = html && payload(html);
    const h1 = html?.match(/<h1[^>]*>\s*([^<]+?)\s*<\/h1>/)?.[1];
    name = c?.name ?? h1 ?? slug;
  }
  progress.cats[slug] = { ...(known ?? {}), seen: true, name, link: known?.link ?? "", pages: known?.pages ?? 0, leaf: known?.leaf ?? false, extra: true };
  console.log(`name: ${slug} → ${name}`);
}
saveProgress();

// Products written before a name was known carry the slug: rewrite their category names.
{
  const lines = readFileSync(OUT, "utf8").split("\n");
  let fixed = 0;
  const outLines = lines.map((line) => {
    if (!line.includes('"source":"listing"')) return line;
    try {
      const r = JSON.parse(line);
      let changed = false;
      for (const c of r.categories ?? []) {
        const slug = c.url.replace(/\/+$/, "").split("/").pop();
        const name = progress.cats[slug]?.name;
        if (name && name !== c.name) {
          c.name = name;
          changed = true;
        }
      }
      if (!changed) return line;
      fixed++;
      return JSON.stringify(r);
    } catch {
      return line;
    }
  });
  if (fixed) {
    writeFileSync(OUT + ".tmp", outLines.join("\n"));
    renameSync(OUT + ".tmp", OUT);
    console.log(`category names fixed in ${fixed} products`);
  }
}

// Category names are all known now: store the first-page products.
for (const prods of firstPages.values()) for (const p of prods ?? []) record(p);
status("categories done");

// ---- 2. the remaining pages of leaf categories (parents repeat their children's products)
const todo = slugs.filter((s) => progress.cats[s]?.leaf && !progress.cats[s].promo && progress.cats[s].pages > 1);
console.log(`${todo.length} leaf categories, ${todo.reduce((n, s) => n + progress.cats[s].pages - 1, 0)} more pages`);
for (const slug of todo) {
  const total = progress.cats[slug].pages;
  for (let n = (progress.done[slug] ?? 1) + 1; n <= total; n++) {
    const html = await get(`${BASE}/ua/catalog/${slug}/page-${n}/`);
    pages++;
    const c = html && payload(html);
    for (const p of c?.products ?? []) record(p);
    progress.done[slug] = n;
    if (pages % 25 === 0) {
      saveProgress();
      status(`${slug} ${n}/${total}`);
    }
  }
  saveProgress();
}
// Products whose category page was never read stay out rather than be filed in the wrong place.
for (const p of pending.values()) record(p);
status(`done (${pending.size} products skipped: category unknown)`);
