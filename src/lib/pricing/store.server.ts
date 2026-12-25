// Published versions of the price rules and of the supplier's price list. A version is never changed:
// going back publishes an old one again under a new number.
import "server-only";
import { randomUUID } from "node:crypto";
import { DEFAULT_RULES, DEFAULT_VERSION } from "@/lib/configurator/pricing.server";
import { db, dbInfo, now } from "@/lib/server/db";
import type { PriceMap } from "./list";
import type { Rules, RulesVersion } from "./rules";

export interface PriceList { rev: number; prices: PriceMap }
const NO_LIST: PriceList = { rev: 0, prices: {} };

// Each server instance looks for a new version at most every 15 s and loads the data only when there
// is one. Pages that get cached ask with `fresh`, or an old price could be kept for an hour.
const TTL = 15_000;
interface Slot<T> { at: number; value: T }
let rules: Slot<RulesVersion> | null = null;
let list: Slot<PriceList> | null = null;

// A build on the host prices its pages with the published rules; a local build has no database to ask.
const offline = () => process.env.NEXT_PHASE === "phase-production-build" && dbInfo().mode === "file";

async function latest<T extends { rev: number }>(slot: Slot<T> | null, none: T, fresh: boolean, revSql: string, load: (rev: number) => Promise<T | undefined>): Promise<Slot<T>> {
  if (slot && !fresh && Date.now() - slot.at < TTL) return slot;
  try {
    const rev = (await db.get<{ rev: number | null }>(revSql))?.rev ?? 0;
    if (slot && slot.value.rev === rev) return { at: Date.now(), value: slot.value };
    return { at: Date.now(), value: rev ? ((await load(rev)) ?? none) : none };
  } catch (e) {
    // The last version read is still right in all likelihood; with none, a guessed price would be worse than no price.
    if (!slot) throw e;
    console.error("[pricing] database not reachable, using version", slot.value.rev, e);
    return slot;
  }
}

export async function currentRules(fresh = false): Promise<RulesVersion> {
  if (offline()) return DEFAULT_VERSION;
  rules = await latest(rules, DEFAULT_VERSION, fresh, "SELECT MAX(rev) rev FROM price_rules", async (rev) => {
    const row = await db.get<{ data: string }>("SELECT data FROM price_rules WHERE rev = ?", rev);
    // A field added to the rules later takes its default in an older version.
    return row && { rev, rules: { ...DEFAULT_RULES, ...(JSON.parse(row.data) as Rules) } };
  });
  return rules.value;
}

export async function currentPriceList(fresh = false): Promise<PriceList> {
  if (offline()) return NO_LIST;
  list = await latest(list, NO_LIST, fresh, "SELECT MAX(rev) rev FROM price_lists", async (rev) => {
    const row = await db.get<{ data: string }>("SELECT data FROM price_lists WHERE rev = ?", rev);
    return row && { rev, prices: JSON.parse(row.data) as PriceMap };
  });
  return list.value;
}
export const forgetPrices = () => {
  rules = null;
  list = null;
};

/** Publishes rules on top of version `base`. False when someone else published in between. */
export async function publishRules(base: number, r: Rules, by: string, note: string | null) {
  const n = await db.run(
    "INSERT INTO price_rules (rev, data, note, by_id) SELECT ?, ?, ?, ? WHERE (SELECT COALESCE(MAX(rev), 0) FROM price_rules) = ? ON CONFLICT DO NOTHING",
    base + 1, JSON.stringify(r), note, by, base,
  );
  forgetPrices();
  return n > 0;
}
export interface RulesRow { rev: number; data: string; note: string | null; created_at: string; by_name: string | null }
export const listRules = () => db.all<RulesRow>("SELECT r.*, u.name AS by_name FROM price_rules r LEFT JOIN users u ON u.id = r.by_id ORDER BY r.rev DESC LIMIT 30");

export interface ListRow { id: string; rev: number | null; base_rev: number; file: string; hash: string; report: string; created_at: string; published_at: string | null; by_name: string | null }
const LIST_COLS = "l.id, l.rev, l.base_rev, l.file, l.hash, l.report, l.created_at, l.published_at, u.name AS by_name";
export const listPriceLists = () => db.all<ListRow>(`SELECT ${LIST_COLS} FROM price_lists l LEFT JOIN users u ON u.id = l.by_id WHERE l.rev IS NOT NULL ORDER BY l.rev DESC LIMIT 30`);
export const getPriceList = (id: string) => db.get<ListRow>(`SELECT ${LIST_COLS} FROM price_lists l LEFT JOIN users u ON u.id = l.by_id WHERE l.id = ?`, id);

/** Keeps a checked file as a draft. An earlier draft that was never published is dropped. */
export async function saveDraft(d: { base: number; file: string; hash: string; prices: PriceMap; report: unknown; by: string }) {
  const id = randomUUID();
  await db.run("DELETE FROM price_lists WHERE rev IS NULL");
  await db.run("INSERT INTO price_lists (id, base_rev, file, hash, data, report, by_id) VALUES (?, ?, ?, ?, ?, ?, ?)", id, d.base, d.file, d.hash, JSON.stringify(d.prices), JSON.stringify(d.report), d.by);
  return id;
}
export async function publishDraft(id: string) {
  const n = await db.run("UPDATE price_lists SET rev = base_rev + 1, published_at = ? WHERE id = ? AND rev IS NULL AND base_rev = (SELECT COALESCE(MAX(rev), 0) FROM price_lists)", now(), id);
  forgetPrices();
  return n > 0;
}
/** Publishes an earlier list again; `rev` 0 is the catalogue's own prices. */
export async function restoreList(rev: number, by: string) {
  const base = (await db.get<{ rev: number | null }>("SELECT MAX(rev) rev FROM price_lists"))?.rev ?? 0;
  if (rev >= base) return false;
  const old = rev ? await db.get<{ file: string; hash: string; data: string }>("SELECT file, hash, data FROM price_lists WHERE rev = ?", rev) : { file: "", hash: "", data: "{}" };
  if (!old) return false;
  const n = await db.run(
    "INSERT INTO price_lists (id, rev, base_rev, file, hash, data, report, by_id, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    randomUUID(), base + 1, base, old.file, old.hash, old.data, JSON.stringify({ restored: rev }), by, now(),
  );
  forgetPrices();
  return n > 0;
}
