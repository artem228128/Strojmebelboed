import { NAV } from "@/lib/pages";
import { SITE } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { Header } from "@/components/Header";
import { CookieNotice } from "@/components/CookieNotice";
import { Footer } from "@/components/Footer";
import { CartUI } from "@/components/catalog/CartUI";
import { LOCALES, getDict, isLocale, type Locale } from "@/i18n/dict";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });

export const viewport: Viewport = { themeColor: "#f6f6f4" };

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(lang);
  return {
    title: { default: `Strojmebelboed — ${t.home.eyebrow}`, template: "%s · Strojmebelboed" },
    description: t.home.lead,
    metadataBase: new URL(SITE),
  };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <html lang={lang} className={inter.variable}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="skip">{t.home.skip}</a>
        <Header lang={lang} t={{ ...t.nav, catalog: t.catalog.nav }} h={t.header} cartLabel={t.catalog.cart} auth={{ signIn: t.auth.signIn, account: t.auth.account }} sectionNames={Object.fromEntries(Object.entries(NAV).map(([k, v]) => [k, v[lang]])) as Record<keyof typeof NAV, string>} />
        <main id="main" className="flex-1">{children}</main>
        <Footer lang={lang} t={t} />
        <CookieNotice lang={lang} t={t} />
        <CartUI lang={lang as Locale} t={t.catalog} />
      </body>
    </html>
  );
}
