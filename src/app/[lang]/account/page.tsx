import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Projects } from "@/components/Projects";
import { StatusPill } from "@/components/account/StatusPill";
import { CloudProjects, LocalProjects, type CloudProject } from "@/components/account/CloudProjects";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { topicLabel } from "@/lib/pages";
import { currentUser, isStaff } from "@/lib/server/auth";
import { logout } from "@/lib/server/actions";
import { refOf, listMyRequests, listProjects, listVersions, type RequestRow } from "@/lib/server/repo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).auth.account, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap max-w-5xl py-10 lg:py-16">
      <Suspense fallback={<AccountSkeleton />}>
        <Account lang={lang} t={getDict(lang)} />
      </Suspense>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div aria-busy="true">
      <div className="skel h-14 w-2/3 max-w-md" />
      <div className="skel mt-10 h-24" />
      <div className="skel mt-4 h-24" />
      <span className="sr-only" role="status">Loading…</span>
    </div>
  );
}

async function Account({ lang, t }: { lang: Locale; t: Dict }) {
  const user = await currentUser();
  const next = `?next=${encodeURIComponent(`/${lang}/account`)}`;

  if (!user)
    return (
      <>
        <h1 className="display text-[clamp(40px,3.4vw+14px,68px)] enter">{t.auth.account}</h1>
        <div className="enter enter-2 mt-8 flex flex-col gap-5 rounded-[var(--radius-lg)] bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <p className="max-w-lg text-pretty text-muted">{t.acc.loginToSave}</p>
          <div className="flex shrink-0 gap-2">
            <Link href={`/${lang}/login${next}`} className="btn-primary">{t.auth.signIn}</Link>
            <Link href={`/${lang}/register${next}`} className="btn-ghost">{t.auth.signUp}</Link>
          </div>
        </div>
        <h2 className="mt-12 text-xl font-semibold">{t.acc.local}</h2>
        <Projects lang={lang} t={t} />
      </>
    );

  const versions = await listVersions(user.id);
  const projects: CloudProject[] = (await listProjects(user.id)).map((p) => {
    const c = JSON.parse(p.config) as { type?: string; width?: number; height?: number; depth?: number };
    return { id: p.id, name: p.name, type: c.type ?? "", size: `${c.width}×${c.height}×${c.depth} mm`, total: p.total, status: p.status, updatedAt: p.updated_at, versions: versions.filter((v) => v.project_id === p.id).slice(1, 11).map((v) => ({ n: v.n, total: v.total, at: v.created_at })) };
  });
  const requests = await listMyRequests(user);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(36px,3vw+14px,60px)] enter">{t.acc.hello.replace("{name}", user.name)}</h1>
          <p className="mt-2 text-muted">{user.email}{user.role !== "client" ? ` · ${t.staff.roles[user.role]}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStaff(user) && <Link href={`/${lang}/staff/today`} className="btn-primary">{t.auth.staff}</Link>}
          <form action={logout}>
            <input type="hidden" name="lang" value={lang} />
            <button className="btn-ghost">{t.auth.signOut}</button>
          </form>
        </div>
      </div>

      <section className="mt-12" aria-labelledby="h-projects">
        <h2 id="h-projects" className="mb-4 text-xl font-semibold">{t.acc.projects}</h2>
        <div className="space-y-4">
          <CloudProjects lang={lang} t={t} projects={projects} />
          <LocalProjects t={t} cloudIds={projects.map((p) => p.id)} />
        </div>
      </section>

      <section className="mt-12" aria-labelledby="h-requests">
        <h2 id="h-requests" className="mb-4 text-xl font-semibold">{t.acc.requests}</h2>
        {requests.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] bg-white">
            {requests.map((r) => <RequestItem key={r.id} r={r} lang={lang} t={t} />)}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-lg)] bg-white p-8 text-muted">{t.acc.noRequests}</p>
        )}
      </section>
    </>
  );
}

function RequestItem({ r, lang, t }: { r: RequestRow; lang: Locale; t: Dict }) {
  const payload = (r.payload ? JSON.parse(r.payload) : {}) as { order?: { qty: number; price: number }[]; room?: string; budget?: string; project?: { quote?: { total?: number } } };
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  const summary =
    r.kind === "order" && payload.order
      ? `${payload.order.reduce((s, i) => s + i.qty, 0)} × · ${eur(payload.order.reduce((s, i) => s + i.qty * i.price, 0))}`
      : r.kind === "configurator" && payload.project?.quote?.total
        ? eur(payload.project.quote.total)
        : [payload.room, payload.budget && `${t.staff.budget}: ${payload.budget}`].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6">
      <div className="min-w-0">
        <p className="font-medium">{r.topic ? topicLabel(r.topic, lang) : t.acc.kinds[r.kind]} <span className="tnum text-sm font-normal text-muted">№ {refOf(r.id)}</span></p>
        <p className="tnum mt-1 text-sm text-muted">
          {t.acc.sent}: {new Date(r.created_at).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" })}
          {summary ? ` · ${summary}` : ""}
        </p>
        {r.message && <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-muted">{r.message}</p>}
      </div>
      <StatusPill status={r.status} label={t.acc.rstatus[r.status]} />
    </li>
  );
}
