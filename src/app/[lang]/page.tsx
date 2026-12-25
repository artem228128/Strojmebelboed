import type { Metadata } from "next";
import Link from "next/link";
import { alternates } from "@/lib/seo";
import { HomeCatalogSkeleton } from "@/components/catalog/Skeletons";
import { connection } from "next/server";
import { Suspense } from "react";
import { ItemCard } from "@/components/catalog/ItemCard";
import { ItemImage } from "@/components/catalog/ItemImage";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { getItems, sectionsOf } from "@/lib/catalog/source";
import { PresetPreview } from "@/components/PresetPreview";
import { DECORS, decorById } from "@/lib/configurator/catalog";
import { DEFAULT_CONFIG, normalizeConfig, validate } from "@/lib/configurator/engine";
import { demoPrice } from "@/lib/collections.server";
import { onRequest } from "@/lib/pages";
import { Arrow } from "@/components/Arrow";

// The AI demo shows the configuration the assistant builds from the sample request
// (the same text as the input placeholder), priced by the real engine.
// Interior photo by isodeco.nl (clickwall-bruin), stored locally.
const HERO_PHOTO = "/images/hero-living.webp";

const AI_DEMO = normalizeConfig({
  type: "wardrobe",
  width: 2600,
  height: 2500,
  depth: 600,
  sections: [
    { fill: "rod", shelves: 1, drawers: 0 },
    { fill: "drawers_shelves", shelves: 3, drawers: 4 },
    { fill: "rod", shelves: 1, drawers: 0 },
  ],
  doors: "hinged",
  bodyDecor: "white-w980",
  frontDecor: "oak-gladstone",
  handle: "push",
  plinth: true,
  lighting: false,
});

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { alternates: alternates((await params).lang) };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang);
  const h = t.home;
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const mm = new Intl.NumberFormat(lang);
  const demo = await demoPrice(AI_DEMO);
  const price = (v: number | null) => (v === null ? onRequest[lang] : eur.format(v));
  const demoErrors = validate(AI_DEMO).filter((i) => i.level === "error").length;
  const base = await demoPrice(DEFAULT_CONFIG);
  const pathHrefs = [`/${lang}/studio`, `/${lang}/collections`, `/${lang}/configurator`];
  const front = decorById(AI_DEMO.frontDecor);

  return (
    <>
      {/* Hero: dark stage card with the product */}
      <section className="wrap pt-4">
        <div className="relative grid grid-cols-1 overflow-hidden rounded-[var(--radius-lg)] bg-walnut text-white lg:min-h-[min(calc(100svh-140px),760px)] lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center p-6 pt-7 sm:p-10 lg:col-span-6 lg:p-14">
            <h1 className="display enter text-[clamp(34px,3.2vw+20px,68px)]">{h.title}</h1>
            <p className="enter enter-3 mt-4 max-w-md text-[16px] leading-relaxed text-white/65 sm:mt-6 sm:text-[17px]">{h.lead}</p>
            <div className="enter enter-4 mt-7 flex flex-col gap-2.5 sm:mt-9 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link href={`/${lang}/catalog`} className="btn btn-light btn-lg btn-arrow">
                {t.catalog.nav} <span className="ar" aria-hidden><Arrow /></span>
              </Link>
              <Link href={`/${lang}/studio`} className="btn btn-lg border-white/25 text-white hover:border-white">{h.ctaSecondary}</Link>
            </div>
            <ul className="mt-8 flex flex-col gap-2 text-sm text-white/55 sm:mt-12 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {h.facts.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-oak" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="enter enter-3 relative order-first p-2 pb-0 lg:order-none lg:col-span-6 lg:p-3 lg:pl-0">
            <div className="relative h-[min(46svh,420px)] min-h-[280px] overflow-hidden rounded-[22px] sm:h-[min(60svh,520px)] lg:h-full">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_PHOTO}
                alt={h.stageLabel}
                width={847}
                height={1271}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full scale-[1.04] object-cover object-[50%_58%] transition-transform duration-[1600ms] ease-out [animation:hero-in_1.6s_var(--ease)_both]"
              />
              <Link href={`/${lang}/configurator`} className="press group/cta absolute bottom-3 left-3 right-3 flex items-center justify-between gap-4 rounded-2xl bg-white p-2.5 pl-4 text-ink shadow-[0_16px_40px_-18px_rgba(0,0,0,.55)] sm:bottom-4 sm:left-4 sm:right-auto sm:min-w-[300px] sm:p-3 sm:pl-4">
                <span>
                  <span className="block text-sm font-medium">{h.home2.cfgCard}</span>
                  <span className="block text-xs text-muted">{h.facts[0]}</span>
                </span>
                <span className="spin-arrow grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white" aria-hidden><Arrow diagonal /></span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Three ways in: VIYAR-style service cards */}
      <section className="wrap mt-3">
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            { href: `/${lang}/configurator`, title: h.home2.cfgCard, text: h.paths[2].title },
            { href: `/${lang}/collections`, title: h.home2.collCard, text: h.paths[1].title },
            { href: `/${lang}/studio`, title: h.home2.studioCard, text: h.paths[0].title },
          ].map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="card-link press group flex h-full items-center justify-between gap-4 rounded-[var(--radius-md)] bg-white p-5">
                <span>
                  <span className="block text-lg font-medium tracking-tight">{c.title}</span>
                  <span className="mt-0.5 block text-sm text-muted">{c.text}</span>
                </span>
                <span className="spin-arrow grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper transition-colors duration-200 group-hover:bg-ink group-hover:text-white" aria-hidden><Arrow diagonal /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Catalogue: sections + products in stock */}
      <Suspense fallback={<HomeCatalogSkeleton />}>
        <CatalogBlocks lang={lang} />
      </Suspense>

      {/* Three paths */}
      <section className="section">
        <div className="wrap">
          <h2 className="display h2 max-w-2xl">{h.pathsTitle}</h2>
          <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-3">
            {h.paths.map((p, i) => (
              <Link key={p.title} href={pathHrefs[i]} className="card-link press group flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-white">
                <div className="relative m-2 aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)] bg-cream">
                  <div className="zoom absolute inset-0">
                  {i === 0 && <PlanSketch />}
                  {i === 1 && <PresetPreview preset="sideboard" ground="#ecebe7" margin={1.15} />}
                  {i === 2 && (
                    <ConfigFragment
                      rows={[
                        [t.cfg.width, DEFAULT_CONFIG.width, 4000],
                        [t.cfg.height, DEFAULT_CONFIG.height, 2800],
                        [t.cfg.depth, DEFAULT_CONFIG.depth, 700],
                      ]}
                      mm={mm}
                      unit={t.cfg.mm}
                      priceLabel={t.cfg.total}
                      price={price(base)}
                    />
                  )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6 pt-4">
                  <h3 className="text-xl font-medium tracking-tight">{p.title}</h3>
                  <p className="mt-2 flex-1 text-muted">{p.text}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
                    {p.cta} <span className="arrow" aria-hidden><Arrow /></span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AI: the real assistant flow */}
      <section className="wrap">
        <div className="grid grid-cols-1 items-center gap-10 rounded-[var(--radius-lg)] bg-walnut p-5 py-8 text-on-walnut sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
          <div className="lg:col-span-5">
            <h2 className="display h2">{h.aiTitle}</h2>
            <p className="mt-6 text-lg leading-relaxed text-on-walnut-muted">{h.aiText}</p>
            <Link href={`/${lang}/configurator`} className="btn btn-light btn-lg btn-arrow mt-9">
              {h.ctaPrimary} <span className="ar" aria-hidden><Arrow /></span>
            </Link>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <div className="rounded-[var(--radius-md)] border border-white/10 bg-walnut-2 p-3 shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)] sm:p-7">
              <div className="flex items-center gap-2 text-xs text-on-walnut-muted">
                <span className="h-2 w-2 rounded-full bg-oak" aria-hidden />
                {t.ai.title}
              </div>
              <p className="mt-4 rounded-[var(--radius-sm)] bg-white/[.06] p-4 text-[15px] leading-relaxed">{t.ai.describePh}</p>
              <div className="mt-4 rounded-[var(--radius-sm)] bg-paper p-5 text-ink">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{t.cfg.presets.wardrobe}</p>
                    <p className="tnum mt-1 text-sm text-muted">
                      {mm.format(AI_DEMO.width)} × {mm.format(AI_DEMO.height)} × {mm.format(AI_DEMO.depth)} {t.cfg.mm}
                    </p>
                  </div>
                  <span className="swatch h-11 w-11 shrink-0 rounded-[var(--radius-sm)] border border-black/10" style={{ ["--c" as string]: front.color }} aria-hidden />
                </div>
                <ul className="mt-4 flex flex-wrap gap-2 text-xs">
                  {[
                    `${AI_DEMO.sections.length} × ${t.cfg.section.toLowerCase()}`,
                    t.cfg.fills.rod,
                    t.cfg.fills.drawers_shelves,
                    t.cfg.doorTypes.hinged,
                    t.cfg.handles.push,
                    front.name,
                  ].map((c) => (
                    <li key={c} className="rounded-full border border-line bg-white px-3 py-1.5">{c}</li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-line pt-4">
                  <p className="flex items-center gap-2 text-sm text-ok">
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
                    {demoErrors === 0 ? h.aiChecks : t.cfg.title}
                  </p>
                  <div className="text-right">
                    <p className="text-xs text-muted">{h.aiPrice}</p>
                    <p className="tnum text-3xl font-semibold tracking-tight">{price(demo)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Decors */}
      <section className="section">
        <div className="wrap grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="display h2">{h.decorsTitle}</h2>
            <p className="lead mt-6">{h.decorsText}</p>
            <Link href={`/${lang}/configurator`} className="btn btn-ghost btn-arrow mt-8">
              {h.decorsCta} <span className="ar" aria-hidden><Arrow /></span>
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
            {DECORS.map((d) => (
              <li key={d.id}>
                <span
                  className="swatch block aspect-[4/3] rounded-[var(--radius-md)]"
                  data-plain={/^(U|W|MDF)/.test(d.supplierCode) ? "" : undefined}
                  style={{ ["--c" as string]: d.color }}
                  aria-hidden
                />
                <p className="mt-3 text-sm font-medium">{d.name}</p>
                <p className="tnum text-xs uppercase tracking-wider text-muted">{d.supplierCode}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Values */}
      <section className="section !pt-0">
        <div className="wrap">
          <h2 className="display h2">{h.valuesTitle}</h2>
          <div className="mt-10 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {h.values.map((v) => (
              <div key={v.title} className="border-t border-ink/15 py-6 sm:py-8">
                <h3 className="text-2xl font-medium tracking-tight">{v.title}</h3>
                <p className="mt-3 max-w-[34ch] text-muted">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="section !pt-0">
        <div className="wrap">
          <h2 className="display h2">{h.processTitle}</h2>
          <ol className="relative mt-10 grid grid-cols-1 gap-6 rounded-[var(--radius-lg)] bg-white p-6 sm:p-8 lg:mt-14 lg:grid-cols-6 lg:gap-4 lg:p-10">
            {/* the line that joins the steps: down the left on phones, across on desktop */}
            <span className="absolute bottom-11 left-[43px] top-11 w-px bg-line sm:left-[51px] lg:bottom-auto lg:left-[60px] lg:right-[calc(20px_+_(100%_-_160px)/6)] lg:top-[59px] lg:h-px lg:w-auto" aria-hidden />
            {h.process.map((p, i) => (
              <li key={p} className="relative flex items-center gap-4 lg:flex-col lg:items-start lg:gap-5">
                <span className={`tnum grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold ring-[6px] ring-white ${i === 0 ? "bg-ink text-white" : "border border-line bg-paper text-ink"}`}>{i + 1}</span>
                <p className="font-medium leading-snug lg:pr-2">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Close */}
      <section className="wrap pb-6">
        <div className="rounded-[var(--radius-lg)] bg-walnut px-6 py-12 text-on-walnut sm:px-10 sm:py-16 lg:px-14 lg:py-24">
          <h2 className="display max-w-4xl text-[clamp(44px,5.6vw,96px)]">{h.finalTitle}</h2>
          <div className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-lg text-on-walnut-muted">{h.finalText}</p>
            <div className="flex flex-wrap gap-3">
              <Link href={`/${lang}/configurator`} className="btn btn-light btn-lg btn-arrow">
                {h.ctaPrimary} <span className="ar" aria-hidden><Arrow /></span>
              </Link>
              <Link href={`/${lang}/studio`} className="btn btn-lg border-white/25 text-white hover:border-white">
                {h.ctaSecondary}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function PlanSketch() {
  // A still floor-plan drawing: a bedroom with the wardrobe niche marked in oak.
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
      <g fill="none" stroke="#111" strokeWidth="3">
        <path d="M60 50 H340 V250 H210 M170 250 H60 Z" />
      </g>
      <path d="M170 250 A40 40 0 0 1 210 210" fill="none" stroke="#111" strokeWidth="1" strokeDasharray="3 3" />
      <rect x="66" y="56" width="268" height="44" fill="#b0814f" fillOpacity=".18" stroke="#b0814f" strokeWidth="1.5" />
      <g stroke="#b0814f" strokeWidth="1">
        <path d="M155 56 V100 M245 56 V100" />
      </g>
      <rect x="150" y="150" width="100" height="70" rx="4" fill="#fff" stroke="#6b6256" strokeWidth="1" />
      <g fill="#6b6256" fontFamily="var(--font-inter), sans-serif" fontSize="11">
        <path d="M66 36 H334 M66 31 V41 M334 31 V41" stroke="#6b6256" strokeWidth="1" />
        <text x="200" y="30" textAnchor="middle">2600</text>
        <path d="M352 56 V100 M347 56 H357 M347 100 H357" stroke="#6b6256" strokeWidth="1" />
        <text x="362" y="82">600</text>
      </g>
    </svg>
  );
}

function ConfigFragment({ rows, mm, unit, priceLabel, price }: { rows: [string, number, number][]; mm: Intl.NumberFormat; unit: string; priceLabel: string; price: string }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-4 p-6 pt-12" aria-hidden>
      {rows.map(([label, value, max]) => (
        <div key={label}>
          <div className="flex justify-between text-xs">
            <span className="uppercase tracking-wider text-muted">{label}</span>
            <span className="tnum font-medium">
              {mm.format(value)} {unit}
            </span>
          </div>
          <div className="relative mt-2 h-1 rounded-full bg-line">
            <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${(value / max) * 100}%` }} />
            <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-white" style={{ left: `${(value / max) * 100}%` }} />
          </div>
        </div>
      ))}
      <div className="mt-1 flex items-end justify-between border-t border-line pt-3">
        <span className="text-xs text-muted">{priceLabel}</span>
        <span className="tnum text-2xl font-semibold tracking-tight">{price}</span>
      </div>
    </div>
  );
}

async function CatalogBlocks({ lang }: { lang: Locale }) {
  await connection();
  const t = getDict(lang);
  const h = t.home.home2;
  const { items } = await getItems(lang, t.catalog);
  const sections = sectionsOf(items).sort((a, b) => b.count - a.count).slice(0, 6);
  // One product per subcategory first, so the strip shows the range rather than eight variants of one item.
  const pool = [...items].filter((i) => i.inStock && i.images.length).sort((a, b) => b.popularity - a.popularity);
  const seen = new Set<string>();
  const popular = [...pool.filter((i) => { const k = i.sub?.id ?? i.section.id; if (seen.has(k)) return false; seen.add(k); return true; }), ...pool].filter((v, i, a) => a.indexOf(v) === i).slice(0, 8);
  const num = new Intl.NumberFormat(lang);
  if (!sections.length) return null;
  return (
    <>
      <section className="section">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="display h2">{h.catalogTitle}</h2>
              <p className="lead mt-4">{h.catalogText}</p>
            </div>
            <Link href={`/${lang}/catalog`} className="btn btn-ghost btn-arrow">
              {h.seeAll} <span className="ar" aria-hidden><Arrow /></span>
            </Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {sections.map((s) => (
              <li key={s.id} className="card-link group relative overflow-hidden rounded-[var(--radius-md)] bg-white p-2">
                {s.sample ? <ItemImage item={s.sample} className="aspect-square rounded-[var(--radius-sm)]" /> : <div className="aspect-square rounded-[var(--radius-sm)] bg-cream" />}
                <div className="px-2 pb-2 pt-3">
                  <h3 className="line-clamp-2 text-[15px] font-medium leading-snug">
                    <Link href={`/${lang}/catalog/${s.id}`} className="after:absolute after:inset-0">{s.name}</Link>
                  </h3>
                  <p className="tnum mt-1 text-xs text-muted">{t.catalog.count.replace("{n}", num.format(s.count))}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {popular.length > 0 && (
        <section className="section !pt-0">
          <div className="wrap">
            <div className="flex items-end justify-between gap-4">
              <h2 className="display h2">{h.popularTitle}</h2>
              <Link href={`/${lang}/catalog/all?stock=1`} className="btn btn-ghost shrink-0 !px-4" aria-label={h.seeAll}>
                <span className="hidden sm:inline">{h.seeAll}</span> <Arrow />
              </Link>
            </div>
            <ul className="no-scrollbar -mx-5 -mb-8 mt-6 grid snap-x snap-mandatory scroll-px-5 auto-cols-[minmax(200px,62%)] grid-flow-col gap-3 sm:auto-cols-[minmax(220px,1fr)] sm:gap-4 overflow-x-auto px-5 pb-10 pt-2 sm:mx-0 sm:px-0 lg:auto-cols-[calc((100%-3*16px)/4)]">
              {popular.map((it) => (
                <ItemCard key={it.sku} it={it} lang={lang} t={t.catalog} />
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
