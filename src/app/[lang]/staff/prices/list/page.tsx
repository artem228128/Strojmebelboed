import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ListUpload } from "@/components/staff/ListUpload";
import { publishList, restorePriceList } from "@/lib/server/price-actions";
import { getPriceList, listPriceLists } from "@/lib/pricing/store.server";
import type { Change, Report } from "@/lib/pricing/list";
import { NoAccess, PriceNav, StaffNav, fmtDate } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { priceTexts, type PriceTexts } from "@/lib/price-texts";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: priceTexts(isLocale(lang) ? lang : "nl").list, robots: { index: false } };
}

function describe(report: string, file: string, x: PriceTexts) {
  const r = JSON.parse(report) as { restored?: number };
  return r.restored === undefined ? file : r.restored ? x.restored.replace("{n}", String(r.restored)) : x.original;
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
  const lists = await listPriceLists();
  const draft = sp.draft ? await getPriceList(sp.draft) : undefined;
  const r = draft && draft.rev === null ? (JSON.parse(draft.report) as Report) : null;
  const n = (v: number) => v.toLocaleString(lang);
  const eur = (v: number) => v.toLocaleString(lang, { style: "currency", currency: "EUR" });
  const active = lists[0]?.rev ?? 0;
  const changes = (list: Change[]) => (
    <div className="overflow-x-auto">
      <table className="tnum w-full min-w-[480px] text-sm">
        <thead className="text-left text-xs text-muted"><tr><th className="py-2 pr-3 font-medium">{x.costEx}</th><th className="py-2 pr-3 text-right font-medium">{x.was}</th><th className="py-2 pr-3 text-right font-medium">{x.willBe}</th><th className="py-2 text-right font-medium">{x.diff}</th></tr></thead>
        <tbody className="divide-y divide-line">
          {list.map((c) => (
            <tr key={c.sku}><td className="py-2 pr-3">{c.name}<span className="block text-xs text-muted">{c.sku}</span></td><td className="py-2 pr-3 text-right">{eur(c.before)}</td><td className="py-2 pr-3 text-right">{eur(c.after)}</td><td className="py-2 text-right">{c.before > 0 ? (c.after / c.before - 1).toLocaleString(lang, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 }) : "–"}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      <StaffNav lang={lang} t={t} active="prices" admin />
      <PriceNav lang={lang} active="list" />
      {sp.error === "conflict" && <p className="mb-4 rounded-[var(--radius-sm)] bg-[#f6e6e1] px-4 py-3 text-sm text-[#8a3324]" role="alert">{x.conflict}</p>}
      {sp.done && <p className="mb-4 rounded-[var(--radius-sm)] bg-white px-4 py-3 text-sm text-ok" role="status">{x.published.replace("{n}", String(active))}</p>}
      {draft && r ? (
        <div className="space-y-5 rounded-[var(--radius-lg)] bg-white p-5 sm:p-7">
          <h2 className="break-words text-xl font-semibold">{draft.file}</h2>
          <dl className="tnum grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
            {([["accepted", r.accepted], ["changed", r.changed], ["up", r.up], ["down", r.down], ["unchanged", r.unchanged], ["duplicates", r.duplicates], ["unknown", r.unknown], ["rejected", r.rejectedCount], ["absent", r.absent]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-sm text-muted">{x[k]}</dt><dd className="mt-0.5 text-2xl font-semibold">{n(v)}</dd></div>
            ))}
          </dl>
          <p className="text-sm text-muted">{x.absentHint}</p>
          {r.bigCount > 0 ? <section><h3 className="font-medium">{x.bigTitle.replace("{n}", n(r.bigCount))}</h3>{changes(r.big)}</section> : r.sample.length > 0 && <section><h3 className="font-medium">{x.sample}</h3>{changes(r.sample.slice(0, 20))}</section>}
          {r.rejected.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium">{x.rejected}: {n(r.rejectedCount)}</summary>
              <ul className="mt-2 divide-y divide-line text-sm">{r.rejected.map((e) => <li key={e.line} className="py-2"><span className="tnum text-muted">{x.line} {e.line}:</span> {x.reject[e.why]}<span className="block break-words text-xs text-muted">{e.text}</span></li>)}</ul>
            </details>
          )}
          {r.unknownSample.length > 0 && <p className="break-words text-sm text-muted">{x.unknown}: {r.unknownSample.join(", ")}{r.unknown > r.unknownSample.length ? "…" : ""}</p>}
          <form action={publishList} className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="id" value={draft.id} />
            {r.bigCount > 0 && <label className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" name="ok" required className="size-[18px] accent-[var(--ink)]" />{x.confirmList}</label>}
            <button className="btn-primary" disabled={!r.changed}>{x.publish}</button>
            <Link href={`/${lang}/staff/prices/list`} className="btn-ghost">{x.back}</Link>
          </form>
        </div>
      ) : (
        <ListUpload lang={lang} x={x} />
      )}
      <h2 className="mb-3 mt-12 text-xl font-semibold">{x.history}</h2>
      {lists.length ? (
        <ul className="divide-y divide-line rounded-[var(--radius-lg)] bg-white text-sm">
          {[...lists.map((v) => ({ rev: v.rev!, at: v.published_at, by: v.by_name, what: describe(v.report, v.file, x) })), { rev: 0, at: null, by: null, what: x.original }].map((v) => (
            <li key={v.rev} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-medium">{x.version.replace("{n}", String(v.rev))}{v.rev === active && <span className="badge ml-2">{x.active}</span>}</p>
                <p className="tnum mt-0.5 break-words text-muted">{[v.at && fmtDate(lang, v.at), v.by, v.what].filter(Boolean).join(" · ")}</p>
              </div>
              {v.rev !== active && <form action={restorePriceList}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="rev" value={v.rev} /><button className="btn-ghost">{x.restore}</button></form>}
            </li>
          ))}
        </ul>
      ) : <p className="rounded-[var(--radius-lg)] bg-white p-6 text-sm text-muted">{x.noLists}</p>}
    </>
  );
}
