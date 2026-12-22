import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FilterPanel, type FilterData } from "@/components/catalog/FilterPanel";
import { ItemCard } from "@/components/catalog/ItemCard";
import { PendingArea, PendingLink, PendingProvider } from "@/components/catalog/Pending";
import { CardSkeleton, ListingSkeleton } from "@/components/catalog/Skeletons";
import { ScrollToCurrent } from "@/components/catalog/ScrollToCurrent";
import { SortSelect } from "@/components/catalog/SortSelect";
import { Arrow } from "@/components/Arrow";
import { LOCALES, getDict, isLocale, type Locale } from "@/i18n/dict";
import { facetSkip } from "@/lib/catalog/i18n";
import { SORTS, SPEC_SEP, getItems, parseQuery, runQuery, sectionsOf, type Query } from "@/lib/catalog/source";

type SP = Promise<Record<string, string | string[] | undefined>>;

// One placeholder per language so the page shell prerenders; real pages render on request.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang, section: "all" }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; section: string }> }): Promise<Metadata> {
  const { lang, section } = await params;
  // Filters, sorting and pages all point to the section itself.
  return { title: getDict(lang).catalog.title, alternates: alternates(lang, `catalog/${section}`) };
}

export default function Page({ params, searchParams }: { params: Promise<{ lang: string; section: string }>; searchParams: SP }) {
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<ListingSkeleton />}>
        <Body params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Patch = Partial<Record<"sub" | "brand" | "stock" | "q" | "sort" | "page" | "min" | "max", string | null>> & { f?: string[] };

