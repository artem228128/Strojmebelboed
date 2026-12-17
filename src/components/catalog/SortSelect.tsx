"use client";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePending } from "./Pending";

type Option = { value: string; label: string };

/** Sort order as a pill button with its own menu: the current order shows on the button, a tick marks it in the list. */
export function SortSelect({ label, options, value }: { label: string; options: Option[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const ctx = usePending();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) items.current[active]?.focus();
  }, [open, active]);

  const choose = (v: string) => {
    setOpen(false);
    button.current?.focus();
    if (v === value) return;
    const next = new URLSearchParams(sp.toString());
    if (v === "popular") next.delete("sort");
    else next.set("sort", v);
    next.delete("page");
    const s = next.toString();
    const to = s ? `${pathname}?${s}` : pathname;
    if (ctx) ctx.go(to);
    else router.push(to, { scroll: false });
  };

  const openAt = (i: number) => {
    setActive(i);
    setOpen(true);
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => (open ? setOpen(false) : openAt(Math.max(0, options.indexOf(current))))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openAt(Math.max(0, options.indexOf(current)));
          }
        }}
        className={`group inline-flex h-11 items-center gap-2 rounded-full border bg-white pl-3.5 pr-3 text-sm transition-[border-color,box-shadow,transform] duration-150 hover:border-ink/30 active:scale-[0.98] ${open ? "border-ink shadow-[0_0_0_3px_color-mix(in_oklab,var(--ink)_10%,transparent)]" : "border-line"}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-oak" aria-hidden>
          <path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" />
        </svg>
        <span className="hidden text-muted sm:inline">{label}:</span>
        <span className="font-medium text-ink">{current.label}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-label={label}
          className="absolute right-0 top-[calc(100%+8px)] z-30 min-w-[220px] origin-top-right animate-[sort-in_140ms_ease-out] rounded-2xl border border-line bg-white p-1.5 shadow-[0_18px_40px_-12px_rgba(20,18,14,0.25)]"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setOpen(false);
              button.current?.focus();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => (i + 1) % options.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i - 1 + options.length) % options.length);
            } else if (e.key === "Home") {
              e.preventDefault();
              setActive(0);
            } else if (e.key === "End") {
              e.preventDefault();
              setActive(options.length - 1);
            } else if (e.key === "Tab") {
              setOpen(false);
            }
          }}
        >
          {options.map((o, i) => {
            const on = o.value === current.value;
            return (
              <button
                key={o.value}
                ref={(el) => {
                  items.current[i] = el;
                }}
                type="button"
                role="option"
                aria-selected={on}
                tabIndex={i === active ? 0 : -1}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o.value)}
                className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-xl px-3 text-left text-sm outline-none transition-colors ${i === active ? "bg-paper" : ""} ${on ? "font-medium text-ink" : "text-ink/80"}`}
              >
                {o.label}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={on ? "text-oak" : "invisible"} aria-hidden>
                  <path d="M5 12.5 10 17 19 7" />
                </svg>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
