import Link from "next/link";
import type { Locale } from "@/i18n/dict";
import { kitState } from "@/lib/kits/model";
import { kitLines, kitText, listKits } from "@/lib/kits/store.server";
import { kitTexts } from "@/lib/kits/texts";
import { onRequest } from "@/lib/pages";

/** Published kits. Nothing at all while there are none. */
export async function KitCards({ lang, max, heading }: { lang: Locale; max?: number; heading?: boolean }) {
  const all = await listKits().catch(() => []);
  const kits = max ? all.slice(0, max) : all;
  if (!kits.length) return null;
  const lines = await kitLines(kits, lang);
  const x = kitTexts(lang);
  return (
    <section className="mt-8 sm:mt-10" aria-label={x.title}>
      {heading && (
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold">{x.title}</h2>
          {all.length > kits.length && <Link href={`/${lang}/kits`} className="link text-sm">{x.all}</Link>}
        </div>
      )}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kits.map((k, i) => {
          const total = kitState(lines[i], new Set(), 1).total;
          return (
            <li key={k.id} className="card-link press relative flex flex-col rounded-[var(--radius-md)] bg-white p-5">
              <div className="flex gap-2" aria-hidden>
                {lines[i].filter((p) => p.image).slice(0, 4).map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.sku} src={p.image} alt="" loading="lazy" className="size-16 rounded-[var(--radius-sm)] object-contain mix-blend-multiply" />
                ))}
              </div>
              <h3 className="mt-4 text-lg font-medium"><Link href={`/${lang}/kits/${k.id}`} className="after:absolute after:inset-0">{kitText(k.data.names, lang)}</Link></h3>
              <p className="tnum mt-auto flex items-baseline justify-between gap-3 pt-3 text-sm text-muted">
                {x.parts.replace("{n}", String(k.data.parts.length))}
                <b className="text-base font-medium text-ink">{total === null ? onRequest[lang] : total.toLocaleString(lang, { style: "currency", currency: "EUR" })}</b>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
