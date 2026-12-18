// Development only: one design full screen, for rendering the collection pictures (scripts/shoot-collections.mjs).
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CollectionView } from "@/components/collections/CollectionView";
import { isLocale, type Locale } from "@/i18n/dict";
import { COLLECTIONS, collectionById, collectionConfig } from "@/lib/collections";
import { boardById } from "@/lib/configurator/materials";
import { getMaterials } from "@/lib/configurator/materials.server";

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ id: c.id }));
}

type Props = { params: Promise<{ lang: string; id: string }>; searchParams: Promise<{ open?: string; m?: string }> };

export default function Shot(props: Props) {
  return (
    <Suspense>
      <ShotBody {...props} />
    </Suspense>
  );
}

async function ShotBody({ params, searchParams }: Props) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const q = await searchParams;
  const { lang, id } = await params;
  const col = collectionById(id);
  if (!col || !isLocale(lang)) notFound();
  const m = await getMaterials(lang as Locale);
  const config = collectionConfig(col, m);
  return (
    <div className="fixed inset-0 z-[999]" style={{ background: col.ground }}>
      <CollectionView config={config} body={boardById(m, config.bodyDecor)} front={boardById(m, config.frontDecor)} ground={col.ground} interactive={false} margin={Number(q.m ?? 1.3)} doorsOpen={q.open === "1"} />
      <style>{"nextjs-portal{display:none!important}"}</style>
    </div>
  );
}
