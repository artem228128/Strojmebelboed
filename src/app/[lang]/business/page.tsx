import type { Metadata } from "next";
import { TopicPage } from "@/components/pages/TopicPage";
import { isLocale, type Locale } from "@/i18n/dict";
import { PAGES } from "@/lib/pages";
import { alternates } from "@/lib/seo";

type P = Promise<{ lang: string }>;
const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const lang = langOf((await params).lang);
  return { title: PAGES.business.title[lang], description: PAGES.business.lead[lang], alternates: alternates(lang, "business") };
}

export default async function Page({ params }: { params: P }) {
  return <TopicPage topic="business" lang={langOf((await params).lang)} />;
}
