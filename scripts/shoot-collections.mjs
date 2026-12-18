// Renders each designer collection to public/collections/<id>.webp for the collection cards.
// Needs the dev server (npm run dev) on localhost:3000 and Google Chrome. Run: node scripts/shoot-collections.mjs [id…]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.BASE ?? "http://localhost:3000";
const src = readFileSync("src/lib/collections.ts", "utf8");
const all = [...src.matchAll(/id: "([a-z]+)", name: "[^"]+", room: "[a-z]+", type: "([a-z]+)",[^]*?doors: "([a-z]+)"/g)].map((m) => ({ id: m[1], type: m[2], doors: m[3] }));
const pick = process.argv.slice(2);
const list = pick.length ? all.filter((c) => pick.includes(c.id)) : all;
mkdirSync("public/collections", { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), "shoot-"));
for (const c of list) {
  const png = path.join(tmp, `${c.id}.png`);
  const q = c.type === "kitchen" ? "m=1.1" : c.doors === "hinged" && c.type === "wardrobe" ? "open=1&m=1.25" : c.type === "wardrobe" ? "m=1.2" : c.type === "sideboard" ? "m=1.0" : "m=1.2";
  // The model appears once its decor photos load; on a slow supplier CDN the first shot can be empty (one flat
  // colour). Retries share one browser profile, so the photos come from its cache the second time.
  let ok = false;
  for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
    execFileSync(CHROME, ["--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--window-size=1200,900", `--virtual-time-budget=${20000 + attempt * 10000}`, `--user-data-dir=${path.join(tmp, "profile")}`, `--screenshot=${png}`, `${BASE}/en/collections/${c.id}/shot?${q}`], { stdio: "ignore" });
    const { channels } = await sharp(png).stats();
    ok = channels.slice(0, 3).some((ch) => ch.stdev > 6);
  }
  if (!ok) {
    console.log("✗", c.id, "(empty frame, kept the old picture)");
    continue;
  }
  await sharp(png).webp({ quality: 80 }).toFile(`public/collections/${c.id}.webp`);
  console.log("✓", c.id);
}
rmSync(tmp, { recursive: true, force: true });
