import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusPill } from "@/components/account/StatusPill";
import { fmtDate, NoAccess, StaffNav, titleOf } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { currentUser, isStaff } from "@/lib/server/auth";
import { fmtDay, today } from "@/lib/dates";
import { topicLabel } from "@/lib/pages";
import { TOPICS, type Topic } from "@/lib/topics";
import { staffTexts } from "@/lib/staff-texts";
import { listRequests, REQUEST_STATUSES, requestCounts, type RequestKind, type RequestStatus } from "@/lib/server/repo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).staff.title, robots: { index: false } };
}

type SP = Promise<{ status?: string; kind?: string; topic?: string; mine?: string }>;

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SP }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Requests lang={lang} t={getDict(lang)} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const KINDS: RequestKind[] = ["configurator", "studio", "order"];

async function Requests({ lang, t, searchParams }: { lang: Locale; t: Dict; searchParams: SP }) {
  const user = await currentUser();
  if (!isStaff(user)) return <NoAccess lang={lang} t={t} />;
  const sp = await searchParams;
  const status = sp.status === "all" ? undefined : REQUEST_STATUSES.includes(sp.status as RequestStatus) ? (sp.status as RequestStatus) : "open";
  const kind = KINDS.includes(sp.kind as RequestKind) ? (sp.kind as RequestKind) : undefined;
  const topic = TOPICS.includes(sp.topic as Topic) ? (sp.topic as Topic) : undefined;
  const s = staffTexts(lang);
  const day = today();
  const mine = sp.mine === "1";
  const rows = await listRequests({ status, kind, topic, assignee: mine ? user.id : undefined });
  const counts = await requestCounts();
  const open = (counts.new ?? 0) + (counts.in_progress ?? 0) + (counts.waiting_client ?? 0);
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  const href = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const next = { status: sp.status, kind: sp.kind, topic: sp.topic, mine: sp.mine, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    const s = q.toString();
    return `/${lang}/staff${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <StaffNav lang={lang} t={t} active="requests" admin={user.role === "admin"} />
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link href={href({ status: undefined })} className="chip" aria-current={status === "open" ? "true" : undefined}>{t.staff.open} <span className="n">{open}</span></Link>
        {REQUEST_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s })} className="chip" aria-current={status === s ? "true" : undefined}>{t.acc.rstatus[s]} <span className="n">{counts[s] ?? 0}</span></Link>
        ))}
        <Link href={href({ status: "all" })} className="chip" aria-current={sp.status === "all" ? "true" : undefined}>{t.staff.all} <span className="n">{all}</span></Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={href({ kind: undefined, topic: undefined })} className="chip" aria-current={!kind && !topic ? "true" : undefined}>{t.staff.kind}: {t.staff.all}</Link>
        {KINDS.map((k) => (
          <Link key={k} href={href({ kind: k, topic: undefined })} className="chip" aria-current={kind === k ? "true" : undefined}>{t.acc.kinds[k]}</Link>
        ))}
        {TOPICS.map((x) => (
          <Link key={x} href={href({ topic: x, kind: undefined })} className="chip" aria-current={topic === x ? "true" : undefined}>{topicLabel(x, lang)}</Link>
        ))}
        <Link href={href({ mine: mine ? undefined : "1" })} className="chip" aria-current={mine ? "true" : undefined}>{t.staff.assignee}: {user.name}</Link>
      </div>

      {rows.length ? (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-lg)] bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">{t.staff.created}</th>
                <th className="px-5 py-3 font-medium">{t.staff.kind}</th>
                <th className="px-5 py-3 font-medium">{t.staff.client}</th>
                <th className="px-5 py-3 font-medium">{s.next}</th>
                <th className="px-5 py-3 font-medium">{t.staff.assignee}</th>
                <th className="px-5 py-3 font-medium">{t.staff.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                // Every cell is its own link: a stretched ::after link on a <tr>
                // covers the whole page in iOS Safari and hijacks every tap.
                <tr key={r.id} className="hover:bg-paper">
                  <td className="p-0"><Link href={`/${lang}/staff/r/${r.id}`} tabIndex={-1} className="tnum block whitespace-nowrap px-5 py-4 text-muted">{fmtDate(lang, r.created_at)}</Link></td>
                  <td className="p-0">
                    <Link href={`/${lang}/staff/r/${r.id}`} className="block px-5 py-4 font-medium">{titleOf(r, lang, t)}</Link>
                  </td>
                  <td className="p-0">
                    <Link href={`/${lang}/staff/r/${r.id}`} tabIndex={-1} className="block px-5 py-4">
                      <span className="block">{r.name}</span>
                      <span className="block text-muted">{r.email}</span>
                    </Link>
                  </td>
                  <td className="p-0">
                    <Link href={`/${lang}/staff/r/${r.id}`} tabIndex={-1} className="block px-5 py-4">
                      {r.next_step && <span className="block">{s.steps[r.next_step]}</span>}
                      {r.due_on && <span className={`tnum block ${r.due_on < day ? "text-[#9c3b2b]" : "text-muted"}`}>{fmtDay(lang, r.due_on)}</span>}
                    </Link>
                  </td>
                  <td className="p-0"><Link href={`/${lang}/staff/r/${r.id}`} tabIndex={-1} className="block px-5 py-4 text-muted">{r.assignee_name ?? t.staff.unassigned}</Link></td>
                  <td className="p-0"><Link href={`/${lang}/staff/r/${r.id}`} tabIndex={-1} className="block px-5 py-4"><StatusPill status={r.status} label={t.acc.rstatus[r.status]} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-6 rounded-[var(--radius-lg)] bg-white p-8 text-muted">{t.staff.empty}</p>
      )}
    </>
  );
}
