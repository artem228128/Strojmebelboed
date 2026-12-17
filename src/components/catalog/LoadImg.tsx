"use client";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

// A photo that shows a shimmering skeleton until it has loaded, then fades in.
// If the photo fails, a quiet "no photo" mark replaces the skeleton.
// The parent must be `relative` and give the image its size.
export function LoadImg({ className = "", alt = "", ...img }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  // An image already in the browser cache can finish before React attaches onLoad.
  useEffect(() => {
    const el = ref.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? "ready" : "error");
  }, [img.src]);

  return (
    <>
      {state === "loading" && <span className="skel pointer-events-none absolute inset-0 !rounded-[inherit]" aria-hidden />}
      {state === "error" && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-muted/60" aria-hidden>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-9 9" />
          </svg>
        </span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        alt={alt}
        {...img}
        onLoad={() => setState("ready")}
        onError={() => setState("error")}
        className={`${className} transition-opacity duration-500 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
