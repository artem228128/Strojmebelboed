import type { CollectionCard } from "@/lib/collections.server";
import type { Category } from "@/lib/pages";

/** Our own designs that show this kind of furniture. */
export const designsFor = (c: Category, cards: CollectionCard[]) => (c.match ? cards.filter((d) => c.match!.types?.includes(d.type) || c.match!.rooms?.includes(d.room)) : []);
