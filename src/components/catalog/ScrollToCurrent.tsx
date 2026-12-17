"use client";
import { useEffect, useRef, type ReactNode } from "react";

// A sideways-scrolling row: brings the current item (aria-current) into view on load.
export function ScrollToCurrent({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = ref.current;
    const cur = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (row && cur) row.scrollLeft = cur.offsetLeft - row.clientWidth / 2 + cur.offsetWidth / 2;
  }, []);
  return (
    <nav ref={ref} aria-label={label} className={className}>
      {children}
    </nav>
  );
}
