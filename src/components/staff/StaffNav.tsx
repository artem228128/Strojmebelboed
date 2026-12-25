import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import { topicLabel } from "@/lib/pages";
import type { RequestRow } from "@/lib/server/repo";
import { priceTexts } from "@/lib/price-texts";
import { staffTexts } from "@/lib/staff-texts";

/** What a request is about: the page it came from, else its kind. */
export const titleOf = (r: Pick<RequestRow, "kind" | "topic">, lang: Locale, t: Dict) => (r.topic ? topicLabel(r.topic, lang) : t.acc.kinds[r.kind]);

export function StaffNav({ lang, t, active, admin }: { lang: Locale; t: Dict; active: "today" | "requests" | "users" | "catalog" | "prices"; admin: boolean }) {
  const tabs = [
    { key: "today", href: `/${lang}/staff/today`, label: staffTexts(lang).today },
    { key: "requests", href: `/${lang}/staff`, label: t.staff.requests },
    ...(admin ? [{ key: "catalog", href: `/${lang}/staff/catalog`, label: t.adm.catalog }, { key: "prices", href: `/${lang}/staff/prices`, label: priceTexts(lang).prices }, { key: "users", href: `/${lang}/staff/users`, label: t.staff.users }] : []),
  ];
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="display text-[clamp(32px,2.6vw+14px,52px)]">{t.staff.title}</h1>
      <nav className="flex flex-wrap gap-2" aria-label={t.staff.title}>
        {tabs.map((x) => (
          <Link key={x.key} href={x.href} className="chip" aria-current={active === x.key ? "page" : undefined}>{x.label}</Link>
        ))}
      </nav>
    </div>
  );
}

/** The four price screens under one tab. */
export function PriceNav({ lang, active }: { lang: Locale; active: "rules" | "list" | "ikea" | "kits" }) {
  const x = priceTexts(lang);
  const tabs = [["rules", ""], ["list", "/list"], ["ikea", "/ikea"], ["kits", "/kits"]] as const;
  return (
    <nav className="mb-6 flex flex-wrap gap-x-6 gap-y-1 border-b border-line" aria-label={x.prices}>
      {tabs.map(([k, p]) => (
        <Link key={k} href={`/${lang}/staff/prices${p}`} aria-current={active === k ? "page" : undefined} className={`-mb-px border-b-2 py-2.5 text-sm ${active === k ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink"}`}>{x[k]}</Link>
      ))}
    </nav>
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
