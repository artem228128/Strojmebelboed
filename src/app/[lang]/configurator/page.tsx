import type { Metadata } from "next";
import { Suspense } from "react";
import { Configurator } from "@/components/configurator/Configurator";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { collectionById, collectionConfig } from "@/lib/collections";
import { getMaterials } from "@/lib/configurator/materials.server";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).cfg.title };
}

async function WithPreset({ lang, searchParams }: { lang: string; searchParams: Promise<{ preset?: string; decor?: string; project?: string }> }) {
  const { preset, decor, project } = await searchParams;
  const l = (isLocale(lang) ? lang : "nl") as Locale;
  const materials = await getMaterials(l);
  // ?preset=<collection id> opens a designer collection with its decors.
  const col = preset ? collectionById(preset) : undefined;
  const initial = col ? collectionConfig(col, materials) : undefined;
  return <Configurator lang={l} t={getDict(lang)} preset={preset} initial={initial} decor={decor} project={project} materials={materials} />;
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ preset?: string; decor?: string; project?: string }> }) {
  const { lang } = await params;
  return (
    <Suspense fallback={<div className="h-[70vh] bg-paper" />}>
      <WithPreset lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}
