"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePending } from "./Pending";

export function SortSelect({ label, options, value }: { label: string; options: { value: string; label: string }[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const ctx = usePending();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(sp.toString());
          if (e.target.value === "popular") next.delete("sort");
          else next.set("sort", e.target.value);
          next.delete("page");
          const s = next.toString();
          const to = s ? `${pathname}?${s}` : pathname;
          if (ctx) ctx.go(to);
          else router.push(to, { scroll: false });
        }}
        className="field !w-auto"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
