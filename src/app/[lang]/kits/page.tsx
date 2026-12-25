import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { KitCards } from "@/components/catalog/KitCards";
import { isLocale, type Locale } from "@/i18n/dict";
import { kitTexts } from "@/lib/kits/texts";
import { alternates } from "@/lib/seo";

const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = langOf((await params).lang);
  return { title: kitTexts(lang).title, description: kitTexts(lang).lead, alternates: alternates(lang, "kits") };
}
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = langOf((await params).lang);
  const x = kitTexts(lang);
  return (
    <div className="wrap py-10 sm:py-14 lg:py-20">
      <h1 className="display enter text-[clamp(36px,3.4vw+14px,68px)]">{x.title}</h1>
      <p className="lead enter enter-2 mt-4 max-w-2xl">{x.lead}</p>
      <Suspense fallback={<div className="skel mt-10 h-48" />}><Live lang={lang} /></Suspense>
    </div>
  );
}
async function Live({ lang }: { lang: Locale }) {
  await connection();
  return <KitCards lang={lang} />;
}
