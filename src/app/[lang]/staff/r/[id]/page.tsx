import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusPill } from "@/components/account/StatusPill";
import { fmtDate, NoAccess, titleOf } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { currentUser, isStaff } from "@/lib/server/auth";
import { addWorkdays, fmtDay, today } from "@/lib/dates";
import { priceTexts } from "@/lib/price-texts";
import { choiceLabel } from "@/lib/pages";
import type { Quote, Service } from "@/lib/configurator/types";
import type { IkeaList } from "@/lib/ikea/model";
import type { IkeaResult } from "@/lib/ikea/price.server";
import { missingText, quoteTexts } from "@/lib/quote-texts";
import { IkeaCard } from "@/components/staff/IkeaCard";
import { staffTexts } from "@/lib/staff-texts";
import { assignRequest, setNextStep, setRequestStatus } from "@/lib/server/actions";
import { getRequest, listEvents, listStaff, NEXT_STEPS, refOf, REQUEST_STATUSES, type EventRow, type NextStep, type RequestStatus } from "@/lib/server/repo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).staff.title, robots: { index: false } };
}

// A placeholder so the static shell can be prerendered; real ids render at request time.
export async function generateStaticParams() {
  return [{ id: "_" }];
}

export default async function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap max-w-4xl py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Detail lang={lang} t={getDict(lang)} id={id} />
      </Suspense>
    </div>
  );
}

type Payload = {
  room?: string; company?: string; choices?: string[]; budget?: string; files?: (string | { key: string; name: string; size: number })[];
  order?: { sku: string; name?: string; qty: number; price: number; missing?: boolean }[];
  project?: { config?: { type?: string; width?: number; height?: number; depth?: number }; quote?: Quote; service?: Service };
  ikea?: IkeaList & { result: IkeaResult };
};

