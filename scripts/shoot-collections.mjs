// Renders each designer collection to public/collections/<id>.webp for the collection cards.
// Needs the dev server (npm run dev) on localhost:3000 and Google Chrome. Run: node scripts/shoot-collections.mjs [id…]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.BASE ?? "http://localhost:3000";
const src = readFileSync("src/lib/collections.ts", "utf8");
const all = [...src.matchAll(/id: "([a-z]+)", name: "[^"]+", room: "[a-z]+", type: "([a-z]+)",[^]*?doors: "([a-z]+)"/g)].map((m) => ({ id: m[1], type: m[2], doors: m[3] }));
// The compact rows in collections-more.ts: [id, name, room, type, w, h, d, sections, doors, …]
const more = readFileSync("src/lib/collections-more.ts", "utf8");
all.push(...[...more.matchAll(/^\s*\["([a-z]+)", "[^"]+", "[a-z]+", "([a-z]+)", \d+, \d+, \d+, "[^"]*", "([a-z]+)"/gm)].map((m) => ({ id: m[1], type: m[2], doors: m[3] })));
const pick = process.argv.slice(2);
const list = pick.length ? all.filter((c) => pick.includes(c.id)) : all;
mkdirSync("public/collections", { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), "shoot-"));

// One headless Chrome driven over the DevTools protocol: each page is shot only once its canvas really shows
// the model. The decor photos come through the supplier's CDN, which can take tens of seconds.
const PORT = 9333 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ["--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--window-size=1200,900", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(tmp, "profile")}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  target = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => null);
}
if (!target) throw new Error("Chrome did not start");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const waiting = new Map();
// Requests still on their way, so the shot waits for the last decor photo.
const pending = new Set();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) waiting.get(m.id)(m), waiting.delete(m.id);
  if (m.method === "Network.requestWillBeSent") pending.add(m.params.requestId);
  if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") pending.delete(m.params.requestId);
});
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

// How varied the 3D canvas is: an empty scene is one flat colour.
const VARIETY = `(() => {
  const c = document.querySelector("canvas"); if (!c || !c.width) return 0;
  const t = document.createElement("canvas"); t.width = 120; t.height = 90;
  const x = t.getContext("2d"); x.drawImage(c, 0, 0, 120, 90);
  const d = x.getImageData(0, 0, 120, 90).data; let s = 0, s2 = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; }
  return Math.sqrt(s2 / n - (s / n) ** 2);
})()`;

for (const c of list) {
  const q = c.type === "kitchen" ? "m=1.1" : c.doors === "hinged" && c.type === "wardrobe" ? "open=1&m=1.25" : c.type === "wardrobe" ? "m=1.2" : c.type === "sideboard" ? "m=1.0" : "m=1.2";
  pending.clear();
  await send("Page.navigate", { url: `${BASE}/en/collections/${c.id}/shot?${q}` });
  // Done when the model is drawn and nothing has been loading for three seconds (at most three minutes).
  let ok = false;
  let quiet = 0;
  for (let t = 0; t < 180 && !(ok && quiet >= 3); t++) {
    await sleep(1000);
    const r = await send("Runtime.evaluate", { expression: VARIETY, returnByValue: true });
    ok = (r.result?.result?.value ?? 0) > 6;
    quiet = pending.size ? 0 : quiet + 1;
  }
  if (!ok) {
    console.log("✗", c.id, "(nothing drawn in 2 minutes, kept the old picture)");
    continue;
  }
  await sleep(2500); // let the camera settle on the textured model
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await sharp(Buffer.from(shot.result.data, "base64")).webp({ quality: 80 }).toFile(`public/collections/${c.id}.webp`);
  console.log("✓", c.id);
}
ws.close();
chrome.kill();
await sleep(300);
rmSync(tmp, { recursive: true, force: true });
