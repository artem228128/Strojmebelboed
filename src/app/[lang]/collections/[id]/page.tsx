import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionView } from "@/components/collections/CollectionView";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { COLLECTIONS } from "@/lib/collections";
import { collectionCards, collectionDetail } from "@/lib/collections.server";
import type { Board } from "@/lib/configurator/materials";
import { onRequest } from "@/lib/pages";
import { Arrow } from "@/components/Arrow";

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ id: c.id }));
}

const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; id: string }> }): Promise<Metadata> {
  const { lang, id } = await params;
  const d = await collectionDetail(langOf(lang), id);
  if (!d) return {};
  const t = d.c.t[langOf(lang)];
  return { title: `${d.c.name} — ${t.title}`, description: t.text, alternates: alternates(lang, `collections/${id}`), openGraph: { images: [`/collections/${id}.webp`] } };
}

export default function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  return (
    <Suspense fallback={<div className="wrap py-8 sm:py-12"><div className="mt-10 h-[56svh] min-h-[360px] rounded-[var(--radius-lg)] bg-cream lg:h-[680px]" /></div>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  const lang = langOf(raw);
  const d = await collectionDetail(lang, id);
  if (!d) notFound();
  const T = getDict(lang).collections;
  const { c, config, body, front } = d;
  const t = c.t[lang];
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const others = (await collectionCards(lang)).filter((x) => x.id !== c.id).sort((a, b) => Number(b.room === c.room) - Number(a.room === c.room)).slice(0, 3);
  const showFront = config.doors !== "none" || config.sections.some((s) => s.fill.startsWith("drawers"));

  const decor = (label: string, b: Board) => (
    <div className="flex items-center gap-4 py-4">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line" style={{ background: b.color }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {b.image && <img src={b.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">{label}</span>
        <Link href={`/${lang}/catalog/p/${b.sku}`} className="link line-clamp-2 text-[15px]" title={T.decor}>{b.name}</Link>
      </span>
    </div>
  );
  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-6 py-4 text-[15px]">
      <span className="text-muted">{label}</span>
      <span className="tnum text-right">{value}</span>
    </div>
  );

  return (
    <div className="wrap py-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <Link href={`/${lang}/collections`} className="link inline-flex items-center gap-1.5 hover:text-ink"><span className="rotate-180" aria-hidden><Arrow size={14} /></span>{T.back}</Link>
        <span aria-hidden>/</span>
        <span className="text-ink">{T.rooms[c.room]}</span>
      </nav>
      <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12">
        <div className="relative h-[56svh] min-h-[360px] overflow-hidden rounded-[var(--radius-lg)] lg:sticky lg:top-24 lg:h-[680px]" style={{ background: c.ground }}>
          <CollectionView config={config} body={body} front={front} ground={c.ground} margin={1.2} />
        </div>
        <div>
          <h1 className="display text-[clamp(40px,3vw+20px,72px)] leading-none">{c.name}</h1>
          <p className="mt-3 text-xl font-medium">{t.title}</p>
          <p className="mt-4 text-muted">{t.text}</p>
          <ul className="mt-6 grid gap-2">
            {t.points.map((p) => (
              <li key={p} className="flex gap-3 text-[15px]"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-oak-dark" aria-hidden />{p}</li>
            ))}
          </ul>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {row(T.size, `${d.size} mm`)}
            {decor(T.body, body)}
            {showFront && front.sku !== body.sku && decor(T.fronts, front)}
            {config.doors !== "none" || c.handle !== "push" ? row(T.handles, T.handleNames[c.handle]) : null}
            {row(T.lighting, c.lighting ? T.led : T.noLed)}
          </div>
          <div className="mt-8 rounded-[var(--radius-md)] bg-white p-6">
            <p className="text-sm text-muted">{T.price}</p>
            <p className="tnum display mt-1 text-4xl">{d.price === null ? onRequest[lang] : eur.format(Math.round(d.price / 10) * 10)}</p>
            <p className="mt-2 text-sm text-muted">{T.priceNote}</p>
            <Link href={`/${lang}/configurator?preset=${c.id}`} className="btn-primary btn-lg btn-arrow mt-5 w-full !justify-between !whitespace-normal py-1.5 pl-6 text-left leading-tight max-sm:!pl-5">{T.open} <span className="ar" aria-hidden><Arrow /></span></Link>
          </div>
        </div>
      </div>

      <section className="mt-16 sm:mt-24">
        <h2 className="display text-3xl sm:text-4xl">{T.more}</h2>
        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {others.map((o) => (
            <li key={o.id} className="card-link press group relative overflow-hidden rounded-[var(--radius-md)] bg-white">
              <div className="m-2 mb-0 aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/collections/${o.id}.webp`} alt="" width={1200} height={900} loading="lazy" className="zoom h-full w-full object-cover" />
              </div>
              <div className="p-5">
                <h3 className="display text-2xl"><Link href={`/${lang}/collections/${o.id}`} className="after:absolute after:inset-0">{o.name}</Link></h3>
                <p className="mt-1 text-sm text-muted">{o.title}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
