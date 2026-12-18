import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NoAccess, StaffNav } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { applyEdit, loadEdits, newItem, sectionNames } from "@/lib/catalog/edits";
import { getBaseItems, sectionsOf } from "@/lib/catalog/source";
import type { Item } from "@/lib/catalog/types";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).adm.catalog, robots: { index: false } };
}

type SP = Promise<{ q?: string; s?: string; f?: string; page?: string }>;
const PER = 50;
const STATUS = ["edited", "hidden", "added"] as const;
type Status = (typeof STATUS)[number];

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SP }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <List lang={lang} t={getDict(lang)} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const eur = (lang: string, n: number) => n.toLocaleString(lang, { style: "currency", currency: "EUR" });

async function List({ lang, t, searchParams }: { lang: Locale; t: Dict; searchParams: SP }) {
  const me = await currentUser();
  if (me?.role !== "admin") return <NoAccess lang={lang} t={t} />;
  const sp = await searchParams;
  const a = t.adm;
  const base = await getBaseItems(lang);
  const edits = await loadEdits();
  const names = sectionNames(base);

  // Every product with its admin status, hidden ones included.
  const rows: { it: Item; status?: Status }[] = base.map((it) => {
    const e = edits.get(it.sku);
    return e ? { it: applyEdit(it, e.data, lang), status: e.hidden ? "hidden" : "edited" } : { it };
  });
  for (const e of edits.values()) {
    if (!e.isNew) continue;
    const it = newItem(e, lang, 0, names);
    if (it) rows.unshift({ it, status: e.hidden ? "hidden" : "added" });
  }

  const q = (sp.q ?? "").trim().toLowerCase();
  const f = STATUS.includes(sp.f as Status) ? (sp.f as Status) : undefined;
  const list = rows.filter(
    ({ it, status }) =>
      (!sp.s || it.section.id === sp.s) &&
      (!f || status === f || (f === "edited" && status === "added")) &&
      (!q || it.sku.toLowerCase() === q || it.name.toLowerCase().includes(q) || !!it.original?.toLowerCase().includes(q)),
  );
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(Math.max(1, Number(sp.page) || 1), pages);
  const shown = list.slice((page - 1) * PER, page * PER);
  const counts = { edited: 0, hidden: 0, added: 0 };
  for (const r of rows) if (r.status) counts[r.status]++;

  const href = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: sp.q, s: sp.s, f: sp.f, page: undefined, ...patch })) if (v) u.set(k, v);
    const s = u.toString();
    return `/${lang}/staff/catalog${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <StaffNav lang={lang} t={t} active="catalog" admin />
      <div className="flex flex-wrap items-center gap-3">
        <form className="flex min-w-0 flex-1 flex-wrap gap-2 sm:flex-nowrap" action={`/${lang}/staff/catalog`}>
          {sp.s && <input type="hidden" name="s" value={sp.s} />}
          {sp.f && <input type="hidden" name="f" value={sp.f} />}
          <input name="q" defaultValue={sp.q} placeholder={a.search} aria-label={a.search} className="field min-w-0 basis-full sm:basis-auto sm:flex-1" type="search" />
          <select name="s" defaultValue={sp.s ?? ""} aria-label={a.section} className="field min-w-0 flex-1 sm:max-w-[220px]">
            <option value="">{a.allSections}</option>
            {sectionsOf(base).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button className="btn-ghost">{a.find}</button>
        </form>
        <Link href={`/${lang}/staff/catalog/new`} className="btn-primary">+ {a.add}</Link>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={href({ f: undefined })} className="chip" aria-current={!f ? "true" : undefined}>{a.all} <span className="n">{rows.length}</span></Link>
        {STATUS.map((s) => (
          <Link key={s} href={href({ f: s })} className="chip" aria-current={f === s ? "true" : undefined}>{a[s]} <span className="n">{counts[s]}</span></Link>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted">{a.found.replace("{n}", list.length.toLocaleString(lang))}</p>
      <div className="mt-2 overflow-x-auto rounded-[var(--radius-lg)] bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="w-16 px-4 py-3" />
              <th className="px-4 py-3 font-medium">{a.name}</th>
              <th className="px-4 py-3 font-medium">{a.section}</th>
              <th className="px-4 py-3 text-right font-medium">{a.price}</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map(({ it, status }) => (
              <tr key={it.sku} className={status === "hidden" ? "opacity-55" : undefined}>
                <td className="px-4 py-2">
                  {it.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.images[0]} alt="" className="size-12 rounded-[var(--radius-sm)] object-contain mix-blend-multiply" loading="lazy" />
                  ) : (
                    <span className="block size-12 rounded-[var(--radius-sm)] bg-cream" />
                  )}
                </td>
                <td className="px-4 py-2">
                  <Link href={`/${lang}/staff/catalog/${encodeURIComponent(it.sku)}`} className="font-medium underline-offset-4 hover:underline">{it.name}</Link>
                  <span className="block text-xs text-muted">{it.sku}{it.inStock ? "" : ` · ${a.outStock}`}</span>
                </td>
                <td className="px-4 py-2 text-muted">{it.sub?.name ?? it.section.name}</td>
                <td className="tnum whitespace-nowrap px-4 py-2 text-right">{eur(lang, it.price)}</td>
                <td className="px-4 py-2 text-right">{status && <span className="rounded-full bg-cream px-2.5 py-1 text-xs">{a[status]}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="btn-ghost">← {a.prev}</Link> : <span />}
          <span className="tnum text-muted">{page} / {pages}</span>
          {page < pages ? <Link href={href({ page: String(page + 1) })} className="btn-ghost">{a.next} →</Link> : <span />}
        </div>
      )}
    </>
  );
}
