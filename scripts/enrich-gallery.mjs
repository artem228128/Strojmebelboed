// Fills in photo galleries. Products imported from category listings carry one photo; the
// product page lists them all (its ld+json Product.image). This reads the page of every
// product that has at most one photo and appends { url, images } to data/viyar/gallery.jsonl.
// products.jsonl is left alone; pack-catalog.mjs merges the galleries in.
// Resumable: products already in gallery.jsonl are skipped.
//
//   node scripts/enrich-gallery.mjs                 all products with <= 1 photo
//   node scripts/enrich-gallery.mjs --limit 50      a test run
//   options: --workers 2 (parallel requests), --delay 1500 (ms pause per worker)
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]?.startsWith("--") ? true : (all[i + 1] ?? true)]] : acc), []),
);
const SRC = "data/viyar/products.jsonl";
const OUT = "data/viyar/gallery.jsonl";
const LIMIT = Number(args.limit ?? Infinity);
const WORKERS = Number(args.workers ?? 2);
const DELAY = Number(args.delay ?? 1500);
const UA = "Strojmebelboed-catalog-import/1.2";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Shared pacing, as in the other importers: slow down on 429/5xx or slow answers.
let factor = 1;
let pauseUntil = 0;
function slowDown(why) {
  factor = Math.min(8, factor * 2);
  pauseUntil = Date.now() + 60000;
  console.warn(`~ slowing down (${why}): x${factor.toFixed(2)}, pausing 60 s`);
}
async function pace(ms) {
  const wait = pauseUntil - Date.now();
  if (wait > 0) await sleep(wait);
  await sleep(DELAY * factor);
  if (ms < 2500) factor = Math.max(1, factor * 0.97);
  else if (ms > 6000) slowDown(`response ${Math.round(ms / 1000)} s`);
}

async function get(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "uk" }, signal: AbortSignal.timeout(30000) });
      if (res.status === 404 || res.status === 410) return null;
      if (res.status === 429 || res.status >= 500) {
        slowDown(`HTTP ${res.status}`);
        throw new Error(`HTTP ${res.status}`);
      }
      if (!res.ok) return null;
      return await res.text();
    } catch (e) {
      if (i === tries) throw e;
      await sleep(DELAY * 4 * i);
    }
  }
}

function galleryOf(html) {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const b = JSON.parse(m[1]);
      if (b?.["@type"] === "Product") return [].concat(b.image ?? []).filter((x) => typeof x === "string" && x.startsWith("http"));
    } catch {
      // not JSON
    }
  }
  return null;
}

const done = new Set();
if (existsSync(OUT)) for (const l of readFileSync(OUT, "utf8").split("\n")) if (l) try { done.add(JSON.parse(l).url); } catch { /* half-written line */ }

const todo = [];
const queued = new Set();
for (const l of readFileSync(SRC, "utf8").split("\n")) {
  if (!l) continue;
  let r;
  try {
    r = JSON.parse(l);
  } catch {
    continue;
  }
  if ((r.images?.length ?? 0) > 1 || done.has(r.url) || queued.has(r.url)) continue;
  queued.add(r.url);
  todo.push({ url: r.url, first: r.images?.[0] ?? null });
}
const run = todo.slice(0, LIMIT);
console.log(`${todo.length} products need a gallery (${done.size} done before); this run ${run.length}; ${WORKERS} workers, ${DELAY} ms pause`);

const t0 = Date.now();
let n = 0, added = 0, failed = 0, next = 0;
async function worker() {
  while (next < run.length) {
    const item = run[next++];
    const start = Date.now();
    let images = null;
    try {
      const html = await get(item.url);
      images = html ? galleryOf(html) : [];
    } catch (e) {
      failed++;
      console.warn(`! ${item.url}: ${e.message}`);
    }
    if (images) {
      // Keep the listing photo first if the page does not list it; drop repeats.
      const all = [...new Set([...(item.first && !images.includes(item.first) ? [item.first] : []), ...images])];
      appendFileSync(OUT, JSON.stringify({ url: item.url, images: all }) + "\n");
      if (all.length > 1) added++;
    }
    n++;
    if (n % 100 === 0) {
      const perMin = n / ((Date.now() - t0) / 60000);
      console.log(`${n}/${run.length}  +${added} galleries  ${failed} failed  ${perMin.toFixed(0)}/min  x${factor.toFixed(2)}  ~${((run.length - n) / perMin / 60).toFixed(1)} h left`);
    }
    await pace(Date.now() - start);
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));
console.log(`done: ${n} pages read, ${added} products got a gallery, ${failed} failed`);