async function Detail({ lang, t, id }: { lang: Locale; t: Dict; id: string }) {
  const user = await currentUser();
  if (!isStaff(user)) return <NoAccess lang={lang} t={t} />;
  const r = await getRequest(id);
  if (!r) notFound();
  const p = (r.payload ? JSON.parse(r.payload) : {}) as Payload;
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  const cfg = p.project?.config;

  const s = staffTexts(lang);
  const q = quoteTexts(lang);
  const events = await listEvents(r.id);
  const names = new Map((await listStaff()).map((u) => [u.id, u.name]));
  const open = r.status !== "done" && r.status !== "cancelled";
  const show = (e: EventRow, v: string | null) =>
    !v ? s.none
    : e.field === "status" ? t.acc.rstatus[v as RequestStatus] ?? v
    : e.field === "assignee_id" ? names.get(v) ?? v
    : e.field === "next_step" ? s.steps[v as NextStep] ?? v
    : e.field === "due_on" ? fmtDay(lang, v)
    : v;

  const facts: [string, React.ReactNode][] = [
    [t.staff.client, <><span className="block">{r.name}</span><a className="block underline underline-offset-4" href={`mailto:${r.email}`}>{r.email}</a>{r.phone && <a className="block" href={`tel:${r.phone}`}>{r.phone}</a>}</>],
    [t.staff.created, fmtDate(lang, r.created_at)],
    [s.ref, refOf(r.id)],
    ...(p.company ? [[s.company, p.company] as [string, string]] : []),
    ...(r.topic && p.choices?.length ? [[s.choices, p.choices.map((c) => choiceLabel(r.topic!, c, lang)).join(", ")] as [string, string]] : []),
    ...(r.postcode ? [[s.postcode, r.postcode] as [string, string]] : []),
    ...(r.city ? [[t.staff.city, r.city] as [string, string]] : []),
    ...(p.room ? [[t.staff.room, p.room] as [string, string]] : []),
    ...(p.budget ? [[t.staff.budget, p.budget] as [string, string]] : []),
    [t.staff.assignee, r.assignee_name ?? t.staff.unassigned],
    ...(r.close_reason ? [[s.fields.close_reason, r.close_reason] as [string, string]] : []),
    ...(r.source ? [[s.from, r.source] as [string, string]] : []),
  ];

  return (
    <>
      <Link href={`/${lang}/staff`} className="text-sm text-muted hover:text-ink">← {t.staff.requests}</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="display text-[clamp(30px,2.4vw+14px,46px)]">{titleOf(r, lang, t)}</h1>
        <StatusPill status={r.status} label={t.acc.rstatus[r.status]} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-[var(--radius-lg)] bg-white p-6 sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs uppercase tracking-wide text-muted">{k}</dt>
                <dd className="mt-1 text-sm">{v}</dd>
              </div>
            ))}
          </dl>

          {r.message && (
            <div className="rounded-[var(--radius-lg)] bg-white p-6">
              <h2 className="text-xs uppercase tracking-wide text-muted">{t.staff.message}</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm">{r.message}</p>
            </div>
          )}

          {cfg && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-white p-6">
              <div>
                <h2 className="text-xs uppercase tracking-wide text-muted">{t.staff.project}</h2>
                <p className="mt-1 font-medium">
                  {t.cfg.presets[cfg.type as keyof Dict["cfg"]["presets"]] ?? cfg.type} · {cfg.width}×{cfg.height}×{cfg.depth} mm
                  {p.project?.quote?.total ? ` · ${eur(p.project.quote.total)}` : ""}
                </p>
                {p.project?.quote?.status && (
                  <p className="tnum mt-1 text-sm text-muted">
                    {[
                      p.project.quote.missing.length ? `${q.without} ${missingText(p.project.quote.missing, lang)}` : q.validUntil.replace("{d}", fmtDay(lang, p.project.quote.validUntil)),
                      p.project.service?.assembly === false ? q.noAssembly : null,
                      p.project.service?.postcode ? `${q.postcode}: ${p.project.service.postcode}` : null,
                      `${priceTexts(lang).rules}: ${priceTexts(lang).version.replace("{n}", String(p.project.quote.rules))}`,
                    ].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              {/* The design as it was sent; a guest has no project of their own. */}
              <Link href={r.project_id ? `/${lang}/configurator?project=${r.project_id}` : `/${lang}/configurator?request=${r.id}`} className="btn-primary">{t.acc.open}</Link>
            </div>
          )}

          {p.ikea?.result && <IkeaCard list={p.ikea} result={p.ikea.result} lang={lang} t={t} />}

          {p.order?.length ? (
            <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white p-6">
              <h2 className="text-xs uppercase tracking-wide text-muted">{t.staff.items}</h2>
              <table className="mt-3 w-full min-w-[420px] text-sm">
                <tbody className="divide-y divide-line">
                  {p.order.map((i) => (
                    <tr key={i.sku}>
                      <td className="py-2 pr-3"><Link href={`/${lang}/catalog/p/${i.sku}`} className="underline-offset-4 hover:underline">{i.name ?? i.sku}</Link><span className="block text-xs text-muted">{i.sku}{i.missing ? <b className="ml-2 font-medium text-[#9c3b2b]">{s.missing}</b> : null}</span></td>
                      <td className="tnum whitespace-nowrap py-2 pr-3 text-right">{i.qty} ×</td>
                      <td className="tnum whitespace-nowrap py-2 text-right">{eur(i.qty * i.price)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-semibold"><td className="pt-3" colSpan={2} /><td className="tnum pt-3 text-right">{eur(p.order.reduce((s, i) => s + i.qty * i.price, 0))}</td></tr>
                </tfoot>
              </table>
            </div>
          ) : null}

          {p.files?.length ? (
            <div className="rounded-[var(--radius-lg)] bg-white p-6">
              <h2 className="text-xs uppercase tracking-wide text-muted">{t.staff.files}</h2>
              <ul className="mt-3 divide-y divide-line text-sm">
                {p.files.map((f) =>
                  typeof f === "string" ? (
                    // Requests from before uploads existed carry only the file name.
                    <li key={f} className="py-2 text-muted">{f}</li>
                  ) : (
                    <li key={f.key} className="flex items-center gap-3 py-2">
                      {/\.(jpe?g|png|webp)$/i.test(f.key) ? (
                        // eslint-disable-next-line @next/next/no-img-element -- private file behind a staff-only route
                        <img src={`/api/files/${f.key}`} alt="" className="size-14 shrink-0 rounded-[var(--radius-sm)] object-cover" loading="lazy" />
                      ) : (
                        <span className="grid size-14 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-cream text-xs font-medium uppercase">{f.key.split(".").pop()}</span>
                      )}
                      <a href={`/api/files/${f.key}`} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate underline-offset-4 hover:underline">{f.name}</a>
                      <span className="tnum shrink-0 text-muted">{f.size < 1048576 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : `${(f.size / 1048576).toFixed(1)} MB`}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ) : null}

          {events.length > 0 && (
            <div className="rounded-[var(--radius-lg)] bg-white p-6">
              <h2 className="text-xs uppercase tracking-wide text-muted">{s.history}</h2>
              <ol className="mt-3 divide-y divide-line text-sm">
                {events.map((e) => (
                  <li key={e.id} className="py-3">
                    <p><span className="text-muted">{s.fields[e.field] ?? e.field}:</span> {show(e, e.before)} → <span className="font-medium">{show(e, e.after)}</span></p>
                    {e.note && <p className="mt-1">{e.note}</p>}
                    <p className="tnum mt-1 text-xs text-muted">{fmtDate(lang, e.created_at)} · {e.by_name ?? s.system}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <aside className="space-y-4 max-lg:order-first">
          {open && (
            <form key={`${r.next_step}|${r.next_note}|${r.due_on}`} action={setNextStep} className="rounded-[var(--radius-lg)] bg-white p-6">
              <input type="hidden" name="id" value={r.id} />
              <label className="label" htmlFor="ns">{s.next}</label>
              <select id="ns" name="step" defaultValue={r.next_step ?? "contact"} className="field">
                {NEXT_STEPS.map((x) => <option key={x} value={x}>{s.steps[x]}</option>)}
              </select>
              <label className="label mt-4" htmlFor="nd">{s.due}</label>
              <input id="nd" type="date" name="due" required defaultValue={r.due_on ?? addWorkdays(today(), 1)} className="field" />
              <label className="label mt-4" htmlFor="nn">{s.note}</label>
              <textarea id="nn" name="note" rows={2} maxLength={300} defaultValue={r.next_note ?? ""} className="field" />
              <button className="btn-primary mt-3 w-full">{s.saveStep}</button>
            </form>
          )}
          <div className="rounded-[var(--radius-lg)] bg-white p-6">
            {r.assignee_id === user.id ? (
              <form action={assignRequest}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="to" value="none" />
                <button className="btn-ghost w-full">{t.staff.release}</button>
              </form>
            ) : (
              <form action={assignRequest}>
                <input type="hidden" name="id" value={r.id} />
                <button className="btn-primary w-full">{t.staff.assignToMe}</button>
              </form>
            )}
            <form key={r.status} action={setRequestStatus} className="mt-5">
              <input type="hidden" name="id" value={r.id} />
              <label className="label" htmlFor="st">{t.staff.setStatus}</label>
              <select id="st" name="status" defaultValue={r.status} className="field">
                {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{t.acc.rstatus[s]}</option>)}
              </select>
              <label className="label mt-4" htmlFor="rs">{s.reason}</label>
              <textarea id="rs" name="reason" rows={2} maxLength={500} className="field" />
              <button className="btn-primary mt-3 w-full">{t.staff.save}</button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
