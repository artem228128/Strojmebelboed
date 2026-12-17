"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { quote } from "@/lib/configurator/engine";
import { useConfigurator, useHydrated } from "@/lib/configurator/store";
import type { Dict, Locale } from "@/i18n/dict";

export interface CloudProject { id: string; name: string; type: string; size: string; total: number; status: string; updatedAt: string }

const eur = (lang: string, v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);

export function CloudProjects({ lang, t, projects }: { lang: Locale; t: Dict; projects: CloudProject[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  if (!projects.length) return <p className="rounded-[var(--radius-lg)] bg-white p-8 text-muted">{t.account.empty}</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] bg-white">
      {projects.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{t.cfg.presets[p.type as keyof Dict["cfg"]["presets"]] ?? p.name} · {p.size}</p>
              <span className="badge">{t.acc.pstatus[p.status as keyof Dict["acc"]["pstatus"]] ?? p.status}</span>
            </div>
            <p className="tnum mt-1 text-sm text-muted">
              {t.acc.updated}: {new Date(p.updatedAt).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" })} · {eur(lang, p.total)}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/${lang}/configurator?project=${p.id}`} className="btn-primary">{t.acc.open}</Link>
            <button
              type="button"
              className="btn-ghost"
              disabled={busy === p.id}
              onClick={async () => {
                if (!window.confirm(`${t.acc.delete}: ${p.name}?`)) return;
                setBusy(p.id);
                await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
                useConfigurator.getState().remove(p.id);
                router.refresh();
                setBusy(null);
              }}
            >
              {t.acc.delete}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Projects saved only in this browser (from before signing in), with a button to move them into the account. */
export function LocalProjects({ t, cloudIds }: { t: Dict; cloudIds: string[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const projects = useConfigurator((s) => s.projects);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  if (!hydrated) return null;
  const local = projects.filter((p) => !cloudIds.includes(p.id));
  if (!local.length) return state === "done" ? <p role="status" className="text-sm text-[#2f8f46]">✓ {t.acc.imported}</p> : null;
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium">{t.acc.local}: {local.length}</p>
        <button
          type="button"
          className="btn-primary"
          disabled={state === "busy"}
          onClick={async () => {
            setState("busy");
            for (const p of local) {
              await fetch("/api/projects", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ id: p.id, name: p.name, config: p.config, total: quote(p.config).total }),
              });
            }
            setState("done");
            router.refresh();
          }}
        >
          {state === "busy" ? "…" : t.acc.importLocal}
        </button>
      </div>
      <ul className="mt-3 space-y-1 text-sm text-muted">
        {local.map((p) => (
          <li key={p.id}>{t.cfg.presets[p.config.type]} · {p.config.width}×{p.config.height}×{p.config.depth} mm</li>
        ))}
      </ul>
    </div>
  );
}
