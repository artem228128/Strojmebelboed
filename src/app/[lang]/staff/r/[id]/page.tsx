import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusPill } from "@/components/account/StatusPill";
import { fmtDate, NoAccess } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { currentUser, isStaff } from "@/lib/server/auth";
import { assignRequest, setRequestStatus } from "@/lib/server/actions";
import { getRequest, REQUEST_STATUSES } from "@/lib/server/repo";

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
  room?: string; budget?: string; files?: (string | { key: string; name: string; size: number })[];
  order?: { sku: string; name?: string; qty: number; price: number }[];
  project?: { config?: { type?: string; width?: number; height?: number; depth?: number }; quote?: { total?: number } };
};

async function Detail({ lang, t, id }: { lang: Locale; t: Dict; id: string }) {
  const user = await currentUser();
  if (!isStaff(user)) return <NoAccess lang={lang} t={t} />;
  const r = await getRequest(id);
  if (!r) notFound();
  const p = (r.payload ? JSON.parse(r.payload) : {}) as Payload;
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  const cfg = p.project?.config;

  const facts: [string, React.ReactNode][] = [
    [t.staff.client, <><span className="block">{r.name}</span><a className="block underline underline-offset-4" href={`mailto:${r.email}`}>{r.email}</a>{r.phone && <a className="block" href={`tel:${r.phone}`}>{r.phone}</a>}</>],
    [t.staff.created, fmtDate(lang, r.created_at)],
    ...(r.city ? [[t.staff.city, r.city] as [string, string]] : []),
    ...(p.room ? [[t.staff.room, p.room] as [string, string]] : []),
    ...(p.budget ? [[t.staff.budget, p.budget] as [string, string]] : []),
    [t.staff.assignee, r.assignee_name ?? t.staff.unassigned],
  ];

  return (
    <>
      <Link href={`/${lang}/staff`} className="text-sm text-muted hover:text-ink">← {t.staff.requests}</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="display text-[clamp(30px,2.4vw+14px,46px)]">{t.acc.kinds[r.kind]}</h1>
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
              </div>
              {r.project_id && <Link href={`/${lang}/configurator?project=${r.project_id}`} className="btn-primary">{t.acc.open}</Link>}
            </div>
          )}

          {p.order?.length ? (
            <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white p-6">
              <h2 className="text-xs uppercase tracking-wide text-muted">{t.staff.items}</h2>
              <table className="mt-3 w-full min-w-[420px] text-sm">
                <tbody className="divide-y divide-line">
                  {p.order.map((i) => (
                    <tr key={i.sku}>
                      <td className="py-2 pr-3"><Link href={`/${lang}/catalog/p/${i.sku}`} className="underline-offset-4 hover:underline">{i.name ?? i.sku}</Link><span className="block text-xs text-muted">{i.sku}</span></td>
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
        </div>

        <aside className="space-y-4">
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
              <button className="btn-primary mt-3 w-full">{t.staff.save}</button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
