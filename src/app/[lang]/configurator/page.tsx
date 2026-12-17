import type { Metadata } from "next";
import { Suspense } from "react";
import { Configurator } from "@/components/configurator/Configurator";
import { getDict, type Locale } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).cfg.title };
}

async function WithPreset({ lang, searchParams }: { lang: string; searchParams: Promise<{ preset?: string; decor?: string; project?: string }> }) {
  const { preset, decor, project } = await searchParams;
  return <Configurator lang={lang as Locale} t={getDict(lang)} preset={preset} decor={decor} project={project} />;
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ preset?: string; decor?: string; project?: string }> }) {
  const { lang } = await params;
  return (
    <Suspense fallback={<div className="h-[70vh] bg-paper" />}>
      <WithPreset lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}
