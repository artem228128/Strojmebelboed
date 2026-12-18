import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LOCALES, getDict, isLocale, type Locale } from "@/i18n/dict";
import { COMPANY } from "@/lib/company";
import { DOCS, LEGAL, UPDATED, isDoc } from "@/lib/legal";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => DOCS.map((doc) => ({ lang, doc })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; doc: string }> }): Promise<Metadata> {
  const { lang, doc } = await params;
  if (!isLocale(lang) || !isDoc(doc)) return {};
  return { title: LEGAL[doc][lang].title, alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/legal/${doc}`])) } };
}

export default async function Page({ params }: { params: Promise<{ lang: string; doc: string }> }) {
  const { lang, doc } = await params;
  if (!isLocale(lang) || !isDoc(doc)) notFound();
  const t = getDict(lang);
  const L = LEGAL[doc][lang as Locale];
  const date = new Date(UPDATED).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
  const company = [COMPANY.legalName || COMPANY.brand, COMPANY.address, COMPANY.kvk && `KvK ${COMPANY.kvk}`, COMPANY.vat && `${t.legal.vat} ${COMPANY.vat}`, COMPANY.email, COMPANY.phone].filter(Boolean);
  return (
    <div className="wrap grid grid-cols-1 gap-10 py-14 lg:grid-cols-12 lg:py-20">
      <nav className="lg:col-span-3" aria-label={t.legal.nav}>
        <ul className="flex flex-wrap gap-2 lg:sticky lg:top-28 lg:flex-col lg:gap-1">
          {DOCS.map((d) => (
            <li key={d}>
              <Link href={`/${lang}/legal/${d}`} aria-current={d === doc ? "page" : undefined} className={`block rounded-[var(--radius-sm)] px-3 py-2 text-sm ${d === doc ? "bg-cream font-medium" : "text-muted hover:text-ink"}`}>
                {LEGAL[d][lang as Locale].title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="max-w-3xl lg:col-span-8">
        <h1 className="display text-[clamp(36px,3vw+14px,60px)]">{L.title}</h1>
        <p className="mt-2 text-sm text-muted">{t.legal.updated}: {date}</p>
        <p className="lead mt-6">{L.intro}</p>
        {L.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-ink/85">{p}</p>
            ))}
          </section>
        ))}
        {L.form && (
          <section className="mt-12 rounded-[var(--radius-md)] border border-line p-6">
            <h2 className="text-xl font-semibold tracking-tight">{L.form.h}</h2>
            <ul className="mt-4 space-y-3">
              {L.form.lines.map((l) => (
                <li key={l} className="border-b border-dashed border-line pb-3 text-ink/85">{l}</li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-12 border-t border-line pt-6 text-sm text-muted">
          <h2 className="mb-2 font-medium text-ink">{t.legal.company}</h2>
          {company.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </section>
      </article>
    </div>
  );
}
