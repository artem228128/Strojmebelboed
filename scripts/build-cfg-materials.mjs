// Builds catalog/cfg-materials.json: the boards, edge bands, back panels and hardware the
// configurator can use, picked from the real catalogue (catalog/products.jsonl.gz).
//   node scripts/build-cfg-materials.mjs
import { createReadStream, writeFileSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";

const SRC = "catalog/products.jsonl.gz";
const OUT = "catalog/cfg-materials.json";

const rows = [];
for await (const line of createInterface({ input: createReadStream(SRC).pipe(createGunzip()) })) {
  if (!line.trim()) continue;
  const d = JSON.parse(line);
  if (d.priceUAH == null || !d.categories?.length) continue;
  d.cats = d.categories.map((c) => c.name);
  rows.push(d);
}

const num = (s) => (s == null ? NaN : Number(String(s).replace(",", ".")));
const img = (d) => d.images?.[0] ?? null;
const inStock = (d) => d.availability === "InStock";

// ---------- boards ----------
const GROUPS = { U: "uni", Н: "wood", H: "wood", S: "stone", F: "fantasy", M: "metal" };
function sheetSize(d) {
  const s = d.specs ?? {};
  let L = num(s["Довжина, мм"]);
  let W = num(s["Ширина, мм"]);
  let T = num(s["Товщина, мм"]);
  const text = `${d.name} ${d.url}`.replace(/kh/g, "х").replace(/[_-]/g, " ");
  const m = text.match(/(\d{4})\s*[хx×]\s*(\d{3,4})\s*[хx×]\s*(\d{1,2}(?:[.,]\d)?)/);
  if (m) {
    if (!L) L = num(m[1]);
    if (!W) W = num(m[2]);
    if (!T) T = num(m[3]);
  }
  if (!T) {
    const t = text.match(/(?:товщина|tolshchina)\s*(\d{1,2}(?:[.,]\d)?)/i) ?? text.match(/\b(\d{2})\s*мм\b/);
    if (t) T = num(t[1]);
  }
  const area = num(s["Площа м кв"]);
  if ((!L || !W) && area) {
    if (Math.abs(area - 5.796) < 0.01) [L, W] = [2800, 2070];
    else if (Math.abs(area - 5.936) < 0.01) [L, W] = [2800, 2120];
    else if (Math.abs(area - 3.416) < 0.01) [L, W] = [2800, 1220];
    else if (Math.abs(area - 3.64) < 0.01) [L, W] = [2800, 1300];
  }
  return { L, W, T };
}

/** The decor code a board and its edge band share: W980, U961, F186, H1180, 8100, K355, S063… */
function decorCode(name) {
  const n = name.replace(/^(ДСП|МДФ|ЛМДФ|Панель МДФ)\s+(лам\.\s+)?/i, "");
  const m =
    n.match(/\b([WUFH]\d{3,4})\b/) ?? // Egger
    n.match(/\b(K\s?\d{3,4}|\d{4})\s+[A-Z]{2}\b/) ?? // Kronospan / Swiss Krono "8100 SM", "K 355 PW"
    n.match(/\b([A-Z]{1,2}\d{2,3})\s+[А-ЯІЇЄ]/) ?? // Cleaf / Saviola "S063 Дуб", "DU4 Молочний"
    n.match(/\b(\d{3,4})\s+[А-ЯІЇЄA-Z]/);
  return m ? m[1].replace(/\s/g, "") : null;
}
const brandOf = (d) => {
  const b = d.specs?.["Виробник"];
  if (b && !/віяр/i.test(b)) return b;
  const m = d.name.match(/\b(Egger|EGGER|Kronospan|Swiss Krono|CLEAF|SAVIOLA|AGT|RAUVISIO|NIEMANN|Cleaf|Saviola)\b/i);
  return m ? m[1].replace(/^(\w)(\w+)$/, (_, a, b2) => a.toUpperCase() + b2.toLowerCase()).replace("Swiss krono", "Swiss Krono") : "";
};

const boards = [];
for (const d of rows) {
  const [c0, c1] = d.cats;
  if (!c0?.startsWith("Плитні")) continue;
  const chip = c1 === "ДСП";
  const mdf = c1 === "Фасадні МДФ-панелі" || c1 === "МДФ панелі" || (c1 === "МДФ-плита" && /ЛМДФ/.test(d.name));
  if (!chip && !mdf) continue;
  if (/уцінка|шліфован|2 сорт/i.test(d.name) || d.unit !== "лист") continue;
  const { L, W, T } = sheetSize(d);
  if (!(T >= 16 && T <= 19.5) || !(L >= 2000) || !(W >= 600)) continue;
  const s = d.specs ?? {};
  const g = (s["Декор (лицьова)"] ?? "").trim()[0];
  boards.push({
    sku: d.sku,
    name: d.name,
    brand: brandOf(d),
    code: decorCode(d.name),
    kind: chip ? "chip" : "mdf",
    group: GROUPS[g] ?? (/дуб|горіх|ясен|сосна|бук|вільх|яблун|венге|дерев/i.test(d.name) ? "wood" : /бетон|камін|мармур|граніт|сланец/i.test(d.name) ? "stone" : "uni"),
    shade: s["Відтінок кольору (лицьова)"] ?? null,
    gloss: /глян|gloss|hg/i.test(`${s["Ступінь глянцю"] ?? ""} ${d.name}`),
    grain: (s["Напрямок текстури (лицьова)"] ?? "").startsWith("Попереч") ? "cross" : "long",
    L,
    W,
    T: Math.round(T),
    priceUAH: d.priceUAH,
    image: img(d),
    inStock: inStock(d),
    usage: chip ? ["body", "front"] : ["front"],
  });
}

// ---------- edge bands, matched to a board by decor code ----------
const edgesByCode = new Map();
const allEdges = [];
for (const d of rows) {
  if (!d.cats[0]?.startsWith("Крайка") || d.cats[1] !== "Крайка для меблів" && d.cats[1] !== "Крайка") continue;
  if (d.unit !== "м.п.") continue;
  const s = d.specs ?? {};
  const dims = d.name.match(/(\d{2})\s*[хx*]\s*(\d(?:[.,]\d+)?)\s*мм/);
  const w = num(s["Ширина, мм"]) || num(dims?.[1]);
  const t = num(s["Товщина, мм"]) || num(dims?.[2]);
  if (!(w >= 19 && w <= 24) || !(t > 0 && t <= 2.1)) continue;
  const head = d.name.split(/Крайка/i)[0];
  const codes = new Set([...`${head} ${d.name}`.matchAll(/(?:^|[\s/(])([WUFH]\d{3,4}|K\s?\d{3}|[A-Z]{1,2}\d{2,3}|\d{4})(?=[\s/)]|$)/g)].map((x) => x[1].replace(/\s/g, "")));
  // Hranipex writes Kronospan decors as B08681 / B0110.
  for (const x of head.matchAll(/\bB0?(\d{3,4})\b/g)) codes.add(x[1].padStart(4, "0"));
  const e = { sku: d.sku, name: d.name, t, w, priceUAH: d.priceUAH, inStock: inStock(d), shade: s["Відтінок кольору (лицьова)"] ?? null };
  allEdges.push(e);
  for (const code of codes) {
    const list = edgesByCode.get(code) ?? [];
    list.push(e);
    edgesByCode.set(code, list);
  }
}
const pickEdge = (list, t) => list.filter((e) => (t < 1.2 ? e.t <= 1.2 : e.t >= 1.2)).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t) || 0).sort((a, b) => b.inStock - a.inStock || a.priceUAH - b.priceUAH)[0];
let matched = 0;
for (const b of boards) {
  // A board maker's own edge, or an edge maker's (Hranipex, Rehau, Maag…), never another board maker's.
  const MAKERS = /egger|cleaf|kronospan|swiss krono|saviola|agt|niemann|rauvisio/i;
  const list = (b.code ? edgesByCode.get(b.code) : null)?.filter((e) => {
    const maker = e.name.match(MAKERS)?.[0]?.toLowerCase();
    return !maker || maker === b.brand.toLowerCase();
  });
  if (!list?.length) continue;
  const thin = pickEdge(list, 0.8);
  const thick = pickEdge(list, 2);
  if (thin || thick) {
    b.edge = { body: thin ?? thick, front: thick ?? thin };
    matched++;
  }
}
// No exact match: an edge band of the same shade, marked as a near match.
let near = 0;
for (const b of boards) {
  if (b.edge || !b.shade || b.group !== "uni") continue; // a plain colour only: wood and stone need their own decor
  const same = allEdges.filter((e) => e.shade === b.shade && !/egger|cleaf|kronospan|swiss krono|saviola|agt|niemann|rauvisio/i.test(e.name));
  const thin = pickEdge(same, 0.8);
  const thick = pickEdge(same, 2) ?? thin;
  if (thin || thick) {
    b.edge = { body: thin ?? thick, front: thick ?? thin, near: true };
    near++;
  }
}

