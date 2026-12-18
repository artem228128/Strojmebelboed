import { isLocale, type Locale } from "@/i18n/dict";
import { getSectionTree } from "@/lib/catalog/source";

// Catalogue tree for the header's mega menu.
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("lang") ?? "nl";
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const sections = (await getSectionTree(lang)).sections
    .slice()
    .sort((a, b) => b.count - a.count)
    .map((s) => ({ id: s.id, name: s.name, count: s.count, image: s.sample?.images[0] ?? null, subs: s.subs.slice(0, 10).map(({ id, name, count }) => ({ id, name, count })) }));
  return Response.json({ sections }, { headers: { "cache-control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800" } });
}
