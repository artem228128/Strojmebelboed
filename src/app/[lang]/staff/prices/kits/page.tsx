import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { kitText, listKits } from "@/lib/kits/store.server";
import { NoAccess, PriceNav, StaffNav } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { priceTexts } from "@/lib/price-texts";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: priceTexts(isLocale(lang) ? lang : "nl").kits, robots: { index: false } };
}

type SP = Promise<Record<string, string | undefined>>;
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SP }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Body lang={lang} t={getDict(lang)} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ lang, t, searchParams }: { lang: Locale; t: Dict; searchParams: SP }) {
  if ((await currentUser())?.role !== "admin") return <NoAccess lang={lang} t={t} />;
  const sp = await searchParams;
  const x = priceTexts(lang);
  void sp;
  const kits = await listKits(true);
  return (
    <>
      <StaffNav lang={lang} t={t} active="prices" admin />
      <PriceNav lang={lang} active="kits" />
      <Link href={`/${lang}/staff/prices/kits/new`} className="btn-primary">+ {x.newKit}</Link>
      {kits.length ? (
        <ul className="mt-6 divide-y divide-line rounded-[var(--radius-lg)] bg-white">
          {kits.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div><p className="font-medium">{kitText(k.data.names, lang)}{!k.active && <span className="badge ml-2">{x.hidden}</span>}</p><p className="tnum mt-0.5 text-sm text-muted">{x.parts}: {k.data.parts.length}</p></div>
              <Link href={`/${lang}/staff/prices/kits/${k.id}`} className="btn-ghost">{t.adm.edit}</Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-6 rounded-[var(--radius-lg)] bg-white p-6 text-sm text-muted">{x.noKits}</p>}
    </>
  );
}
