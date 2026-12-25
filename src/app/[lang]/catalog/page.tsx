import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import Link from "next/link";
import { SectionsSkeleton } from "@/components/catalog/Skeletons";
import { connection } from "next/server";
import { Suspense } from "react";
import { KitCards } from "@/components/catalog/KitCards";
import { ItemImage } from "@/components/catalog/ItemImage";
import { Arrow } from "@/components/Arrow";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { getSectionTree } from "@/lib/catalog/source";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(lang).catalog.title, alternates: alternates(lang, "catalog") };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  return (
    <div className="wrap py-8 sm:py-14 lg:py-20">
      <div className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h1 className="display enter text-[clamp(30px,5vw+12px,96px)]">{t.title}</h1>
          <p className="lead enter enter-2 mt-3 max-w-2xl max-sm:text-[15px] sm:mt-5">{t.lead}</p>
        </div>
        <form action={`/${lang}/catalog/all`} className="enter enter-3 flex gap-2 rounded-full border border-line bg-white p-1.5 transition-[border-color,box-shadow] duration-200 focus-within:border-ink focus-within:shadow-[0_0_0_4px_rgb(15_15_15/.08)] lg:col-span-5" role="search">
          <label htmlFor="cat-q" className="sr-only">{t.searchLabel}</label>
          <input id="cat-q" name="q" type="search" placeholder={t.search} autoComplete="off" className="min-w-0 flex-1 bg-transparent px-4 text-[15px] focus:outline-none focus-visible:outline-none" />
          <button type="submit" className="btn-primary">{t.searchLabel}</button>
        </form>
      </div>
      <Suspense fallback={null}><Kits lang={lang} /></Suspense>
      <Suspense fallback={<SectionsSkeleton />}>
        <Sections lang={lang} />
      </Suspense>
    </div>
  );
}

async function Kits({ lang }: { lang: Locale }) {
  await connection();
  return <KitCards lang={lang} max={3} heading />;
}

async function Sections({ lang }: { lang: Locale }) {
  const t = getDict(lang).catalog;
  const { sections, total, source } = await getSectionTree(lang);
  const num = new Intl.NumberFormat(lang);
  return (
    <>
      <p className="tnum mt-6 text-sm text-muted sm:mt-10">{t.count.replace("{n}", num.format(total))}</p>
      <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3 lg:grid-cols-3">
        {sections.map((s) => (
          <li key={s.id} className="card-link group relative flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-white">
            <div className="relative">
              {s.sample ? <ItemImage item={s.sample} className="aspect-square sm:aspect-[4/3]" /> : <div className="aspect-square bg-cream sm:aspect-[4/3]" />}
              <span className="tnum absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-walnut px-2 py-1 text-[11px] font-medium text-white sm:bottom-3 sm:left-3 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs">
                <span className="sm:hidden">{num.format(s.count)}</span><span className="max-sm:hidden">{t.count.replace("{n}", num.format(s.count))}</span> <span className="spin-arrow inline-grid" aria-hidden><Arrow diagonal size={12} /></span>
              </span>
            </div>
            <div className="flex flex-1 flex-col p-3 sm:p-5">
              <h2 className="text-[15px] font-medium leading-snug tracking-tight sm:text-xl">
                <Link href={`/${lang}/catalog/${s.id}`} className="after:absolute after:inset-0">{s.name}</Link>
              </h2>
              <ul className="relative mt-3 flex flex-wrap gap-1.5 max-sm:hidden">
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
