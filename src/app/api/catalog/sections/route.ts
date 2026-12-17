import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { getItems, sectionsOf } from "@/lib/catalog/source";

// Catalogue tree for the header's mega menu.
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("lang") ?? "nl";
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const { items } = await getItems(lang, getDict(lang).catalog);
  const sections = sectionsOf(items)
    .sort((a, b) => b.count - a.count)
    .map((s) => ({ id: s.id, name: s.name, count: s.count, image: s.sample?.images[0] ?? null, subs: s.subs.slice(0, 10).map(({ id, name, count }) => ({ id, name, count })) }));
  return Response.json({ sections }, { headers: { "cache-control": "public, max-age=60" } });
}
