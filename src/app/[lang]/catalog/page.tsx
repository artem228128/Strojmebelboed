import type { Metadata } from "next";
import Link from "next/link";
import { SectionsSkeleton } from "@/components/catalog/Skeletons";
import { connection } from "next/server";
import { Suspense } from "react";
import { ItemImage } from "@/components/catalog/ItemImage";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { getItems, sectionsOf } from "@/lib/catalog/source";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).catalog.title };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  return (
    <div className="wrap py-14 lg:py-20">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h1 className="display enter text-[clamp(44px,5vw+12px,96px)]">{t.title}</h1>
          <p className="lead enter enter-2 mt-5 max-w-2xl">{t.lead}</p>
        </div>
        <form action={`/${lang}/catalog/all`} className="enter enter-3 flex gap-2 rounded-full bg-white p-1.5 lg:col-span-5" role="search">
          <label htmlFor="cat-q" className="sr-only">{t.searchLabel}</label>
          <input id="cat-q" name="q" type="search" placeholder={t.search} autoComplete="off" className="min-w-0 flex-1 bg-transparent px-4 text-[15px] focus:outline-none" />
          <button type="submit" className="btn-primary">{t.searchLabel}</button>
        </form>
      </div>
      <Suspense fallback={<SectionsSkeleton />}>
        <Sections lang={lang} />
      </Suspense>
    </div>
  );
}

async function Sections({ lang }: { lang: Locale }) {
  await connection();
  const t = getDict(lang).catalog;
  const { items, source } = await getItems(lang, t);
  const sections = sectionsOf(items);
  const num = new Intl.NumberFormat(lang);
  return (
    <>
      <p className="tnum mt-10 text-sm text-muted">{t.count.replace("{n}", num.format(items.length))}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s, i) => (
          <li key={s.id} className={`group relative flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-white ${i < 2 ? "lg:col-span-1" : ""}`}>
            <div className="relative">
              {s.sample ? <ItemImage item={s.sample} className="aspect-[4/3]" /> : <div className="aspect-[4/3] bg-cream" />}
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-walnut/85 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
                {t.count.replace("{n}", num.format(s.count))} <span aria-hidden>↗</span>
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-xl font-medium tracking-tight">
                <Link href={`/${lang}/catalog/${s.id}`} className="after:absolute after:inset-0">{s.name}</Link>
              </h2>
              <ul className="relative mt-3 flex flex-wrap gap-1.5">
                {s.subs.slice(0, 4).map((sub) => (
                  <li key={sub.id}>
                    <Link href={`/${lang}/catalog/${s.id}?sub=${sub.id}`} className="chip !min-h-8 !px-3 !text-[13px] !bg-paper !border-transparent hover:!border-line">{sub.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
      {source === "demo" && <p className="mt-10 text-sm text-muted">{t.demo}</p>}
    </>
  );
}
