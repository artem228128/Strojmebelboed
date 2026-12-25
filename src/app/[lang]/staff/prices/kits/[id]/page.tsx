import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { KitForm } from "@/components/staff/KitForm";
import { partsText } from "@/lib/kits/model";
import { getKit } from "@/lib/kits/store.server";
import { NoAccess, PriceNav, StaffNav } from "@/components/staff/StaffNav";
import { getDict, isLocale, type Locale } from "@/i18n/dict";
import { priceTexts } from "@/lib/price-texts";
import { currentUser } from "@/lib/server/auth";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: priceTexts(isLocale(lang) ? lang : "nl").kits, robots: { index: false } };
}

// A placeholder so the static shell can be prerendered; real ids render at request time.
export async function generateStaticParams() {
  return [{ id: "new" }];
}

export default function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang);
  if ((await currentUser())?.role !== "admin") return <NoAccess lang={lang} t={t} />;
  const x = priceTexts(lang);
  const kit = id === "new" ? undefined : await getKit(id);
  if (id !== "new" && !kit) notFound();
  return (
    <>
      <StaffNav lang={lang} t={t} active="prices" admin />
      <PriceNav lang={lang} active="kits" />
      <KitForm lang={lang} x={x} id={kit?.id ?? "new"} names={kit?.data.names ?? {}} texts={kit?.data.texts ?? {}} parts={kit ? partsText(kit.data.parts) : ""} active={kit?.active ?? false} />
    </>
  );
}
