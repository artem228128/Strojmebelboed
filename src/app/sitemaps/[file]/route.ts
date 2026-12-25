import { LOCALES, getDict } from "@/i18n/dict";
import { getItems, getSectionTree } from "@/lib/catalog/source";
import { listKits } from "@/lib/kits/store.server";
import { COLLECTIONS } from "@/lib/collections";
import { DOCS } from "@/lib/legal";
import { CATEGORIES } from "@/lib/pages";
import { urlset, xml } from "@/lib/seo";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (file === "pages.xml") {
    const { sections } = await getSectionTree("nl");
    const kits = await listKits();
    const paths = [
      "", "/furniture", "/configurator", "/ikea", "/services", "/business", "/studio", "/collections", "/catalog",
      ...CATEGORIES.map((c) => `/furniture/${c.id}`),
      ...COLLECTIONS.map((c) => `/collections/${c.id}`),
      ...sections.map((s) => `/catalog/${s.id}`),
      ...(kits.length ? ["/kits", ...kits.map((k) => `/kits/${k.id}`)] : []),
      ...DOCS.map((d) => `/legal/${d}`),
    ];
    return xml(urlset(LOCALES.flatMap((l) => paths.map((p) => `/${l}${p}`))));
  }
  const lang = LOCALES.find((l) => file === `products-${l}.xml`);
  if (!lang) return new Response("Not found", { status: 404 });
  const { items } = await getItems(lang, getDict(lang).catalog);
  return xml(urlset(items.map((i) => `/${lang}/catalog/p/${encodeURIComponent(i.sku)}`)));
}
