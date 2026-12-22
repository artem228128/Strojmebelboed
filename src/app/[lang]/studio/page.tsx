import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import Link from "next/link";
import { StudioForm } from "@/components/StudioForm";
import { Arrow } from "@/components/Arrow";
import { getDict } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(lang).studio.title, alternates: alternates(lang, "studio") };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = getDict(lang);
  return (
    <div className="wrap grid grid-cols-1 gap-12 py-14 lg:grid-cols-12 lg:py-20">
      <div className="lg:col-span-5">
        <h1 className="display text-[clamp(40px,3.4vw+14px,68px)] enter">{t.studio.title}</h1>
        <p className="lead enter enter-2 mt-5">{t.studio.lead}</p>
        <ol className="relative mt-10 space-y-5">
          <span className="absolute bottom-5 left-5 top-5 w-px bg-ink/15" aria-hidden />
          {t.studio.steps.map((s, i) => (
            <li key={s} className="relative flex items-center gap-4">
              <span className={`tnum grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold ring-[6px] ring-paper ${i === 0 ? "bg-ink text-white" : "border border-line bg-white"}`}>{i + 1}</span>
              <span className="font-medium">{s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-10 grid grid-cols-2 gap-3 max-lg:hidden">
          {[
            { href: `/${lang}/configurator`, title: t.home.home2.cfgCard },
            { href: `/${lang}/collections`, title: t.home.home2.collCard },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="card-link press group flex items-center justify-between gap-3 rounded-[var(--radius-md)] bg-white p-4 pl-5 font-medium">
              {c.title}
              <span className="spin-arrow grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper transition-colors group-hover:bg-ink group-hover:text-white" aria-hidden><Arrow diagonal /></span>
            </Link>
          ))}
        </div>
      </div>
      <div className="lg:col-span-6 lg:col-start-7"><StudioForm t={t} /></div>
    </div>
  );
}
