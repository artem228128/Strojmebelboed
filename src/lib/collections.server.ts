import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { currentRules } from "@/lib/pricing/store.server";
import type { Locale } from "@/i18n/dict";
import { COLLECTIONS, collectionById, collectionConfig, type Room } from "./collections";
import { quote } from "./configurator/pricing.server";
import { boardById, DEMO_SET } from "./configurator/materials";
import type { Config, FurnitureType, Quote } from "./configurator/types";
import { getMaterials } from "./configurator/materials.server";

export interface CollectionCard { id: string; name: string; room: Room; type: FurnitureType; title: string; text: string; price: number | null; size: string }

/** A price only when it is complete: a part of one would read as the whole. */
export const fullPrice = (q: Quote) => (q.status === "estimate" ? q.total : null);

/** The price of a design built from the demo materials, for the home page. */
export async function demoPrice(config: Config) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return fullPrice(quote(config, DEMO_SET, await currentRules(true)));
}

const size = (w: number, h: number, d: number) => `${w} × ${h} × ${d}`;

/** Cards for the collections page, with the price of each design at its own size. */
export async function collectionCards(lang: Locale): Promise<CollectionCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  const m = await getMaterials(lang, true);
  const v = await currentRules(true);
  return COLLECTIONS.map((c) => {
    const cfg = collectionConfig(c, m);
    return { id: c.id, name: c.name, room: c.room, type: c.type, title: c.t[lang].title, text: c.t[lang].text, price: fullPrice(quote(cfg, m, v)), size: size(cfg.width, cfg.height, cfg.depth) };
  });
}

/** Everything one collection page shows. */
export async function collectionDetail(lang: Locale, id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  const c = collectionById(id);
  if (!c) return null;
  const m = await getMaterials(lang, true);
  const v = await currentRules(true);
  const config = collectionConfig(c, m);
  const body = boardById(m, config.bodyDecor);
  const front = boardById(m, config.frontDecor);
  return { c, config, body, front, price: fullPrice(quote(config, m, v)), size: size(config.width, config.height, config.depth) };
}
