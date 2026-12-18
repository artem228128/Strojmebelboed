import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";

export function StaffNav({ lang, t, active, admin }: { lang: Locale; t: Dict; active: "requests" | "users" | "catalog"; admin: boolean }) {
  const tabs = [
    { key: "requests", href: `/${lang}/staff`, label: t.staff.requests },
    ...(admin ? [{ key: "catalog", href: `/${lang}/staff/catalog`, label: t.adm.catalog }, { key: "users", href: `/${lang}/staff/users`, label: t.staff.users }] : []),
  ];
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="display text-[clamp(32px,2.6vw+14px,52px)]">{t.staff.title}</h1>
      <nav className="flex gap-2" aria-label={t.staff.title}>
        {tabs.map((x) => (
          <Link key={x.key} href={x.href} className="chip" aria-current={active === x.key ? "page" : undefined}>{x.label}</Link>
        ))}
      </nav>
    </div>
  );
}

export function NoAccess({ lang, t }: { lang: Locale; t: Dict }) {
  return (
    <div className="rounded-[var(--radius-lg)] bg-white p-8">
      <p className="text-muted">{t.staff.noAccess}</p>
      <Link href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/staff`)}`} className="btn-primary mt-5">{t.auth.signIn}</Link>
    </div>
  );
}

export const fmtDate = (lang: string, iso: string) => new Date(iso).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" });
