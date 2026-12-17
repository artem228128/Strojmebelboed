import type { Metadata } from "next";
import Link from "next/link";
import { PresetPreview } from "@/components/PresetPreview";
import { getDict } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).collections.title };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = getDict(lang).collections;
  return (
    <div className="wrap py-14 lg:py-20">
      <h1 className="display text-[clamp(40px,3.4vw+14px,68px)] enter">{t.title}</h1>
      <p className="lead enter enter-2 mt-5 max-w-2xl">{t.lead}</p>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {t.items.map((it) => (
          <div key={it.id} className="card card-link flex flex-col overflow-hidden">
            <div className="h-80 border-b border-line">
              <PresetPreview preset={it.id} ground="#f8f5ef" margin={1.12} />
            </div>
            <div className="flex flex-1 flex-col p-7">
              <h2 className="display text-3xl">{it.name}</h2>
              <p className="mt-3 flex-1 text-muted">{it.text}</p>
              <Link href={`/${lang}/configurator?preset=${it.id}`} className="btn-primary mt-6 self-start">{t.open} <span className="arrow" aria-hidden>→</span></Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
