"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { LOCALES, isLocale } from "@/i18n/dict";
import { getMaterials } from "@/lib/configurator/materials.server";
import { getCosts } from "@/lib/catalog/source";
import { OPENINGS, PARTS, SERIES, isDrilled, type FrontPart, type Opening, type Series } from "@/lib/ikea/model";
import { addReference, toggleReference } from "@/lib/ikea/refs.server";
import { readParts, type KitData, type KitError } from "@/lib/kits/model";
import { getKit, saveKit } from "@/lib/kits/store.server";
import { checkRules, type RulesCheck } from "@/lib/pricing/check.server";
import { NUMBERS, type NumberKey, type Rules } from "@/lib/pricing/rules";
import { currentRules, getPriceList, publishDraft, publishRules, restoreList } from "@/lib/pricing/store.server";
import type { Report } from "@/lib/pricing/list";
import { currentUser } from "./auth";

async function admin() {
  const u = await currentUser();
  if (u?.role !== "admin") throw new Error("forbidden");
  return u;
}
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const langOf = (f: FormData) => (isLocale(str(f, "lang")) ? str(f, "lang") : "nl");
const repriced = () => {
  updateTag("prices");
  updateTag("catalog");
};

/** Only the known fields, with the right types: what arrives comes from a browser. */
function readRules(v: unknown): Rules {
  const o = (v ?? {}) as Record<string, unknown>;
  const amount = (x: unknown) => (x === null || x === "" || x === undefined ? null : Number(x));
  const zones = Array.isArray(o.zones) ? (o.zones as Record<string, unknown>[]).slice(0, 100) : [];
  return {
    ...(Object.fromEntries((Object.keys(NUMBERS) as NumberKey[]).map((k) => [k, o[k] === null || o[k] === "" ? NaN : Number(o[k])])) as Record<NumberKey, number>),
    method: o.method === "margin" ? "margin" : "markup",
    checkedUntil: typeof o.checkedUntil === "string" && o.checkedUntil ? o.checkedUntil : null,
    zones: zones.map((z) => ({ name: String(z.name ?? "").trim().slice(0, 60), from: Number(z.from), to: Number(z.to), delivery: amount(z.delivery), assembly: amount(z.assembly) })),
  };
}

export type RulesAnswer = { check: RulesCheck; published?: number; error?: "conflict" | "confirm" };
/** Tries the rules out; with `publish` also puts them live, if every check passes. */
export async function submitRules(input: { rules: unknown; base: number; note: string; publish: boolean; confirmed: boolean }): Promise<RulesAnswer> {
  const me = await admin();
  const rules = readRules(input.rules);
  const current = await currentRules(true);
  const check = checkRules(rules, current, await getMaterials("nl", true));
  if (current.rev !== input.base) return { check, error: "conflict" };
  if (!input.publish || check.errors.length || !check.formula || check.low) return { check };
  if (check.big && !input.confirmed) return { check, error: "confirm" };
  if (!(await publishRules(input.base, rules, me.id, String(input.note ?? "").trim().slice(0, 300) || null))) return { check, error: "conflict" };
  repriced();
  revalidatePath("/[lang]/staff/prices", "page");
  return { check, published: input.base + 1 };
}

export async function publishList(f: FormData) {
  await admin();
  const back = `/${langOf(f)}/staff/prices/list`;
  const id = str(f, "id");
  const d = await getPriceList(id);
  if (!d || d.rev !== null) redirect(back);
  const report = JSON.parse(d.report) as Report;
  if (report.bigCount && f.get("ok") !== "on") redirect(`${back}?draft=${id}`);
  if (!(await publishDraft(id))) redirect(`${back}?draft=${id}&error=conflict`);
  repriced();
  redirect(`${back}?done=1`);
}
export async function restorePriceList(f: FormData) {
  const me = await admin();
  const back = `/${langOf(f)}/staff/prices/list`;
  if (!(await restoreList(Number(f.get("rev")), me.id))) redirect(`${back}?error=conflict`);
  repriced();
  redirect(`${back}?done=1`);
}

export async function saveReference(f: FormData) {
  const me = await admin();
  const back = `/${langOf(f)}/staff/prices/ikea`;
  const [series, part, opening] = [str(f, "series") as Series, str(f, "part") as FrontPart, str(f, "opening") as Opening];
  const n = (k: string) => Number(str(f, k).replace(",", "."));
  const [nw, nh, w, h] = [n("nw"), n("nh"), n("w"), n("h")];
  const [template, source] = [str(f, "template", 80), str(f, "source", 200)];
  const size = (v: number) => v >= 20 && v <= 4000;
  // The finished front is never larger than its place, and not much smaller: more is a typing mistake.
  const near = (v: number, nominal: number) => v <= nominal + 5 && v >= nominal - 40;
  if (!SERIES.includes(series) || !PARTS.includes(part) || !isDrilled(part) || !OPENINGS.includes(opening) || !Number.isInteger(nw) || !Number.isInteger(nh) || ![nw, nh, w, h].every(size) || !near(w, nw) || !near(h, nh) || !template || !source) redirect(`${back}?error=1`);
  await addReference({ series, part, opening, nominal_w: nw, nominal_h: nh, width: w, height: h, module: str(f, "module", 60) || null, template, source }, me.id);
  redirect(back);
}
export async function switchReference(f: FormData) {
  await admin();
  await toggleReference(str(f, "id"));
  revalidatePath("/[lang]/staff/prices/ikea", "page");
}

export type KitAnswer = { errors: KitError[]; empty: boolean } | null;
export async function submitKit(input: { id: string; lang: string; names: KitData["names"]; texts: KitData["texts"]; parts: string; active: boolean }): Promise<KitAnswer> {
  const me = await admin();
  const known = new Set((await getCosts()).map((x) => x.sku));
  const { parts, errors } = readParts(String(input.parts).slice(0, 20_000), known);
  const texts = (o: KitData["names"], max: number) => Object.fromEntries(LOCALES.map((l) => [l, String(o?.[l] ?? "").trim().slice(0, max)]).filter(([, v]) => v)) as KitData["names"];
  const names = texts(input.names, 200);
  const empty = !Object.keys(names).length || !parts.length;
  if (errors.length || empty) return { errors, empty };
  const id = input.id !== "new" && (await getKit(input.id)) ? input.id : randomUUID().slice(0, 8);
  await saveKit({ id, data: { names, texts: texts(input.texts, 2000), parts }, active: !!input.active }, me.id);
  redirect(`/${isLocale(input.lang) ? input.lang : "nl"}/staff/prices/kits`);
}
