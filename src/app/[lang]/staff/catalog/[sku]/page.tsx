import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NoAccess, StaffNav } from "@/components/staff/StaffNav";
import { ProductForm, type ProductInit } from "@/components/staff/ProductForm";
import { LOCALES, getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { loadEdits } from "@/lib/catalog/edits";
import { translatorFor } from "@/lib/catalog/i18n";
import { getBaseItems, sectionsOf } from "@/lib/catalog/source";
import { currentUser } from "@/lib/server/auth";
import { removeEdit } from "@/lib/server/catalog-actions";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).adm.catalog, robots: { index: false } };
}

// A placeholder so the static shell can be prerendered; real codes render at request time.
export async function generateStaticParams() {
  return [{ sku: "_" }];
}

type Params = Promise<{ lang: string; sku: string }>;
type SP = Promise<{ saved?: string }>;

export default async function Page({ params, searchParams }: { params: Params; searchParams: SP }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  return (
    <div className="wrap py-10 lg:py-14">
      <Suspense fallback={<div className="skel h-96" />}>
        <Editor lang={lang} t={getDict(lang)} params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const specsText = (s: [string, string][]) => s.map(([k, v]) => `${k}: ${v}`).join("\n");

async function Editor({ lang, t, params, searchParams }: { lang: Locale; t: Dict; params: Params; searchParams: SP }) {
  const me = await currentUser();
  if (me?.role !== "admin") return <NoAccess lang={lang} t={t} />;
  const a = t.adm;
  const sku = decodeURIComponent((await params).sku);
  const saved = (await searchParams).saved === "1";
  const base = await getBaseItems(lang);
  const sections = sectionsOf(base).map((s) => ({ id: s.id, name: s.name, subs: s.subs.map(({ id, name }) => ({ id, name })) }));
  const edit = (await loadEdits()).get(sku);

  let init: ProductInit;
  let title: string;
  let supplierPrice: string | undefined;
  if (sku === "new" || edit?.isNew) {
    const e = edit?.data;
    title = sku === "new" ? a.newTitle : e?.names?.[lang] || Object.values(e?.names ?? {})[0] || sku;
    init = {
      sku: sku === "new" ? "" : sku, isNew: true, names: e?.names ?? {}, autoNames: {}, price: e?.price ?? "", inStock: e?.inStock ?? true, hidden: edit?.hidden ?? false,
      brand: e?.brand ?? "", unit: e?.unit ?? "", images: e?.images ?? [], specs: specsText(e?.specs ?? []), section: e?.section?.id ?? "", sub: e?.sub?.id ?? "",
    };
  } else {
    const it = base.find((x) => x.sku === sku);
    if (!it) {
      return (
        <>
          <StaffNav lang={lang} t={t} active="catalog" admin />
          <p className="text-muted">{a.notFound}</p>
        </>
      );
    }
    const autoNames: ProductInit["autoNames"] = {};
    // Only this product is translated for the hints, not the whole catalogue in every language.
    for (const l of LOCALES) autoNames[l] = l === lang ? it.name : (await translatorFor(l))(it.original ?? it.name);
    const e = edit?.data ?? {};
    title = e.names?.[lang] || it.name;
    supplierPrice = it.price.toLocaleString(lang, { style: "currency", currency: "EUR" });
    init = {
      sku, isNew: false, names: e.names ?? {}, autoNames, price: e.price ?? it.price, inStock: e.inStock ?? it.inStock, hidden: edit?.hidden ?? false,
      brand: e.brand ?? it.brand, unit: e.unit ?? it.unit, images: e.images ?? it.images, specs: specsText(e.specs ?? it.specs), section: it.section.id, sub: it.sub?.id ?? "",
    };
  }

  return (
    <>
      <StaffNav lang={lang} t={t} active="catalog" admin />
      <Link href={`/${lang}/staff/catalog`} className="text-sm text-muted hover:text-ink">← {a.back}</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          {init.sku && <p className="text-sm text-muted">{a.sku}: {init.sku}</p>}
        </div>
        {init.sku && !init.hidden && <Link href={`/${lang}/catalog/p/${encodeURIComponent(init.sku)}`} className="btn-ghost" target="_blank">{a.view} ↗</Link>}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
        <ProductForm key={edit?.updatedAt ?? "base"} lang={lang} a={a} init={init} sections={sections} supplierPrice={supplierPrice} saved={saved} />
        {edit && (
          <aside>
            <form action={removeEdit} className="rounded-[var(--radius-lg)] bg-white p-6">
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="sku" value={sku} />
              {!edit.isNew && <p className="mb-3 text-sm text-muted">{a.resetHint}</p>}
              <button className="btn-ghost w-full">{edit.isNew ? a.del : a.reset}</button>
            </form>
          </aside>
        )}
      </div>
    </>
  );
}
