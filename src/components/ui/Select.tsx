"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type Option<V extends string> = { value: V; label: string };

/**
 * A dropdown that looks like the rest of the site. The list is drawn in a portal so a scrolling panel
 * never clips it, opens upward when there is no room below, and follows the keyboard:
 * ↑ ↓ Home End to move, Enter or Space to pick, Esc or Tab to close, typing a letter jumps to it.
 */
export function Select<V extends string>({ value, options, onChange, label, size = "md", className = "" }: { value: V; options: Option<V>[]; onChange: (v: V) => void; label?: string; size?: "sm" | "md"; className?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const want = Math.min(320, options.length * 44 + 12);
    const down = below >= Math.min(want, 220) || below >= above;
    setPos({ left: r.left, width: Math.max(r.width, 200), maxH: Math.max(140, Math.min(want, down ? below : above)), ...(down ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }) });
  }, [options.length]);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    place();
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  };
  const pick = (i: number) => {
    onChange(options[i].value);
    close();
  };

  // The list follows the button while the page or panel scrolls; a click elsewhere closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!list.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, place]);

  useLayoutEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKey = (e: React.KeyboardEvent) => {
    const n = options.length;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "ArrowDown") setActive((a) => (a + 1) % n);
    else if (e.key === "ArrowUp") setActive((a) => (a - 1 + n) % n);
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(n - 1);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") return setOpen(false);
    else if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const j = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(k));
      const f = j >= 0 ? j : options.findIndex((o) => o.label.toLowerCase().startsWith(k));
      if (f >= 0) setActive(f);
      else return;
    } else return;
    e.preventDefault();
  };

  const sm = size === "sm";
  return (
    <>
      <button
        ref={btn}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-label={label}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKey}
        className={`group flex w-full items-center justify-between gap-3 rounded-xl border bg-white text-left transition-[border-color,box-shadow] duration-150 hover:border-ink/40 ${sm ? "min-h-9 px-3 text-[13px]" : "min-h-11 px-3.5 text-[15px]"} ${open ? "border-ink shadow-[0_0_0_3px_rgb(15_15_15/.08)]" : "border-line"} ${className}`}
      >
        <span className="min-w-0 truncate">{current?.label ?? ""}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && pos &&
        createPortal(
          <ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
            className={`thin-scroll fixed z-[90] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-1.5 shadow-[0_24px_48px_-20px_rgba(0,0,0,.35)] ${pos.top !== undefined ? "pop-down" : "pop-up"}`}
          >
            {options.map((o, i) => {
              const on = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${id}-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={on}
                  onPointerMove={() => setActive(i)}
                  onClick={() => pick(i)}
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-[14px] ${i === active ? "bg-paper" : ""} ${on ? "font-medium" : ""}`}
                >
                  <span>{o.label}</span>
                  {on && (
                    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-oak" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}
