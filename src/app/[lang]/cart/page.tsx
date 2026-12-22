import type { Metadata } from "next";
import { Cart } from "@/components/catalog/Cart";
import { getDict, isLocale, type Locale } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).catalog.cartTitle, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang);
  return (
    <div className="wrap py-14 lg:py-20">
      <h1 className="display enter text-[clamp(40px,3.4vw+14px,68px)]">{t.catalog.cartTitle}</h1>
      <Cart lang={lang} t={t} />
    </div>
  );
}
