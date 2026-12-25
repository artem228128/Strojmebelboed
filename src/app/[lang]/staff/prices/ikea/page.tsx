import type { Metadata } from "next";
import { Suspense } from "react";
import { saveReference, switchReference } from "@/lib/server/price-actions";
import { OPENINGS, PARTS, SERIES, isDrilled } from "@/lib/ikea/model";
import { listReferences } from "@/lib/ikea/refs.server";
import { SERIES_NAME, ikeaTexts } from "@/lib/ikea/texts";
import { NoAccess, PriceNav, StaffNav, fmtDate } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { priceTexts } from "@/lib/price-texts";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: priceTexts(isLocale(lang) ? lang : "nl").ikea, robots: { index: false } };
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
  const refs = await listReferences();
  const k = ikeaTexts(lang);
  const two = (id: string, label: string, a: string, b: string, step: string) => (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex items-center gap-2">
        <input name={a} id={id} type="number" step={step} min={20} max={4000} required aria-label={k.ui.w} className="field no-spin" />
        <span aria-hidden>×</span>
        <input name={b} type="number" step={step} min={20} max={4000} required aria-label={k.ui.h} className="field no-spin" />
      </div>
    </fieldset>
  );
  return (
    <>
      <StaffNav lang={lang} t={t} active="prices" admin />
      <PriceNav lang={lang} active="ikea" />
      <p className="mb-5 max-w-3xl text-sm text-muted">{x.refHint}</p>
      {sp.error && <p className="mb-4 rounded-[var(--radius-sm)] bg-[#f6e6e1] px-4 py-3 text-sm text-[#8a3324]" role="alert">{x.refError}</p>}
      <form action={saveReference} className="grid grid-cols-1 gap-4 rounded-[var(--radius-lg)] bg-white p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
        <input type="hidden" name="lang" value={lang} />
        <div><label className="label" htmlFor="r-s">{k.ui.series}</label><select id="r-s" name="series" className="field">{SERIES.map((v) => <option key={v} value={v}>{SERIES_NAME[v]}</option>)}</select></div>
        <div><label className="label" htmlFor="r-p">{k.ui.part}</label><select id="r-p" name="part" className="field">{PARTS.filter(isDrilled).map((v) => <option key={v} value={v}>{k.part[v]}</option>)}</select></div>
        <div><label className="label" htmlFor="r-o">{k.ui.opening}</label><select id="r-o" name="opening" className="field">{OPENINGS.map((v) => <option key={v} value={v}>{k.opening[v]}</option>)}</select></div>
        {two("r-n", x.nominal, "nw", "nh", "1")}
        {two("r-a", x.actual, "w", "h", "0.1")}
        <div><label className="label" htmlFor="r-m">{x.moduleOpt}</label><input id="r-m" name="module" maxLength={60} className="field" /></div>
        <div><label className="label" htmlFor="r-t">{x.template}</label><input id="r-t" name="template" required maxLength={80} className="field" /></div>
        <div className="lg:col-span-2"><label className="label" htmlFor="r-src">{x.source}</label><input id="r-src" name="source" required maxLength={200} className="field" /></div>
        <div className="sm:col-span-2 lg:col-span-3"><button className="btn-primary">{x.add}</button></div>
      </form>
      {refs.length ? (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-lg)] bg-white">
          <table className="tnum w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr>{[k.ui.part, x.nominal, x.actual, x.template, x.source, ""].map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {refs.map((r) => (
                <tr key={r.id} className={r.active ? undefined : "opacity-55"}>
                  <td className="px-4 py-3"><span className="font-medium">{SERIES_NAME[r.series]} · {k.part[r.part]}</span><span className="block text-xs text-muted">{[k.opening[r.opening], r.module].filter(Boolean).join(" · ")}</span></td>
                  <td className="whitespace-nowrap px-4 py-3">{r.nominal_w} × {r.nominal_h}</td>
                  <td className="whitespace-nowrap px-4 py-3">{r.width} × {r.height}</td>
                  <td className="px-4 py-3">{r.template}</td>
                  <td className="px-4 py-3">{r.source}<span className="block text-xs text-muted">{[fmtDate(lang, r.created_at), r.by_name].filter(Boolean).join(" · ")}</span></td>
                  <td className="px-4 py-3 text-right"><form action={switchReference}><input type="hidden" name="id" value={r.id} /><button className="btn-ghost">{r.active ? x.off : x.on}</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="mt-6 rounded-[var(--radius-lg)] bg-white p-6 text-sm text-muted">{x.noRefs}</p>}
    </>
  );
}
