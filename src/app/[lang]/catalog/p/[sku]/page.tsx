import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import Link from "next/link";
import { ProductSkeleton } from "@/components/catalog/Skeletons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ItemCard } from "@/components/catalog/ItemCard";
import { AddToCart } from "@/components/catalog/AddToCart";
import { Gallery } from "@/components/catalog/Gallery";
import { ItemImage, snapshot } from "@/components/catalog/ItemImage";
import { ProductBuy } from "@/components/catalog/ProductBuy";
import { Arrow } from "@/components/Arrow";
import { LOCALES, getDict, isLocale, type Locale } from "@/i18n/dict";
import { getItems } from "@/lib/catalog/source";

type P = Promise<{ lang: string; sku: string }>;

// One placeholder per language so the page shell prerenders; real pages render on request.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang, sku: "0" }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { lang: raw, sku } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  const { items } = await getItems(lang, t);
  return { title: items.find((x) => x.sku === sku)?.name ?? t.title, alternates: alternates(lang, `catalog/p/${encodeURIComponent(sku)}`) };
}

export default function Page({ params }: { params: P }) {
  return (
    <div className="wrap pb-28 pt-6 lg:py-14">
      <Suspense fallback={<ProductSkeleton />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: P }) {
  const { lang: raw, sku } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  const { items } = await getItems(lang, t);
  const it = items.find((x) => x.sku === sku);
  if (!it) notFound();
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  const area = Number(it.specs.find(([k]) => /площа|area|oppervlak|superficie|площадь/i.test(k))?.[1]?.replace(",", "."));
  const related = items.filter((x) => x.sku !== it.sku && (it.sub ? x.sub?.id === it.sub.id : x.section.id === it.section.id)).slice(0, 4);

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-x-2 text-sm text-muted">
        <Link href={`/${lang}/catalog`} className="link hover:text-ink">{t.nav}</Link>
        <span aria-hidden>/</span>
        <Link href={`/${lang}/catalog/${it.section.id}`} className="link hover:text-ink">{it.section.name}</Link>
        {it.sub && (
          <>
            <span aria-hidden>/</span>
            <Link href={`/${lang}/catalog/${it.section.id}?sub=${it.sub.id}`} className="link hover:text-ink">{it.sub.name}</Link>
          </>
        )}
      </nav>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
          {it.images.length ? (
            <Gallery images={it.images.slice(0, 12)} alt={it.name} />
          ) : (
            <ItemImage item={it} eager className="aspect-square rounded-[var(--radius-md)]" />
          )}
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <p className="tnum text-sm text-muted">{t.specs.code} {it.sku}{it.brand && ` · ${it.brand}`}</p>
          <h1 className="display mt-3 text-[clamp(28px,1.6vw+18px,44px)] leading-[1.05]">{it.name}</h1>
          <p className={`mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium ${it.inStock ? "text-ok" : "text-muted"}`}>
            <span className={`h-2 w-2 rounded-full ${it.inStock ? "bg-ok" : "bg-muted/60"}`} aria-hidden />
            {it.inStock ? t.inStock : t.onOrder}
          </p>
          <div className="mt-6 rounded-[var(--radius-md)] bg-white p-5 sm:mt-8 sm:p-6">
            <p className="tnum">
              <span className="text-4xl font-semibold tracking-tight">{it.price === 0 ? t.free : eur.format(it.price)}</span>
              {it.price > 0 && <span className="text-muted"> / {it.unit} · {t.incl}</span>}
            </p>
            {area > 0 && <p className="tnum mt-1 text-sm text-muted">≈ {eur.format(it.price / area)} {t.perM2}</p>}
            <ProductBuy item={snapshot(it)} t={t} />
            {it.decorId && (
              <Link href={`/${lang}/configurator?decor=${it.decorId}`} className="btn-ghost btn-lg mt-3 w-full">
                {t.useInCfg} <span className="arrow" aria-hidden><Arrow /></span>
              </Link>
            )}
            <p className="mt-5 flex items-start gap-3 border-t border-line pt-4 text-sm text-muted">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="mt-px shrink-0 text-ink" aria-hidden><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></svg>
              {t.pickup}
            </p>
          </div>
          {it.specs.length > 0 && (
            <>
              <h2 className="mt-10 text-xl font-medium tracking-tight lg:mt-12">{t.specsTitle}</h2>
              <dl className="mt-4 divide-y divide-line border-y border-line text-[15px]">
                {it.specs.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="tnum text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      </div>

      {/* Mobile buy bar */}
      <div className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between gap-3 rounded-full bg-walnut p-1.5 pl-5 text-white shadow-[0_18px_40px_-16px_rgba(0,0,0,.6)] lg:hidden">
        <p className="tnum min-w-0 truncate">
          <span className="text-lg font-semibold">{it.price === 0 ? t.free : eur.format(it.price)}</span>
          {it.price > 0 && <span className="text-xs text-white/60"> / {it.unit}</span>}
        </p>
        <div className="shrink-0 [&_button]:!min-h-11 [&_button]:!bg-white [&_button]:!px-5 [&_button]:!text-ink">
          <AddToCart item={snapshot(it)} label={t.add} added={t.added} />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14 lg:mt-20">
          <h2 className="display h2">{t.related}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            {related.map((r) => (
              <ItemCard key={r.sku} it={r} lang={lang} t={t} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
