import type { Metadata } from "next";
import { Suspense } from "react";
import { fmtDate, NoAccess, StaffNav } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { currentUser } from "@/lib/server/auth";
import { changeRole } from "@/lib/server/actions";
import { adminCount, listUsers, ROLES } from "@/lib/server/repo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).staff.title, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Users lang={lang} t={getDict(lang)} />
      </Suspense>
    </div>
  );
}

async function Users({ lang, t }: { lang: Locale; t: Dict }) {
  const me = await currentUser();
  if (me?.role !== "admin") return <NoAccess lang={lang} t={t} />;
  const users = await listUsers();
  const lastAdmin = (await adminCount()) <= 1;
  return (
    <>
      <StaffNav lang={lang} t={t} active="users" admin />
      <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">{t.auth.name}</th>
              <th className="px-5 py-3 font-medium">{t.auth.email}</th>
              <th className="px-5 py-3 font-medium">{t.staff.created}</th>
              <th className="px-5 py-3 font-medium">{t.staff.role}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => {
              const locked = u.id === me.id && lastAdmin;
              return (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium">{u.name}</td>
                  <td className="px-5 py-3 text-muted">{u.email}</td>
                  <td className="tnum px-5 py-3 text-muted">{fmtDate(lang, u.created_at)}</td>
                  <td className="px-5 py-3">
                    <form action={changeRole} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <label className="sr-only" htmlFor={`role-${u.id}`}>{t.staff.role}</label>
                      <select id={`role-${u.id}`} name="role" defaultValue={u.role} disabled={locked} className="field h-10 w-auto py-0" title={locked ? t.staff.lastAdmin : undefined}>
                        {ROLES.map((r) => <option key={r} value={r}>{t.staff.roles[r]}</option>)}
                      </select>
                      {!locked && <button className="btn-ghost h-10 min-h-0 px-4">{t.staff.save}</button>}
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
