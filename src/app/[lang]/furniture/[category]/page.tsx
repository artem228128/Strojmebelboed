import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/Arrow";
import { designsFor } from "@/components/pages/designs";
import { TopicForm } from "@/components/pages/TopicForm";
import { LOCALES, isLocale, type Locale } from "@/i18n/dict";
import { collectionCards } from "@/lib/collections.server";
import { CATEGORIES, PAGES, categoryById, onRequest, pageUi } from "@/lib/pages";
import { alternates } from "@/lib/seo";

type P = Promise<{ lang: string; category: string }>;
const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;

// Every category is prerendered; an unknown one must answer 404, so nothing is streamed before the check.
export const instant = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => CATEGORIES.map((c) => ({ lang, category: c.id })));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { lang: raw, category } = await params;
  const lang = langOf(raw);
  const c = categoryById(category);
  if (!c) return {};
  return { title: `${c.label[lang]} · ${PAGES.furniture.title[lang]}`, description: c.text[lang], alternates: alternates(lang, `furniture/${c.id}`) };
}

export default async function Page({ params }: { params: P }) {
  const { lang: raw, category } = await params;
  const lang = langOf(raw);
  const c = categoryById(category);
  if (!c) notFound();
  const ui = pageUi(lang);
  const designs = designsFor(c, await collectionCards(lang)).slice(0, 7);
  // The first design illustrates the page, the others are listed below.
  const [lead, ...more] = designs;
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  return (
    <div className="wrap py-8 sm:py-12">
      <Link href={`/${lang}/furniture`} className="link inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><span className="rotate-180" aria-hidden><Arrow size={14} /></span>{ui.allFurniture}</Link>
      <div className="mt-6 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <h1 className="display enter text-[clamp(36px,3.4vw+14px,68px)]">{c.label[lang]}</h1>
            <p className="lead enter enter-2 mt-4 text-pretty">{c.text[lang]}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              {c.preset && <Link href={`/${lang}/configurator?preset=${c.preset}`} className="btn-primary btn-lg btn-arrow">{ui.designSelf} <span className="ar" aria-hidden><Arrow /></span></Link>}
              <a href="#request" className={`${c.preset ? "btn-ghost" : "btn-primary"} btn-lg lg:!hidden`}>{ui.leaveToUs}</a>
            </div>
            {lead && (
              <Link href={`/${lang}/collections/${lead.id}`} aria-label={lead.name} className="group mt-8 block aspect-[4/3] overflow-hidden rounded-[var(--radius-md)] bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/collections/${lead.id}.webp`} alt={lead.title} width={1200} height={900} className="zoom h-full w-full object-cover" />
              </Link>
            )}
          </div>
        </div>
        <div id="request" className="scroll-mt-28 lg:col-span-6 lg:col-start-7"><TopicForm topic="furniture" lang={lang} initial={c.id} /></div>
      </div>

      {more.length > 0 && (
        <section className="mt-16 sm:mt-24" aria-labelledby="f-ex">
          <h2 id="f-ex" className="display text-3xl sm:text-4xl">{ui.examples}</h2>
          <p className="mt-3 max-w-2xl text-pretty text-sm text-muted">{ui.examplesNote}</p>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {more.map((d) => (
              <li key={d.id} className="card-link press group relative overflow-hidden rounded-[var(--radius-md)] bg-white">
                <div className="m-2 mb-0 aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)] bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/collections/${d.id}.webp`} alt="" width={1200} height={900} loading="lazy" className="zoom h-full w-full object-cover" />
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="display text-2xl"><Link href={`/${lang}/collections/${d.id}`} className="after:absolute after:inset-0">{d.name}</Link></h3>
                    <span className="tnum shrink-0 text-base font-medium">{d.price === null ? onRequest[lang] : `${ui.from} ${eur.format(Math.round(d.price / 10) * 10)}`}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{d.title}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
