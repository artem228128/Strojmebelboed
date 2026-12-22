import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import { designsFor } from "@/components/pages/designs";
import { TopicForm } from "@/components/pages/TopicForm";
import { isLocale, type Locale } from "@/i18n/dict";
import { collectionCards } from "@/lib/collections.server";
import { CATEGORIES, PAGES, pageUi } from "@/lib/pages";
import { alternates } from "@/lib/seo";

type P = Promise<{ lang: string }>;
const langOf = (raw: string) => (isLocale(raw) ? raw : "nl") as Locale;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const lang = langOf((await params).lang);
  return { title: PAGES.furniture.title[lang], description: PAGES.furniture.lead[lang], alternates: alternates(lang, "furniture") };
}

export default async function Page({ params }: { params: P }) {
  const lang = langOf((await params).lang);
  const p = PAGES.furniture;
  const ui = pageUi(lang);
  const cards = await collectionCards(lang);
  // A picture belongs to one card only: wardrobes and bedrooms share designs.
  const used = new Set<string>();
  const all = CATEGORIES.map((c) => {
    const image = designsFor(c, cards).find((d) => !used.has(d.id))?.id;
    if (image) used.add(image);
    return { ...c, image };
  });
  return (
    <div className="wrap py-10 sm:py-14 lg:py-20">
      <h1 className="display enter text-[clamp(36px,3.4vw+14px,68px)]">{p.title[lang]}</h1>
      <p className="lead enter enter-2 mt-4 max-w-2xl text-pretty sm:mt-5">{p.lead[lang]}</p>
      <div className="mt-7 flex flex-wrap gap-2">
        <Link href={`/${lang}/configurator`} className="btn-primary btn-lg btn-arrow">{ui.designSelf} <span className="ar" aria-hidden><Arrow /></span></Link>
        <a href="#request" className="btn-ghost btn-lg">{ui.leaveToUs}</a>
      </div>

      <h2 className="sr-only">{p.listTitle[lang]}</h2>
      <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {all.filter((c) => c.image).map((c, i) => (
          <li key={c.id} className="card-link press group relative overflow-hidden rounded-[var(--radius-md)] bg-white">
            <div className="m-1.5 mb-0 aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)] bg-cream sm:m-2 sm:mb-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/collections/${c.image}.webp`} alt="" width={1200} height={900} loading={i < 3 ? "eager" : "lazy"} className="zoom h-full w-full object-cover" />
            </div>
            <div className="p-4 sm:p-6">
              <h3 className="display text-xl sm:text-3xl"><Link href={`/${lang}/furniture/${c.id}`} className="after:absolute after:inset-0">{c.label[lang]}</Link></h3>
              <p className="mt-1.5 text-pretty text-sm text-muted max-sm:hidden">{c.text[lang]}</p>
            </div>
          </li>
        ))}
      </ul>
      <ul className="mt-6 grid grid-cols-1 border-t border-line sm:mt-8 md:grid-cols-2 md:gap-x-8">
        {all.filter((c) => !c.image).map((c) => (
          <li key={c.id} className="group relative flex items-center gap-4 border-b border-line py-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-medium"><Link href={`/${lang}/furniture/${c.id}`} className="after:absolute after:inset-0">{c.label[lang]}</Link></h3>
              <p className="mt-1 text-pretty text-sm text-muted">{c.text[lang]}</p>
            </div>
            <span className="spin-arrow grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white group-hover:bg-ink group-hover:text-white" aria-hidden><Arrow diagonal /></span>
          </li>
        ))}
      </ul>

      <div id="request" className="mx-auto mt-16 max-w-3xl scroll-mt-28 sm:mt-24"><TopicForm topic="furniture" lang={lang} /></div>
    </div>
  );
}