function href(base: string, q: Query, patch: Patch) {
  const p = new URLSearchParams();
  const cur: Record<string, string> = {
    sub: q.sub ?? "",
    brand: q.brands.join(","),
    stock: q.stock ? "1" : "",
    min: q.min === undefined ? "" : String(q.min),
    max: q.max === undefined ? "" : String(q.max),
    q: q.q,
    sort: q.sort === "popular" ? "" : q.sort,
    page: q.page > 1 ? String(q.page) : "",
  };
  const { f, ...rest } = patch;
  for (const [k, v] of Object.entries({ ...cur, ...rest })) if (v) p.set(k, v);
  for (const x of f ?? specParams(q.specs)) p.append("f", x);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

const specParams = (specs: Record<string, string[]>) => Object.entries(specs).flatMap(([k, vs]) => vs.map((v) => `${k}${SPEC_SEP}${v}`));

async function Body({ params, searchParams }: { params: Promise<{ lang: string; section: string }>; searchParams: SP }) {
  const { lang: raw, section } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  const { items } = await getItems(lang, t);
  const sections = sectionsOf(items);
  const sec = section === "all" ? null : sections.find((s) => s.id === section);
  if (section !== "all" && !sec) notFound();
  const query = parseQuery(await searchParams, sec?.id);
  const res = runQuery(items, query, lang, await facetSkip(lang));
  const base = `/${lang}/catalog/${section}`;
  const num = new Intl.NumberFormat(lang);
  const title = sec ? sec.name : t.all;
  const subs = sec ? sec.subs : sections.map((s) => ({ id: s.id, name: s.name, count: s.count }));
  const specCount = Object.values(query.specs).reduce((n, v) => n + v.length, 0);
  const hasPrice = query.min !== undefined || query.max !== undefined;
  const active = !!(query.sub || query.brands.length || query.stock || query.q || specCount || hasPrice);
  const activeCount = (query.sub ? 1 : 0) + (query.stock ? 1 : 0) + query.brands.length + specCount + (hasPrice ? 1 : 0);

  const categories = [{ id: "", name: t.all, count: sec ? sec.count : items.length }, ...subs].map((c) => ({
    key: c.id || "all",
    label: c.name,
    count: c.count,
    on: sec ? (query.sub ?? "") === c.id : c.id === "",
    href: sec ? href(base, query, { sub: c.id || null, brand: null, page: null, f: [] }) : c.id ? `/${lang}/catalog/${c.id}` : base,
  }));
  const brandLinks = res.brands.map((b) => {
    const on = query.brands.includes(b.name);
    const next = on ? query.brands.filter((x) => x !== b.name) : [...query.brands, b.name];
    return { key: b.name, label: b.name, count: b.count, on, href: href(base, query, { brand: next.join(",") || null, page: null }) };
  });
  const facetLinks = res.facets.map((f, i) => {
    const chosen = query.specs[f.key] ?? [];
    return {
      key: f.key,
      title: f.key,
      open: i < 3 || chosen.length > 0,
      links: f.values.map((v) => {
        const on = chosen.includes(v.value);
        const next = { ...query.specs, [f.key]: on ? chosen.filter((x) => x !== v.value) : [...chosen, v.value] };
        return { key: `${f.key}${SPEC_SEP}${v.value}`, label: v.value, count: v.count, on, href: href(base, query, { page: null, f: specParams(next) }) };
      }),
    };
  });
  const subName = query.sub ? subs.find((x) => x.id === query.sub)?.name : null;
  const filters: FilterData = {
    categories,
    brands: brandLinks,
    stock: { on: query.stock, href: href(base, query, { stock: query.stock ? null : "1", page: null }) },
    price: sec ? { base: href(base, query, { min: null, max: null, page: null }), min: query.min, max: query.max, floor: res.priceRange.min, ceil: res.priceRange.max } : null,
    facets: facetLinks,
    applied: [
      ...(subName ? [{ key: "sub", label: subName, on: true, href: href(base, query, { sub: null, brand: null, page: null }) }] : []),
      ...brandLinks.filter((b) => b.on),
      ...(hasPrice ? [{ key: "price", label: `€ ${query.min ?? res.priceRange.min} – ${query.max ?? res.priceRange.max}`, on: true, href: href(base, query, { min: null, max: null, page: null }) }] : []),
      ...facetLinks.flatMap((f) => f.links.filter((l) => l.on)),
      ...(query.stock ? [{ key: "stock", label: t.onlyInStock, on: true, href: href(base, query, { stock: null, page: null }) }] : []),
    ],
    resetHref: active ? base : null,
  };

  return (
    <PendingProvider>
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={`/${lang}/catalog`} className="link hover:text-ink">{t.nav}</Link>
        <span className="mx-2" aria-hidden>/</span>
        <span className="text-ink">{title}</span>
      </nav>
      <h1 className="display mt-4 flex items-start gap-2 text-[clamp(40px,4vw+12px,88px)]">
        {title}
        <sup className="tnum mt-3 text-sm font-normal tracking-normal text-muted">{num.format(sec ? sec.count : items.length)}</sup>
      </h1>
      <ScrollToCurrent label={t.category} className="cat-row no-scrollbar relative -mx-5 mt-5 flex gap-1.5 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        <Link href={`/${lang}/catalog/all`} className="chip" aria-current={section === "all" ? "true" : undefined}>{t.all} <span className="n">{num.format(items.length)}</span></Link>
        {sections.map((s) => (
          <Link key={s.id} href={`/${lang}/catalog/${s.id}`} className="chip" aria-current={s.id === sec?.id ? "true" : undefined}>
            {s.name} <span className="n">{num.format(s.count)}</span>
          </Link>
        ))}
      </ScrollToCurrent>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-12 lg:gap-10">
        <aside className="thin-scroll hidden h-fit overflow-y-auto overscroll-contain rounded-[var(--radius-md)] bg-white lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:col-span-3 lg:block">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
            <p className="flex items-center gap-2 text-lg font-medium tracking-tight">
              {t.filters}
              {activeCount > 0 && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-oak px-1.5 text-[11px] font-semibold text-white">{activeCount}</span>}
            </p>
            {filters.resetHref && <PendingLink href={filters.resetHref} className="link shrink-0 whitespace-nowrap text-sm text-muted hover:text-ink">{t.reset}</PendingLink>}
          </div>
          <div className="no-scrollbar max-h-[calc(100dvh-10rem)] overflow-y-auto overscroll-contain">
            <FilterPanel data={filters} t={t} lang={lang} />
          </div>
        </aside>
        <details className="group overflow-hidden rounded-[var(--radius-md)] bg-white lg:hidden">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-paper" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
              </span>
              {t.filters}
              {activeCount > 0 && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-oak px-1.5 text-[11px] font-semibold text-white">{activeCount}</span>}
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-full transition-colors group-open:bg-paper" aria-hidden>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="transition-transform duration-200 group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
            </span>
          </summary>
          <div className="border-t border-line pt-3">
            <FilterPanel data={filters} t={t} lang={lang} resetButton />
          </div>
        </details>

        <div id="listing-top" className="min-w-0 scroll-mt-24 lg:col-span-9">
          <div className="flex flex-wrap items-center gap-3">
            <form action={base} className="flex min-w-0 flex-1 gap-2 rounded-full border border-line bg-white p-1.5 transition-[border-color,box-shadow] duration-200 focus-within:border-ink focus-within:shadow-[0_0_0_4px_rgb(15_15_15/.08)]" role="search">
              {query.sub && <input type="hidden" name="sub" value={query.sub} />}
              <label htmlFor="list-q" className="sr-only">{t.searchLabel}</label>
              <input id="list-q" name="q" type="search" defaultValue={query.q} placeholder={t.search} autoComplete="off" className="min-w-0 flex-1 bg-transparent pl-4 text-[15px] focus:outline-none focus-visible:outline-none" />
              <button type="submit" className="btn-primary">{t.searchLabel}</button>
            </form>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="tnum text-sm text-muted">{t.count.replace("{n}", num.format(res.total))}</p>
            <SortSelect label={t.sort} value={query.sort} options={SORTS.map((s) => ({ value: s, label: t.sorts[s] }))} />
          </div>
          <PendingArea
            skeleton={
              <ul className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4" aria-hidden>
                {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
              </ul>
            }
          >
            {res.total === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-5 rounded-[var(--radius-md)] bg-white px-6 py-14 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-paper text-muted" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
                </span>
                <p className="max-w-sm text-muted">{t.empty}</p>
                {filters.resetHref && <PendingLink href={filters.resetHref} className="btn-ghost">{t.reset}</PendingLink>}
              </div>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
                {res.items.map((it) => (
                  <ItemCard key={it.sku} it={it} lang={lang} t={t} />
                ))}
              </ul>
            )}
            {res.pages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                {res.page > 1 && <PendingLink toTop href={href(base, query, { page: String(res.page - 1) })} className="btn-ghost !h-11 !w-11 !p-0" aria-label="Previous"><span className="rotate-180"><Arrow /></span></PendingLink>}
                {pageList(res.page, res.pages).map((p, i) =>
                  p === 0 ? (
                    <span key={`gap${i}`} className="px-1 text-muted">…</span>
                  ) : (
                    <PendingLink toTop key={p} href={href(base, query, { page: p > 1 ? String(p) : null })} aria-current={p === res.page ? "page" : undefined} className={`tnum grid h-11 min-w-11 place-items-center rounded-full border px-3 text-sm transition-[border-color,transform] duration-150 active:scale-95 ${p === res.page ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}>
                      {p}
                    </PendingLink>
                  ),
                )}
                {res.page < res.pages && <PendingLink toTop href={href(base, query, { page: String(res.page + 1) })} className="btn-ghost !h-11 !w-11 !p-0" aria-label="Next"><Arrow /></PendingLink>}
              </nav>
            )}
          </PendingArea>
        </div>
      </div>
    </PendingProvider>
  );
}

function pageList(cur: number, total: number) {
  const set = new Set([1, total, cur - 1, cur, cur + 1].filter((p) => p >= 1 && p <= total));
  const out: number[] = [];
  [...set].sort((a, b) => a - b).forEach((p, i, arr) => {
    if (i && p - arr[i - 1] > 1) out.push(0);
    out.push(p);
  });
  return out;
}
