import "server-only";
import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/dict";
import { COLLECTIONS, collectionById, collectionConfig, type Room } from "./collections";
import { quote } from "./configurator/pricing.server";
import { boardById } from "./configurator/materials";
import type { FurnitureType } from "./configurator/types";
import { getMaterials } from "./configurator/materials.server";

export interface CollectionCard { id: string; name: string; room: Room; type: FurnitureType; title: string; text: string; price: number; size: string }

const size = (w: number, h: number, d: number) => `${w} × ${h} × ${d}`;

/** Cards for the collections page, with the price of each design at its own size. */
export async function collectionCards(lang: Locale): Promise<CollectionCard[]> {
  "use cache";
  cacheLife("hours");
  const m = await getMaterials(lang);
  return COLLECTIONS.map((c) => {
    const cfg = collectionConfig(c, m);
    return { id: c.id, name: c.name, room: c.room, type: c.type, title: c.t[lang].title, text: c.t[lang].text, price: quote(cfg, m).total, size: size(cfg.width, cfg.height, cfg.depth) };
  });
}

/** Everything one collection page shows. */
export async function collectionDetail(lang: Locale, id: string) {
  "use cache";
  cacheLife("hours");
  const c = collectionById(id);
  if (!c) return null;
  const m = await getMaterials(lang);
  const config = collectionConfig(c, m);
  const body = boardById(m, config.bodyDecor);
  const front = boardById(m, config.frontDecor);
  return { c, config, body, front, price: quote(config, m).total, size: size(config.width, config.height, config.depth) };
}
