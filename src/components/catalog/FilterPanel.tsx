// The catalogue filters: one panel, shown as a sticky sidebar on wide screens and inside the
// collapsible "Filters" bar on phones. All links are computed by the page; this only draws them.
import type { Dict } from "@/i18n/dict";
import { PendingLink } from "./Pending";
import { PriceRange } from "./PriceRange";

export type FilterLink = { key: string; label: string; count?: number; on: boolean; href: string };
export type FilterData = {
  categories: FilterLink[];
  brands: FilterLink[];
  stock: { on: boolean; href: string };
  price: { base: string; min?: number; max?: number; floor: number; ceil: number } | null;
  facets: { key: string; title: string; open: boolean; links: FilterLink[] }[];
  applied: FilterLink[]; // active filters, each linking to the page without it
  resetHref: string | null;
};

const SHOWN = 6;

function Count({ n, on, fmt }: { n?: number; on?: boolean; fmt: Intl.NumberFormat }) {
  if (n === undefined) return null;
  return <span className={`tnum shrink-0 text-[13px] ${on ? "text-white/60" : "text-muted"}`}>{fmt.format(n)}</span>;
}

function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] border transition-colors ${on ? "border-ink bg-ink text-white" : "border-ink/25 bg-white group-hover/row:border-ink/60"}`}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" className={`transition-transform duration-150 ${on ? "scale-100" : "scale-0"}`}>
        <path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Group({ title, children, open = true, badge = 0 }: { title?: string; children: React.ReactNode; open?: boolean; badge?: number }) {
  if (!title) return <section className="border-t border-line px-5 py-4 first:border-t-0">{children}</section>;
  return (
    <details open={open} className="group/g border-t border-line first:border-t-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[15px] font-semibold text-ink transition-colors hover:text-oak-dark [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{title}</span>
          {badge > 0 && <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-oak px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="shrink-0 text-muted transition-transform duration-200 group-open/g:rotate-180" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

function Checklist({ links, t, fmt }: { links: FilterLink[]; t: Dict["catalog"]; fmt: Intl.NumberFormat }) {
  const sorted = [...links.filter((b) => b.on), ...links.filter((b) => !b.on)];
  const first = sorted.slice(0, SHOWN);
  const rest = sorted.slice(SHOWN);
  const row = (b: FilterLink) => {
    const dead = !b.on && b.count === 0;
    return (
      <li key={b.key}>
        <PendingLink
          href={b.href}
          aria-current={b.on ? "true" : undefined}
          aria-disabled={dead || undefined}
          className={`group/row -mx-2 flex min-h-10 items-center gap-3 rounded-[10px] px-2 text-[15px] transition-colors hover:bg-paper ${dead ? "pointer-events-none opacity-40" : ""}`}
        >
          <Check on={b.on} />
          <span className={`min-w-0 flex-1 truncate ${b.on ? "font-medium" : ""}`}>{b.label}</span>
          <Count n={b.count} fmt={fmt} />
        </PendingLink>
      </li>
    );
  };
  return (
    <>
      <ul>{first.map(row)}</ul>
      {rest.length > 0 && (
        <details className="group/more">
          <summary className="mt-1 inline-flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-oak-dark hover:text-ink [&::-webkit-details-marker]:hidden">
            <span className="group-open/more:hidden">{t.fx.showAll.replace("{n}", fmt.format(sorted.length))}</span>
            <span className="hidden group-open/more:inline">{t.fx.showLess}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="transition-transform group-open/more:rotate-180" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <ul className="no-scrollbar max-h-[320px] overflow-y-auto overscroll-contain">{rest.map(row)}</ul>
        </details>
      )}
    </>
  );
}

export function FilterPanel({ data, t, lang, resetButton = false }: { data: FilterData; t: Dict["catalog"]; lang: string; resetButton?: boolean }) {
  const fmt = new Intl.NumberFormat(lang);
  return (
    <div>
      {data.applied.length > 0 && (
        <div className="px-5 pb-1 pt-1">
          <p className="sr-only">{t.fx.applied}</p>
          <ul className="flex flex-wrap gap-1.5">
            {data.applied.map((a) => (
              <li key={a.key}>
                <PendingLink
                  href={a.href}
                  aria-label={`${t.fx.remove}: ${a.label}`}
                  className="group/chip inline-flex min-h-8 items-center gap-1.5 rounded-full bg-ink py-1 pl-3 pr-2 text-[13px] text-white transition-colors hover:bg-ink/85"
                >
                  <span className="max-w-[180px] truncate">{a.label}</span>
                  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-60 transition-opacity group-hover/chip:opacity-100" aria-hidden>
                    <path d="M6 6l8 8M14 6l-8 8" />
                  </svg>
                </PendingLink>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Group title={t.category}>
        <ul className="no-scrollbar -mx-2 max-h-[360px] space-y-0.5 overflow-y-auto overscroll-contain">
          {data.categories.map((c) => (
            <li key={c.key}>
              <PendingLink
                href={c.href}
                aria-current={c.on ? "true" : undefined}
                className={`flex min-h-10 items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-[15px] leading-snug transition-colors ${c.on ? "bg-ink font-medium text-white" : "hover:bg-paper"}`}
              >
                <span className="min-w-0">{c.label}</span>
                <Count n={c.count} on={c.on} fmt={fmt} />
              </PendingLink>
            </li>
          ))}
        </ul>
      </Group>

      <Group>
        <PendingLink href={data.stock.href} aria-current={data.stock.on ? "true" : undefined} className="group/row flex min-h-10 items-center justify-between gap-3 text-[15px]">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-ok" aria-hidden />
            {t.onlyInStock}
          </span>
          <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${data.stock.on ? "bg-ink" : "bg-line group-hover/row:bg-ink/25"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-[left] duration-200 ${data.stock.on ? "left-[18px]" : "left-0.5"}`} />
          </span>
        </PendingLink>
      </Group>

      {data.price && data.price.ceil > data.price.floor && (
        <Group title={t.fx.price} badge={data.price.min !== undefined || data.price.max !== undefined ? 1 : 0}>
          <PriceRange
            key={`${data.price.min}-${data.price.max}`}
            base={data.price.base}
            min={data.price.min}
            max={data.price.max}
            floor={data.price.floor}
            ceil={data.price.ceil}
            labels={{ from: t.fx.from, to: t.fx.to, apply: t.fx.apply, title: t.fx.price }}
          />
        </Group>
      )}

      {data.brands.length > 1 && (
        <Group title={t.brand} badge={data.brands.filter((b) => b.on).length}>
          <Checklist links={data.brands} t={t} fmt={fmt} />
        </Group>
      )}

      {data.facets.map((f) => (
        <Group key={f.key} title={f.title} open={f.open} badge={f.links.filter((l) => l.on).length}>
          <Checklist links={f.links} t={t} fmt={fmt} />
        </Group>
      ))}

      {resetButton && data.resetHref && (
        <div className="border-t border-line p-5">
          <PendingLink href={data.resetHref} className="btn-ghost w-full">{t.reset}</PendingLink>
        </div>
      )}
    </div>
  );
}
