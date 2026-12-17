"use client";
import { useRouter } from "next/navigation";
import { quote } from "@/lib/configurator/engine";
import { useConfigurator, useHydrated } from "@/lib/configurator/store";
import type { Dict, Locale } from "@/i18n/dict";

export function Projects({ lang, t }: { lang: Locale; t: Dict }) {
  const { projects, load, remove } = useConfigurator();
  const router = useRouter();
  const mounted = useHydrated();
  if (!mounted) return null;
  if (!projects.length) return <p className="card mt-10 p-8 text-muted">{t.account.empty}</p>;
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  return (
    <ul className="card mt-10 divide-y divide-line">
      {projects.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="font-medium">{t.cfg.presets[p.config.type]} · {p.config.width}×{p.config.height}×{p.config.depth} mm</p>
            <p className="tnum mt-1 text-sm text-muted">{t.account.updated}: {new Date(p.updatedAt).toLocaleString(lang)} · {eur(quote(p.config).total)}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary" onClick={() => { load(p.id); router.push(`/${lang}/configurator`); }}>{t.account.open}</button>
            <button className="btn-ghost" onClick={() => { if (window.confirm(`${t.account.delete}?`)) remove(p.id); }}>{t.account.delete}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
