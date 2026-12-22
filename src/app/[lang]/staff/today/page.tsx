import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NoAccess, StaffNav, titleOf } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { addDays, addWorkdays, fmtDay, today } from "@/lib/dates";
import { moveDue } from "@/lib/server/actions";
import { currentUser, isStaff } from "@/lib/server/auth";
import { listRequests, refOf, type RequestRow } from "@/lib/server/repo";
import { staffTexts } from "@/lib/staff-texts";

type SP = Promise<{ all?: string }>;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: staffTexts(isLocale(lang) ? lang : "nl").today, robots: { index: false } };
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: SP }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Today lang={lang} t={getDict(lang)} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const GROUPS = ["fresh", "overdue", "today", "later", "undated"] as const;

async function Today({ lang, t, searchParams }: { lang: Locale; t: Dict; searchParams: SP }) {
  const user = await currentUser();
  if (!isStaff(user)) return <NoAccess lang={lang} t={t} />;
  const all = (await searchParams).all === "1";
  const s = staffTexts(lang);
  const day = today();
  const rows = (await listRequests({ status: "open" })).filter((r) => all || !r.assignee_id || r.assignee_id === user.id);
  const groupOf = (r: RequestRow): (typeof GROUPS)[number] => (r.status === "new" ? "fresh" : !r.due_on ? "undated" : r.due_on < day ? "overdue" : r.due_on === day ? "today" : "later");
  // Earliest date first; among equal dates the oldest request first.
  const sorted = rows.sort((a, b) => (a.due_on ?? "9").localeCompare(b.due_on ?? "9") || a.created_at.localeCompare(b.created_at));

  return (
    <>
      <StaffNav lang={lang} t={t} active="today" admin={user.role === "admin"} />
      <div className="flex flex-wrap gap-2">
        <Link href={`/${lang}/staff/today`} className="chip" aria-current={!all ? "true" : undefined}>{s.mine}</Link>
        <Link href={`/${lang}/staff/today?all=1`} className="chip" aria-current={all ? "true" : undefined}>{s.everyone}</Link>
      </div>
      {!rows.length && <p className="mt-6 rounded-[var(--radius-lg)] bg-white p-8 text-muted">{s.clear}</p>}
      {GROUPS.map((g) => {
        const list = sorted.filter((r) => groupOf(r) === g);
        if (!list.length) return null;
        return (
          <section key={g} className="mt-10" aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="flex items-baseline gap-2 text-xl font-semibold">{s.groups[g]} <span className="tnum text-sm font-normal text-muted">{list.length}</span></h2>
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-md)] bg-white">
              {list.map((r) => <Task key={r.id} r={r} lang={lang} t={t} day={day} />)}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function Task({ r, lang, t, day }: { r: RequestRow; lang: Locale; t: Dict; day: string }) {
  const s = staffTexts(lang);
  const late = !!r.due_on && r.due_on < day;
  const btn = "btn-ghost !min-h-11 !px-4 text-sm";
  const move = (due: string, label: string) => (
    <form action={moveDue}>
      <input type="hidden" name="id" value={r.id} />
      <input type="hidden" name="due" value={due} />
      <button className={btn} aria-label={`${s.moveTo} ${fmtDay(lang, due)}: ${r.name}`}>{label}</button>
    </form>
  );
  const plus1 = addWorkdays(day, 1);
  const plus7 = addDays(day, 7);
  return (
    <li className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <Link href={`/${lang}/staff/r/${r.id}`} className="link text-lg font-medium">{r.name}</Link>
          <p className="mt-0.5 text-sm text-muted">{titleOf(r, lang, t)} · {refOf(r.id)}{r.assignee_name ? ` · ${r.assignee_name}` : ""}</p>
          <p className="mt-3 font-medium">{r.next_step ? s.steps[r.next_step] : s.steps.contact}</p>
          {(r.next_note || r.message) && <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-muted">{r.next_note || r.message}</p>}
        </div>
        {r.due_on && <p className={`tnum shrink-0 text-sm ${late ? "font-medium text-[#9c3b2b]" : "text-muted"}`}>{s.due}: {fmtDay(lang, r.due_on)}</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={`mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(`Strojmebelboed ${refOf(r.id)}`)}`} className="btn-primary !min-h-11 !px-4 text-sm" aria-label={`${s.reply}: ${r.name}`}>{s.reply}</a>
        {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className={btn} aria-label={`${s.call}: ${r.name}`}>{s.call}</a>}
        <span className="mx-1 text-sm text-muted max-sm:mt-2 max-sm:basis-full">{s.moveTo}</span>
        {move(plus1, plus1 === addDays(day, 1) ? s.tomorrow : fmtDay(lang, plus1))}
        {move(plus7, fmtDay(lang, plus7))}
        <form action={moveDue} className="flex items-center gap-2" key={r.due_on}>
          <input type="hidden" name="id" value={r.id} />
          <input type="date" name="due" required min={day} defaultValue={r.due_on && !late ? r.due_on : undefined} aria-label={`${s.moveTo}: ${r.name}`} className="field !min-h-11 !w-auto !py-1 text-sm" />
          <button className={btn}>{s.move}</button>
        </form>
      </div>
    </li>
  );
}