// ---------- back panel ----------
const hdf = rows
  .filter((d) => d.cats[1] === "ХДФ / ДВП" && d.unit === "лист" && !/2 сорт|уцінка/i.test(d.name))
  .map((d) => {
    const m = d.name.match(/(\d{4})\s*[хx]\s*(\d{4})/);
    return m ? { sku: d.sku, name: d.name, L: +m[1], W: +m[2], priceUAH: d.priceUAH, white: /біл/i.test(d.name), inStock: inStock(d) } : null;
  })
  .filter(Boolean)
  .sort((a, b) => b.white - a.white || b.inStock - a.inStock || a.priceUAH - b.priceUAH);

// ---------- hardware slots ----------
// Each slot: where to look and what to keep. Options are sorted in stock first, then price.
const SLOTS = {
  hinge: { cats: ["Меблеві завіси", "Завіси"], inc: /завіса.*(накладн|110|105|clip|sensys|blum)/i, exc: /скл|карточн|заглуш|жабк/i },
  runner: { cats: ["Направляючі"], inc: /(повн\.?\s*в|повного).*L\s*=\s*\d{3}|L\s*=\s*\d{3}.*(повн\.?\s*в|повного)/i, exc: /права|ліва|штанга|синхрон|заглуш|кріплен|телескоп|метабокс/i },
  pin: { cats: ["Полицетримачі"], inc: /D\s*=\s*5/i, exc: /скл|фронтальн/i },
  screw: { cats: ["Саморізи", "Будівельні кріплення"], inc: /конф|євро|7\s*[хx]\s*50|4[,.]0\s*[хx]\s*(30|35|40)/i, exc: /свердл|заглуш|потайною головкою 6/i },
  leg: { cats: ["Ніжки", "Цоколі та комплектуючі"], inc: /(ніжка|опора).*h\s*=\s*1[01]0/i, exc: /інструмент|hairpin|цвях/i },
  rod: { anyCat: /Меблеві труби|Гардероб|Штанги/i, inc: /труба|штанга/i, exc: /синхрон|заглуш|тримач|фланц|кріплен/i },
  ledStrip: { cats: ["Світлодіодна стрічка 24V", "Світлодіодна стрічка 12V", "LED-стрічка"], inc: /(3000|4000)\s*К/i, exc: /neon|ip6/i },
  ledProfile: { cats: ["Стандартні (врізний/накладний/кутовий)", "Профілі  для LED-стрічок"], inc: /накладн/i, exc: /лінз|заглуш/i },
  bar: { cats: ["Ручки для меблів"], inc: /\b(128|160|192)\b/, exc: /кнопк/i },
  knob: { cats: ["Ручки для меблів", "Ручки та гачки"], inc: /кнопк|knob|ручка-кноб/i, exc: /сантех/i },
  gola: { cats: ["Профілі Gola"], inc: /^Профіль GOLA.*L\s*=\s*\d{4}/i, exc: /заглуш|кріплен|комплект|вертикальн|компенсатор|кут/i },
  push: { cats: ["Push Open (Механізми виштовхування)"], inc: /^Механізм P2O|виштовхувач/i, exc: /заглуш|кріплен|адаптер|планка/i },
  track: { cats: ["Направляючий профіль", "Горизонтальний профіль"], inc: /напрямн|направляюч/i, exc: /заглуш/i },
  rollers: { cats: ["Фурнітура для розсувної системи"], inc: /комплект\s*роликів/i, exc: /скл/i },
  // Kitchen worktops, 38 mm, 600–700 mm deep, sold as whole lengths (3050 / 4100 / 4200 mm).
  worktop: { anyCat: /^Стільниці \(на основі ДСП\)$|^Стільниці ДСП$/, inc: /\d{4}\s*[хx]\s*[67]\d\d\s*[хx]\s*38/i, exc: /2 сорт|уцінк|кут|з'єднув|планк|пристін/i, len: (n) => Number(n.match(/(\d{4})\s*[хx]\s*[67]\d\d/i)?.[1]) || null, keep: 40 },
  // Pairs of concealed hangers for wall cabinets (one pair per metre of width).
  hanger: { cats: ["Навіс меблевий"], inc: /(к-т|комплект).*навіс|навіс.*пар/i, exc: /скл|заглуш|планка\s*монтаж/i },
};
const lengthMm = (name) => {
  const m = name.match(/L\s*=?\s*(\d+(?:[.,]\d+)?)\s*(мм|mm|м|m)?(?![a-zа-яі])/i) ?? name.match(/(\d+(?:[.,]\d+)?)\s*(м|m)(?![a-zа-яі.])/i);
  if (!m) return null;
  const v = num(m[1]);
  return v < 10 ? v * 1000 : v;
};
const hardware = {};
for (const [slot, rule] of Object.entries(SLOTS)) {
  const opts = rows
    .filter((d) => (rule.cats ? d.cats.some((c) => rule.cats.includes(c)) : d.cats.some((c) => rule.anyCat.test(c))) && rule.inc.test(d.name) && !rule.exc.test(d.name))
    .map((d) => ({ sku: d.sku, name: d.name, priceUAH: d.priceUAH, unit: d.unit, len: rule.len ? rule.len(d.name) : lengthMm(d.name), image: img(d), inStock: inStock(d) }))
    .sort((a, b) => b.inStock - a.inStock || a.priceUAH - b.priceUAH);
  hardware[slot] = opts.slice(0, rule.keep ?? (slot === "runner" ? 60 : 12));
}

writeFileSync(OUT, JSON.stringify({ boards, hdf: hdf.slice(0, 4), hardware }));
console.log(`boards ${boards.length} (chip ${boards.filter((b) => b.kind === "chip").length}, mdf ${boards.filter((b) => b.kind === "mdf").length}), with edge ${matched}, near ${near}`);
console.log(`hdf ${hdf.length}`);
for (const [k, v] of Object.entries(hardware)) console.log(`${k.padEnd(10)} ${String(v.length).padStart(3)}  ${v[0] ? `${v[0].sku} ${v[0].name.slice(0, 70)} | ${v[0].priceUAH} ${v[0].unit} len=${v[0].len}` : "—"}`);
