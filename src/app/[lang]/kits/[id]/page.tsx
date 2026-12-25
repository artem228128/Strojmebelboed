import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KitView } from "@/components/catalog/KitView";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { getKit, kitLines, kitText } from "@/lib/kits/store.server";
import { kitTexts } from "@/lib/kits/texts";
import { onRequest } from "@/lib/pages";
import { alternates } from "@/lib/seo";

type P = Promise<{ lang: string; id: string }>;
const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;

// A placeholder so the static shell can be prerendered; real kits render at request time.
export async function generateStaticParams() {
  return [{ id: "_" }];
}
export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { lang: raw, id } = await params;
  const lang = langOf(raw);
  const k = id === "_" ? undefined : await getKit(id);
  return k?.active ? { title: kitText(k.data.names, lang), description: kitText(k.data.texts, lang) || undefined, alternates: alternates(lang, `kits/${id}`) } : { title: kitTexts(lang).title, robots: { index: false } };
}
export default function Page({ params }: { params: P }) {
  return <div className="wrap py-10 sm:py-14"><Suspense fallback={<div className="skel h-96" />}><Body params={params} /></Suspense></div>;
}
async function Body({ params }: { params: P }) {
  const { lang: raw, id } = await params;
  const lang = langOf(raw);
  const k = id === "_" ? undefined : await getKit(id);
  if (!k?.active) notFound();
  const [parts] = await kitLines([k], lang);
  const x = kitTexts(lang);
  const text = kitText(k.data.texts, lang);
  return (
    <>
      <Link href={`/${lang}/kits`} className="link text-sm">{x.all}</Link>
      <h1 className="display mt-3 text-[clamp(32px,3vw+14px,56px)]">{kitText(k.data.names, lang)}</h1>
      {text && <p className="mt-3 max-w-2xl whitespace-pre-line text-muted">{text}</p>}
      <KitView lang={lang} name={kitText(k.data.names, lang)} parts={parts} x={x} t={getDict(lang).catalog} onRequest={onRequest[lang]} />
    </>
  );
}
