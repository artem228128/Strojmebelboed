#!/usr/bin/env node
// Import the VIYAR product catalogue (names, codes, brands, prices, stock, photos, categories,
// characteristics) into data/viyar/products.jsonl, done with the supplier's permission.
//
// Source: the public product sitemap + each product page's schema.org JSON-LD and its
// characteristics table. Polite by design: a few parallel workers, each pausing between
// requests, an automatic slow-down when the site answers slower or returns 429/5xx,
// robots.txt rules respected, resumable (already imported URLs are skipped).
//
//   node scripts/import-viyar.mjs --limit 40 --every 1200        sample run
//   node scripts/import-viyar.mjs                                 full run (≈50 000 pages, many hours)
//   node scripts/import-viyar.mjs --images                        also download photos to public/viyar/
//
// Options: --workers <n> (default 1), --delay <ms> pause per worker (default 1500),
//          --limit <n>, --every <k> (take every k-th URL),
//          --out <file> (default data/viyar/products.jsonl), --images

import { appendFile, mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a, i, all) => (a.startsWith("--") ? [a.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true] : null)).filter(Boolean),
);
const DELAY = Number(args.delay ?? 1500);
// VIYAR answers 429 above ~1 page/s from one address, so one worker is the default.
const WORKERS = Math.max(1, Math.min(8, Number(args.workers ?? 1)));
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const EVERY = args.every ? Number(args.every) : 1;
const OUT = path.resolve(args.out ?? "data/viyar/products.jsonl");
const IMAGES = !!args.images;
const IMG_DIR = path.resolve("public/viyar");
const SITEMAP = "https://viyar.ua/site_maps/kiyv/sitemap-products-ua.xml";
const UA = "Strojmebelboed-catalog-import/1.1";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Shared pacing: every worker waits DELAY * factor between requests. The factor doubles
// (up to 8x) when the site struggles and creeps back to 1x while it answers quickly.
let factor = 1;
let pauseUntil = 0;
function slowDown(why) {
  factor = Math.min(8, factor * 2);
  pauseUntil = Date.now() + 30000;
  console.warn(`~ slowing down (${why}): x${factor}, pausing 30 s`);
}
async function pace(ms) {
  const wait = pauseUntil - Date.now();
  if (wait > 0) await sleep(wait);
  await sleep(DELAY * factor);
  if (ms < 2500) factor = Math.max(1, factor * 0.97);
  else if (ms > 6000) slowDown(`response ${Math.round(ms / 1000)} s`);
}

async function get(url, as = "text", tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "uk", "accept-encoding": "br, gzip" }, signal: AbortSignal.timeout(30000) });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        slowDown(`HTTP ${res.status}`);
        throw new Error(`HTTP ${res.status}`);
      }
      if (!res.ok) return null;
      return as === "buffer" ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (e) {
      if (i === tries) throw e;
      await sleep(DELAY * 4 * i); // back off
    }
  }
}

// robots.txt: only the Disallow rules for "*" that matter for product URLs
async function robotsAllows() {
  const txt = (await get("https://viyar.ua/robots.txt")) ?? "";
  const block = txt.split(/User-Agent:/i).find((b) => b.trim().startsWith("*")) ?? "";
  const rules = [...block.matchAll(/Disallow:\s*(\S+)/gi)].map((m) => m[1]);
  const toRe = (r) => new RegExp("^" + r.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, "\\?"));
  const res = rules.map(toRe);
  return (url) => {
    const u = new URL(url);
    const p = u.pathname + u.search;
    return !res.some((re) => re.test(p));
  };
}

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

function parseProduct(html, url) {
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1]);
    } catch {
      return null;
    }
  });
  const prod = blocks.find((b) => b?.["@type"] === "Product");
  if (!prod) return null;
  const crumbs = blocks.find((b) => b?.["@type"] === "BreadcrumbList")?.itemListElement ?? [];
  const specs = {};
  for (const row of html.matchAll(/<tr[^>]*>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/g)) {
    const k = decode(row[1]);
    const v = decode(row[2]);
    if (k && v && k.length < 80 && !(k in specs)) specs[k] = v;
  }
  const offer = Array.isArray(prod.offers) ? prod.offers[0] : prod.offers;
  const unit = html.match(/current-product-unit="([^"]{1,20})"/)?.[1] ?? null;
  return {
    url,
    sku: String(prod.sku ?? ""),
    name: prod.name,
    brand: prod.brand?.name ?? null,
    priceUAH: offer?.price ? Number(offer.price) : null,
    unit,
    availability: offer?.availability?.split("/").pop() ?? null,
    images: [].concat(prod.image ?? []),
    categories: crumbs.slice(2, -1).map((c) => ({ name: c.name, url: c.item })),
    specs,
    importedAt: new Date().toISOString(),
  };
}

async function main() {
  await mkdir(path.dirname(OUT), { recursive: true });
  const done = new Set();
  try {
    for (const line of (await readFile(OUT, "utf8")).split("\n")) {
      try {
        if (line) done.add(JSON.parse(line).url);
      } catch {} // a line cut off by an interrupted run is fetched again
    }
  } catch {}
  const allowed = await robotsAllows();
  const xml = await get(SITEMAP);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u, i) => i % EVERY === 0 && allowed(u) && !done.has(u));
  const total = Math.min(urls.length, LIMIT);
  console.log(`sitemap: ${urls.length} to fetch (${done.size} already imported); this run: ${total}; ${WORKERS} workers, ${DELAY} ms pause each`);
  if (IMAGES) await mkdir(IMG_DIR, { recursive: true });

  let ok = 0, miss = 0, next = 0;
  const queue = urls.slice(0, total);
  const t0 = Date.now();
  const worker = async () => {
    while (next < queue.length) {
    const url = queue[next++];
    const started = Date.now();
    try {
      const html = await get(url);
      const p = html && parseProduct(html, url);
      if (p) {
        if (IMAGES) {
          p.localImages = [];
          for (const src of p.images) {
            const file = path.join(IMG_DIR, path.basename(new URL(src).pathname));
            try {
              await access(file);
            } catch {
              const buf = await get(src, "buffer");
              if (buf) await writeFile(file, buf);
              await sleep(DELAY / 3);
            }
            p.localImages.push("/viyar/" + path.basename(file));
          }
        }
        await appendFile(OUT, JSON.stringify(p) + "\n");
        ok++;
      } else miss++;
    } catch (e) {
      miss++;
      console.warn(`! ${url}: ${e.message}`);
    }
    const n = ok + miss;
    if (n % (total < 300 ? 20 : 100) === 0) {
      const rate = n / ((Date.now() - t0) / 1000);
      const left = (total - n) / rate;
      console.log(`${n}/${total}  ok ${ok}  skipped ${miss}  ${rate.toFixed(2)}/s  x${factor.toFixed(2)}  ~${(left / 3600).toFixed(1)} h left`);
    }
    await pace(Date.now() - started);
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));
  console.log(`done: ${ok} imported, ${miss} skipped → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
