import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { onRequest } from "@/lib/pages";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { ROOMS } from "@/lib/collections";
import { collectionCards } from "@/lib/collections.server";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(lang).collections;
  return { title: t.title, description: t.lead, alternates: alternates(lang, "collections") };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).collections;
  const cards = await collectionCards(lang);
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const price = Object.fromEntries(cards.map((c) => [c.id, c.price === null ? onRequest[lang] : `${t.from} ${eur.format(Math.round(c.price / 10) * 10)}`]));
  const rooms = ROOMS.filter((r) => cards.some((c) => c.room === r));
  return (
    <div className="wrap py-10 sm:py-14 lg:py-20">
      <h1 className="display enter text-[clamp(36px,3.4vw+14px,68px)]">{t.title}</h1>
      <p className="lead enter enter-2 mt-4 max-w-2xl sm:mt-5">{t.lead}</p>
      <CollectionGrid lang={lang} cards={cards} rooms={rooms} price={price} t={{ all: t.all, rooms: t.rooms, from: t.from, view: t.view, count: t.count }} />
    </div>
  );
}
