"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePending } from "./Pending";

type Props = {
  /** The current address without min, max and page. */
  base: string;
  min?: number;
  max?: number;
  floor: number;
  ceil: number;
  labels: { from: string; to: string; apply: string; title: string };
};

/** Price from–to, sent as min and max in the address, like the other filters. */
export function PriceRange({ base, min, max, floor, ceil, labels }: Props) {
  const router = useRouter();
  const ctx = usePending();
  const [lo, setLo] = useState(min === undefined ? "" : String(min));
  const [hi, setHi] = useState(max === undefined ? "" : String(max));
  const dirty = lo !== (min === undefined ? "" : String(min)) || hi !== (max === undefined ? "" : String(max));

  const go = () => {
    const url = new URL(base, "http://x");
    const a = Number(lo.replace(",", "."));
    const b = Number(hi.replace(",", "."));
    const [from, to] = lo && hi && a > b ? [b, a] : [a, b];
    if (lo && Number.isFinite(from) && from > floor) url.searchParams.set("min", String(from));
    if (hi && Number.isFinite(to) && to < ceil) url.searchParams.set("max", String(to));
    const to_ = url.pathname + (url.search || "");
    if (ctx) ctx.go(to_);
    else router.push(to_, { scroll: false });
  };

  const field = (value: string, set: (v: string) => void, label: string, placeholder: number) => (
    <label className="relative block min-w-0 flex-1">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted">{label}</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => set(e.target.value.replace(/[^\d.,]/g, ""))}
        placeholder={String(placeholder)}
        aria-label={`${labels.title} ${label}`}
        className="tnum h-11 w-full rounded-xl border border-line bg-paper pl-12 pr-3 text-[15px] text-ink outline-none transition-[border-color,box-shadow,background-color] placeholder:text-ink/35 hover:border-ink/25 focus:border-ink focus:bg-white focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ink)_10%,transparent)]"
      />
    </label>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <div className="flex items-center gap-2">
        {field(lo, setLo, labels.from, floor)}
        <span className="h-px w-2 shrink-0 bg-ink/30" aria-hidden />
        {field(hi, setHi, labels.to, ceil)}
      </div>
      <button
        type="submit"
        disabled={!dirty}
        className="mt-2.5 block h-10 w-full rounded-full bg-ink text-sm font-medium text-white transition-[opacity,transform] hover:bg-ink/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-0 disabled:h-0 disabled:mt-0"
      >
        {labels.apply}
      </button>
    </form>
  );
}
