import "server-only";
import type { Locale } from "@/i18n/dict";
import { LOCALES, getDict } from "@/i18n/dict";
import { getItems } from "@/lib/catalog/source";
import { db, now } from "@/lib/server/db";
import type { KitData, KitLine } from "./model";

export interface Kit { id: string; data: KitData; active: boolean }
interface KitRow { id: string; data: string; active: number }
const read = (r: KitRow): Kit => ({ id: r.id, data: JSON.parse(r.data) as KitData, active: !!r.active });
export const listKits = async (all = false) => (await db.all<KitRow>(`SELECT id, data, active FROM kits ${all ? "" : "WHERE active = 1"} ORDER BY updated_at DESC`)).map(read);
export const getKit = async (id: string) => {
  const r = await db.get<KitRow>("SELECT id, data, active FROM kits WHERE id = ?", id);
  return r && read(r);
};
export const saveKit = (k: Kit, by: string) =>
  db.run(
    "INSERT INTO kits (id, data, active, by_id, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, active = excluded.active, by_id = excluded.by_id, updated_at = excluded.updated_at",
    k.id, JSON.stringify(k.data), k.active ? 1 : 0, by, now(),
  );
export const kitText = (x: KitData["names"], lang: Locale) => x[lang]?.trim() || LOCALES.map((l) => x[l]?.trim()).find(Boolean) || "";

/** The parts with today's names, prices and stock. */
export async function kitLines(kits: Kit[], lang: Locale): Promise<KitLine[][]> {
  if (!kits.length) return [];
  const { items } = await getItems(lang, getDict(lang).catalog);
  const need = new Set(kits.flatMap((k) => k.data.parts.map((p) => p.sku)));
  const by = new Map(items.filter((i) => need.has(i.sku)).map((i) => [i.sku, i]));
  return kits.map((k) =>
    k.data.parts.map((p) => {
      const it = by.get(p.sku);
      return { ...p, name: it?.name ?? p.sku, price: it?.price ?? 0, unit: it?.unit ?? "", inStock: it?.inStock ?? false, image: it?.images[0], found: !!it };
    }),
  );
}
