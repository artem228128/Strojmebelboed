"use client";
import { useEffect, useRef, useState } from "react";
import { LoadImg } from "./LoadImg";

// Product photo gallery: a swipeable strip of large photos (scroll-snap), arrows on
// desktop, thumbnails and dots that follow the strip, keyboard ← → when focused.
export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const n = images.length;

  // Track which slide is in view, whether moved by swipe, arrow or thumbnail.
  useEffect(() => {
    const el = strip.current;
    if (!el || n < 2) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [n]);

  const go = (i: number) => {
    const el = strip.current;
    if (!el) return;
    const to = (i + n) % n;
    el.scrollTo({ left: to * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setActive(to);
  };

  return (
    <div>
      <div className="group relative">
        <div
          ref={strip}
          tabIndex={n > 1 ? 0 : -1}
          role="region"
          aria-roledescription="carousel"
          aria-label={alt}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
          }}
          className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[var(--radius-md)] bg-cream"
        >
          {images.map((src, i) => (
            <div key={src} data-i={i} className="relative isolate grid h-full w-full shrink-0 snap-center place-items-center bg-cream" aria-roledescription="slide" aria-label={`${i + 1} / ${n}`}>
              <LoadImg src={src} alt={i === 0 ? alt : ""} width={800} height={800} loading={i === 0 ? "eager" : "lazy"} decoding="async" draggable={false} className="h-full w-full object-contain p-[8%] mix-blend-multiply" />
            </div>
          ))}
        </div>

        {n > 1 && (
          <>
            {(["prev", "next"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => go(active + (d === "next" ? 1 : -1))}
                aria-label={d === "next" ? "Next photo" : "Previous photo"}
                className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_8px_20px_-10px_rgba(0,0,0,.4)] transition-[opacity,transform] duration-200 active:scale-95 sm:grid sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 ${d === "next" ? "right-3" : "left-3"}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d={d === "next" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
                </svg>
              </button>
            ))}
            <span className="tnum absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium" aria-hidden>
              {active + 1} / {n}
            </span>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 sm:hidden" aria-hidden>
              {images.map((src, i) => (
                <span key={src} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-ink" : "w-1.5 bg-ink/25"}`} />
              ))}
            </div>
          </>
        )}
      </div>

      {n > 1 && (
        <ul className="no-scrollbar mt-3 hidden gap-3 overflow-x-auto sm:flex">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`${i + 1} / ${n}`}
                aria-current={i === active ? "true" : undefined}
                className={`tile relative isolate block h-20 w-20 overflow-hidden rounded-[var(--radius-sm)] transition-opacity after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border-2 after:transition-colors ${i === active ? "after:border-ink" : "opacity-70 after:border-transparent hover:opacity-100"}`}
              >
                <LoadImg src={src} alt="" width={160} height={160} loading="lazy" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
