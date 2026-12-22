import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import { COMPANY } from "@/lib/company";
import { NAV } from "@/lib/pages";
import { Logo } from "./Logo";

export function Footer({ lang, t }: { lang: Locale; t: Dict }) {
  const links = [
    ["furniture", NAV.furniture[lang]], ["catalog", t.catalog.nav],
    ["configurator", NAV.design[lang]], ["collections", t.nav.collections],
    ["ikea", NAV.ikea[lang]], ["studio", t.nav.studio],
    ["services", NAV.services[lang]], ["account", t.nav.account],
    ["business", NAV.business[lang]],
  ];
  return (
    <footer className="wrap pb-3 pt-3">
      <div className="rounded-[var(--radius-lg)] bg-walnut px-7 text-on-walnut-muted sm:px-10 lg:px-14">
      <div className="grid grid-cols-1 gap-10 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{t.footer.tagline}</p>
        </div>
        <nav className="grid grid-cols-[repeat(2,minmax(0,1fr))] content-start gap-x-6 gap-y-3 text-sm lg:col-span-5" aria-label="Footer">
          {links.map(([path, label]) => (
            <Link key={path} className="link block w-fit hover:text-on-walnut" href={`/${lang}/${path}`}>{label}</Link>
          ))}
        </nav>
        <div className="space-y-3 text-sm lg:col-span-3">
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
