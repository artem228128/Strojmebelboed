import type { Metadata } from "next";
import { StudioForm } from "@/components/StudioForm";
import { getDict } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).studio.title };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = getDict(lang);
  return (
    <div className="wrap grid grid-cols-1 gap-12 py-14 lg:grid-cols-12 lg:py-20">
      <div className="lg:col-span-5">
        <h1 className="display text-[clamp(40px,3.4vw+14px,68px)] enter">{t.studio.title}</h1>
        <p className="lead enter enter-2 mt-5">{t.studio.lead}</p>
        <ol className="mt-10 border-t border-line">
          {t.studio.steps.map((s, i) => (
            <li key={s} className="flex items-center gap-5 border-b border-line py-4">
              <span className="display w-8 shrink-0 text-3xl text-oak">0{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="lg:col-span-6 lg:col-start-7"><StudioForm t={t} /></div>
    </div>
  );
}
