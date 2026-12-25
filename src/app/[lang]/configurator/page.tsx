import type { Metadata } from "next";
import { alternates } from "@/lib/seo";
import { connection } from "next/server";
import { Suspense } from "react";
import { Configurator } from "@/components/configurator/Configurator";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { collectionById, collectionConfig } from "@/lib/collections";
import { currentRules } from "@/lib/pricing/store.server";
import { getMaterials } from "@/lib/configurator/materials.server";
import { publicMaterials, quote } from "@/lib/configurator/pricing.server";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(lang).cfg.title, alternates: alternates(lang, "configurator") };
}

async function WithPreset({ lang, searchParams }: { lang: string; searchParams: Promise<{ preset?: string; decor?: string; project?: string; request?: string; d?: string; v?: string }> }) {
  const { preset, decor, project, request, d, v } = await searchParams;
  await connection(); // prices are read as they are now
  const l = (isLocale(lang) ? lang : "nl") as Locale;
  const materials = await getMaterials(l);
  // ?preset=<collection id> opens a designer collection with its decors.
  const col = preset ? collectionById(preset) : undefined;
  const initial = col ? collectionConfig(col, materials) : undefined;
  return <Configurator lang={l} t={getDict(lang)} preset={preset} initial={initial} decor={decor} project={project} request={request} share={d} version={v} estimate={initial ? quote(initial, materials, await currentRules()) : undefined} materials={publicMaterials(materials)} />;
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ preset?: string; decor?: string; project?: string; request?: string; d?: string; v?: string }> }) {
  const { lang } = await params;
  return (
    <Suspense fallback={<div className="h-[70vh] bg-paper" />}>
      <WithPreset lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}
