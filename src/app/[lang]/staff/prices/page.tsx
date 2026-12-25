import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { RulesForm } from "@/components/staff/RulesForm";
import { DEFAULT_RULES } from "@/lib/configurator/pricing.server";
import { currentRules, listRules } from "@/lib/pricing/store.server";
import type { Rules } from "@/lib/pricing/rules";
import { NoAccess, PriceNav, StaffNav, fmtDate } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { priceTexts } from "@/lib/price-texts";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: priceTexts(isLocale(lang) ? lang : "nl").rules, robots: { index: false } };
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
  const [current, history] = await Promise.all([currentRules(true), listRules()]);
  const from = sp.from === undefined ? null : Number(sp.from);
  const old = from === 0 ? DEFAULT_RULES : from ? history.find((h) => h.rev === from) : undefined;
  const start = old ? ("data" in old ? { ...DEFAULT_RULES, ...(JSON.parse(old.data) as Rules) } : old) : current.rules;
  const rows = [...history.map((h) => ({ rev: h.rev, at: h.created_at, by: h.by_name, note: h.note })), { rev: 0, at: null, by: null, note: x.start }];
  return (
    <>
      <StaffNav lang={lang} t={t} active="prices" admin />
      <PriceNav lang={lang} active="rules" />
      {sp.done && !old && <p className="mb-4 rounded-[var(--radius-sm)] bg-white px-4 py-3 text-sm text-ok" role="status">{x.published.replace("{n}", String(current.rev))}</p>}
      {old && <p className="mb-4 rounded-[var(--radius-sm)] bg-[#f5ebdc] px-4 py-3 text-sm text-[#7d4a17]">{x.loaded.replace("{n}", String(from))}</p>}
      <RulesForm key={`${current.rev}|${from}`} lang={lang} x={x} presets={t.cfg.presets} start={start} base={current.rev} />
      <h2 className="mb-3 mt-12 text-xl font-semibold">{x.history}</h2>
      <ul className="divide-y divide-line rounded-[var(--radius-lg)] bg-white text-sm">
        {rows.map((h) => (
          <li key={h.rev} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="font-medium">{x.version.replace("{n}", String(h.rev))}{h.rev === current.rev && <span className="badge ml-2">{x.active}</span>}</p>
              <p className="tnum mt-0.5 text-muted">{[h.at && fmtDate(lang, h.at), h.by, h.note].filter(Boolean).join(" · ")}</p>
            </div>
            {h.rev !== current.rev && <Link href={`/${lang}/staff/prices?from=${h.rev}`} className="btn-ghost">{x.load}</Link>}
          </li>
        ))}
      </ul>
    </>
  );
}
