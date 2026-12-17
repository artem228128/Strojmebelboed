"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ComponentProps, type ReactNode } from "react";

// Filter, sort and page changes in a listing run as a transition; while it is pending the
// product grid shows its skeleton instead of stale results.
type Ctx = { pending: boolean; go: (href: string) => void };
const PendingCtx = createContext<Ctx | null>(null);

export function PendingProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (href: string) => start(() => router.push(href, { scroll: false }));
  return <PendingCtx.Provider value={{ pending, go }}>{children}</PendingCtx.Provider>;
}

export function usePending() {
  return useContext(PendingCtx);
}

export function PendingLink({ href, onClick, toTop = false, ...rest }: ComponentProps<typeof Link> & { href: string; toTop?: boolean }) {
  const ctx = usePending();
  return (
    <Link
      href={href}
      scroll={false}
      onClick={(e) => {
        onClick?.(e);
        if (!ctx || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        ctx.go(href);
        if (toTop) document.getElementById("listing-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
      {...rest}
    />
  );
}

export function PendingArea({ children, skeleton }: { children: ReactNode; skeleton: ReactNode }) {
  const pending = usePending()?.pending;
  return (
    <div aria-busy={pending || undefined}>
      {pending ? (
        <>
          <span className="sr-only" role="status">Loading…</span>
          {skeleton}
        </>
      ) : (
        children
      )}
    </div>
  );
}
