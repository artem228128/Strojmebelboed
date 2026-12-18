"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { LOCALES, isLocale, type Locale } from "@/i18n/dict";
import { deleteEdit, loadEdits, saveEdit, type Edit } from "@/lib/catalog/edits";
import { getBaseItems } from "@/lib/catalog/source";
import { currentUser } from "./auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (v: string) => {
  const n = Number(v.replace(",", "."));
  return v !== "" && Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : undefined;
};
/** Photo links: our own uploads, or https addresses. */
const images = (raw: string) => {
  try {
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter((u): u is string => typeof u === "string" && (/^\/api\/img\/catalog\/[\w./-]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/.test(u))).slice(0, 20);
  } catch {
    return [];
  }
};
const specs = (raw: string): [string, string][] =>
  raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 60)
    .map((l) => {
      const i = l.indexOf(":");
      return (i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, ""]) as [string, string];
    })
    .filter(([k, v]) => k && v)
    .map(([k, v]) => [k.slice(0, 100), v.slice(0, 300)]);
const specsText = (s: [string, string][]) => s.map(([k, v]) => `${k}: ${v}`).join("\n");
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function admin() {
  const u = await currentUser();
  if (u?.role !== "admin") throw new Error("forbidden");
  return u;
}

export type SaveState = { error?: "required" } | null;

/** Saves one product. For a supplier product only what differs from the supplier's data is kept. */
export async function saveProduct(_: SaveState, f: FormData): Promise<SaveState> {
  const user = await admin();
  const l = (isLocale(str(f, "lang")) ? str(f, "lang") : "nl") as Locale;
  const isNew = str(f, "isNew") === "1";
  const hidden = f.get("hidden") === "on";
  const names: Edit["names"] = {};
  for (const x of LOCALES) {
    const v = str(f, `name_${x}`).slice(0, 300);
    if (v) names[x] = v;
  }
  const price = num(str(f, "price"));
  const inStock = f.get("inStock") === "on";
  const brand = str(f, "brand").slice(0, 100);
  const unit = str(f, "unit").slice(0, 30);
  const imgs = images(str(f, "images"));
  const sp = specs(str(f, "specs"));

  let sku = str(f, "sku");
  let data: Edit;
  if (isNew) {
    const section = str(f, "section");
    const sub = str(f, "sub");
    if (!Object.keys(names).length || price === undefined || !section) return { error: "required" };
    if (!/^SMB-[A-Z0-9]{6}$/.test(sku)) sku = `SMB-${randomBytes(4).toString("hex").slice(0, 6).toUpperCase()}`;
    data = { names, price, inStock, brand, unit, images: imgs, specs: sp, section: { id: section, name: section }, sub: sub ? { id: sub, name: sub } : null };
    const prev = (await loadEdits()).get(sku);
    if (prev && !prev.isNew) return { error: "required" };
  } else {
    const base = (await getBaseItems(l)).find((x) => x.sku === sku);
    if (!base) return { error: "required" };
    data = {};
    if (Object.keys(names).length) data.names = names;
    if (price !== undefined && price !== base.price) data.price = price;
    if (inStock !== base.inStock) data.inStock = inStock;
    if (brand !== base.brand) data.brand = brand;
    if (unit !== base.unit) data.unit = unit;
    if (!same(imgs, base.images)) data.images = imgs;
    if (!same(specs(specsText(base.specs)), sp)) data.specs = sp;
    if (!Object.keys(data).length && !hidden) {
      await deleteEdit(sku);
      updateTag("catalog");
      redirect(`/${l}/staff/catalog/${encodeURIComponent(sku)}?saved=1`);
    }
  }
  await saveEdit(sku, data, { isNew, hidden, by: user.id });
  updateTag("catalog");
  redirect(`/${l}/staff/catalog/${encodeURIComponent(sku)}?saved=1`);
}

/** Undoes every change to a supplier product, or deletes a product added by hand. */
export async function removeEdit(f: FormData) {
  await admin();
  const l = isLocale(str(f, "lang")) ? str(f, "lang") : "nl";
  const sku = str(f, "sku");
  const row = (await loadEdits()).get(sku);
  await deleteEdit(sku);
  updateTag("catalog");
  redirect(row?.isNew ? `/${l}/staff/catalog` : `/${l}/staff/catalog/${encodeURIComponent(sku)}`);
}

/** Hides or shows a product straight from the list. Showing a product with no other change drops its row. */
export async function toggleHidden(f: FormData) {
  const user = await admin();
  const sku = str(f, "sku");
  if (!sku) return;
  const row = (await loadEdits()).get(sku);
  const hide = !row?.hidden;
  if (!hide && row && !row.isNew && !Object.keys(row.data).length) await deleteEdit(sku);
  else await saveEdit(sku, row?.data ?? {}, { isNew: row?.isNew ?? false, hidden: hide, by: user.id });
  updateTag("catalog");
}
