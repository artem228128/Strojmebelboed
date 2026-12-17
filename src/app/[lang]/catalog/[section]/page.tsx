import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ItemCard } from "@/components/catalog/ItemCard";
import { PendingArea, PendingLink, PendingProvider } from "@/components/catalog/Pending";
import { CardSkeleton, ListingSkeleton } from "@/components/catalog/Skeletons";
import { SortSelect } from "@/components/catalog/SortSelect";
import { LOCALES, getDict, isLocale, type Locale } from "@/i18n/dict";
import { SORTS, getItems, parseQuery, runQuery, sectionsOf, type Query } from "@/lib/catalog/source";

type SP = Promise<Record<string, string | string[] | undefined>>;

// One placeholder per language so the page shell prerenders; real pages render on request.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang, section: "all" }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; section: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).catalog.title };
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

function href(base: string, q: Query, patch: Partial<Record<"sub" | "brand" | "stock" | "q" | "sort" | "page", string | null>>) {
  const p = new URLSearchParams();
  const cur: Record<string, string> = { sub: q.sub ?? "", brand: q.brands.join(","), stock: q.stock ? "1" : "", q: q.q, sort: q.sort === "popular" ? "" : q.sort, page: q.page > 1 ? String(q.page) : "" };
  for (const [k, v] of Object.entries({ ...cur, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

async function Body({ params, searchParams }: { params: Promise<{ lang: string; section: string }>; searchParams: SP }) {
  const { lang: raw, section } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).catalog;
  const { items } = await getItems(lang, t);
  const sections = sectionsOf(items);
  const sec = section === "all" ? null : sections.find((s) => s.id === section);
  if (section !== "all" && !sec) notFound();
  const query = parseQuery(await searchParams, sec?.id);
  const res = runQuery(items, query, lang);
  const base = `/${lang}/catalog/${section}`;
  const num = new Intl.NumberFormat(lang);
  const title = sec ? sec.name : t.all;
  const subs = sec ? sec.subs : sections.map((s) => ({ id: s.id, name: s.name, count: s.count }));
  const active = !!(query.sub || query.brands.length || query.stock || query.q);
  const activeCount = (query.sub ? 1 : 0) + (query.stock ? 1 : 0) + query.brands.length;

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
      <nav aria-label={t.category} className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={`/${lang}/catalog/all`} className="chip" aria-current={section === "all" ? "true" : undefined}>{t.all} <span className="n">{num.format(items.length)}</span></Link>
        {sections.map((s) => (
          <Link key={s.id} href={`/${lang}/catalog/${s.id}`} className="chip" aria-current={s.id === sec?.id ? "true" : undefined}>
            {s.name} <span className="n">{num.format(s.count)}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-12 lg:gap-10">
        <aside className="hidden h-fit rounded-[var(--radius-md)] bg-white p-5 lg:col-span-3 lg:block">
          <p className="text-lg font-medium">{t.filters}</p>
          <div className="mt-4 space-y-8">
            <div>
              <p className="label">{t.category}</p>
              <ul className="mt-2 max-h-[420px] space-y-0.5 overflow-y-auto overscroll-contain pr-1 text-[15px]">
                {[{ id: "", name: t.all, count: sec ? sec.count : items.length }, ...subs].map((s) => {
                  const on = sec ? (query.sub ?? "") === s.id : s.id === "";
                  const to = sec ? href(base, query, { sub: s.id || null, brand: null, page: null }) : s.id ? `/${lang}/catalog/${s.id}` : base;
                  return (
                    <li key={s.id || "all"}>
                      <PendingLink href={to} aria-current={on ? "true" : undefined} className={`flex justify-between gap-3 rounded-[10px] px-2.5 py-2 transition-colors ${on ? "bg-paper font-medium" : "hover:bg-paper"}`}>
                        <span className="min-w-0">{s.name}</span>
                        <span className="tnum shrink-0 text-sm text-muted">{num.format(s.count)}</span>
                      </PendingLink>
                    </li>
                  );
                })}
              </ul>
            </div>
            {res.brands.length > 1 && (
              <div>
                <p className="label">{t.brand}</p>
                <ul className="mt-2 max-h-[320px] space-y-0.5 overflow-y-auto overscroll-contain pr-1 text-[15px]">
                  {res.brands.map((b) => {
                    const on = query.brands.includes(b.name);
                    const next = on ? query.brands.filter((x) => x !== b.name) : [...query.brands, b.name];
                    return (
                      <li key={b.name}>
                        <PendingLink href={href(base, query, { brand: next.join(",") || null, page: null })} aria-current={on ? "true" : undefined} className="flex min-h-9 items-center gap-3">
                          <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border ${on ? "border-ink bg-ink text-paper" : "border-ink/30 bg-white"}`} aria-hidden>
                            {on && <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}
                          </span>
                          <span className="min-w-0 flex-1">{b.name}</span>
                          <span className="tnum text-sm text-muted">{num.format(b.count)}</span>
                        </PendingLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <PendingLink href={href(base, query, { stock: query.stock ? null : "1", page: null })} className="flex items-center gap-3 text-[15px]" aria-current={query.stock ? "true" : undefined}>
              <span className={`grid h-4 w-4 place-items-center rounded-[3px] border ${query.stock ? "border-ink bg-ink text-paper" : "border-ink/30 bg-white"}`} aria-hidden>
                {query.stock && <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}
              </span>
              {t.onlyInStock}
            </PendingLink>
            {active && <PendingLink href={base} className="btn-ghost w-full">{t.reset}</PendingLink>}
          </div>
        </aside>
        <details className="group rounded-[var(--radius-md)] bg-white px-5 py-4 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium">
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M4 6h16M7 12h10M10 18h4" /></svg>
              {t.filters}
              {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11px] text-white">{activeCount}</span>}
            </span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-180" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
          </summary>
          <div className="mt-4 space-y-8">
            <div>
              <p className="label">{t.category}</p>
              <ul className="mt-2 max-h-[420px] space-y-0.5 overflow-y-auto overscroll-contain pr-1 text-[15px]">
                {[{ id: "", name: t.all, count: sec ? sec.count : items.length }, ...subs].map((s) => {
                  const on = sec ? (query.sub ?? "") === s.id : s.id === "";
                  const to = sec ? href(base, query, { sub: s.id || null, brand: null, page: null }) : s.id ? `/${lang}/catalog/${s.id}` : base;
                  return (
                    <li key={s.id || "all"}>
                      <PendingLink href={to} aria-current={on ? "true" : undefined} className={`flex justify-between gap-3 rounded-[10px] px-2.5 py-2 transition-colors ${on ? "bg-paper font-medium" : "hover:bg-paper"}`}>
                        <span className="min-w-0">{s.name}</span>
                        <span className="tnum shrink-0 text-sm text-muted">{num.format(s.count)}</span>
                      </PendingLink>
                    </li>
                  );
                })}
              </ul>
            </div>
            {res.brands.length > 1 && (
              <div>
                <p className="label">{t.brand}</p>
                <ul className="mt-2 max-h-[320px] space-y-0.5 overflow-y-auto overscroll-contain pr-1 text-[15px]">
                  {res.brands.map((b) => {
                    const on = query.brands.includes(b.name);
                    const next = on ? query.brands.filter((x) => x !== b.name) : [...query.brands, b.name];
                    return (
                      <li key={b.name}>
                        <PendingLink href={href(base, query, { brand: next.join(",") || null, page: null })} aria-current={on ? "true" : undefined} className="flex min-h-9 items-center gap-3">
                          <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border ${on ? "border-ink bg-ink text-paper" : "border-ink/30 bg-white"}`} aria-hidden>
                            {on && <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}
                          </span>
                          <span className="min-w-0 flex-1">{b.name}</span>
                          <span className="tnum text-sm text-muted">{num.format(b.count)}</span>
                        </PendingLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <PendingLink href={href(base, query, { stock: query.stock ? null : "1", page: null })} className="flex items-center gap-3 text-[15px]" aria-current={query.stock ? "true" : undefined}>
              <span className={`grid h-4 w-4 place-items-center rounded-[3px] border ${query.stock ? "border-ink bg-ink text-paper" : "border-ink/30 bg-white"}`} aria-hidden>
                {query.stock && <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}
              </span>
              {t.onlyInStock}
            </PendingLink>
            {active && <PendingLink href={base} className="btn-ghost w-full">{t.reset}</PendingLink>}
          </div>
        </details>

        <div id="listing-top" className="min-w-0 scroll-mt-24 lg:col-span-9">
          <div className="flex flex-wrap items-center gap-3">
            <form action={base} className="flex min-w-0 basis-full gap-2 sm:basis-auto sm:flex-1" role="search">
              {query.sub && <input type="hidden" name="sub" value={query.sub} />}
              <label htmlFor="list-q" className="sr-only">{t.searchLabel}</label>
              <input id="list-q" name="q" type="search" defaultValue={query.q} placeholder={t.search} autoComplete="off" className="field min-w-0" />
              <button type="submit" className="btn-primary">{t.searchLabel}</button>
            </form>
            <SortSelect label={t.sort} value={query.sort} options={SORTS.map((s) => ({ value: s, label: t.sorts[s] }))} />
          </div>
          <PendingArea
            skeleton={
              <ul className="mt-11 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 xl:grid-cols-4" aria-hidden>
                {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
              </ul>
            }
          >
            <p className="tnum mt-4 text-sm text-muted">{t.count.replace("{n}", num.format(res.total))}</p>
            {res.total === 0 ? (
              <p className="mt-6 rounded-[var(--radius-md)] bg-white p-10 text-center text-muted">{t.empty}</p>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 xl:grid-cols-4">
                {res.items.map((it) => (
                  <ItemCard key={it.sku} it={it} lang={lang} t={t} />
                ))}
              </ul>
            )}
            {res.pages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                {res.page > 1 && <PendingLink toTop href={href(base, query, { page: String(res.page - 1) })} className="btn-ghost" aria-label="Previous">←</PendingLink>}
                {pageList(res.page, res.pages).map((p, i) =>
                  p === 0 ? (
                    <span key={`gap${i}`} className="px-1 text-muted">…</span>
                  ) : (
                    <PendingLink toTop key={p} href={href(base, query, { page: p > 1 ? String(p) : null })} aria-current={p === res.page ? "page" : undefined} className={`tnum grid h-11 min-w-11 place-items-center rounded-full border px-3 text-sm ${p === res.page ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}>
                      {p}
                    </PendingLink>
                  ),
                )}
                {res.page < res.pages && <PendingLink toTop href={href(base, query, { page: String(res.page + 1) })} className="btn-ghost" aria-label="Next">→</PendingLink>}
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
