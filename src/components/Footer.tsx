import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import { COMPANY } from "@/lib/company";
import { Logo } from "./Logo";

export function Footer({ lang, t }: { lang: Locale; t: Dict }) {
  return (
    <footer className="wrap pb-3 pt-3">
      <div className="rounded-[var(--radius-lg)] bg-walnut px-7 text-on-walnut-muted sm:px-10 lg:px-14">
      <div className="grid grid-cols-1 gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-6">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{t.footer.tagline}</p>
        </div>
        <nav className="space-y-3 text-sm md:col-span-3" aria-label="Footer">
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/configurator`}>{t.nav.configurator}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/catalog`}>{t.catalog.nav}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/collections`}>{t.nav.collections}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/studio`}>{t.nav.studio}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/account`}>{t.nav.account}</Link>
        </nav>
        <div className="space-y-3 text-sm md:col-span-3">
          <p className="text-on-walnut">{t.footer.contact}</p>
          {COMPANY.email ? <a className="link block w-fit hover:text-on-walnut" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> : null}
          {COMPANY.phone ? <p>{COMPANY.phone}</p> : null}
          <p>{COMPANY.address || "Nederland · EU"}</p>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/legal/privacy`}>{t.legal.privacy}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/legal/terms`}>{t.legal.terms}</Link>
          <Link className="link block w-fit hover:text-on-walnut" href={`/${lang}/legal/withdrawal`}>{t.legal.withdrawal}</Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-xs">
        <span translate="no">© {COMPANY.legalName || COMPANY.brand}</span>. {t.footer.rights}
        {COMPANY.kvk ? <span> · KvK {COMPANY.kvk}</span> : null}
        {COMPANY.vat ? <span> · {t.legal.vat} {COMPANY.vat}</span> : null}
      </div>
      </div>
    </footer>
  );
}
