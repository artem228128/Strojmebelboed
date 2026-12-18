"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Dict, Locale } from "@/i18n/dict";

// The site sets only a strictly necessary cookie, so no consent is needed (Telecommunicatiewet 11.7a);
// this is a notice, shown once. If analytics or other optional cookies are ever added, this must become a
// real choice that blocks them until the visitor agrees.
const KEY = "cookie-notice-seen";
const listeners = new Set<() => void>();
const seen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};

export function CookieNotice({ lang, t }: { lang: Locale; t: Dict }) {
  const hidden = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    seen,
    () => true,
  );
  if (hidden) return null;
  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    listeners.forEach((l) => l());
  };
  return (
    <div role="region" aria-label={t.legal.privacy} className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-[var(--radius-md)] border border-line bg-white/95 p-4 shadow-lg backdrop-blur sm:bottom-5">
      <p className="text-sm leading-relaxed">{t.legal.cookie}</p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <Link href={`/${lang}/legal/privacy`} className="btn-ghost !min-h-10 text-sm">{t.legal.cookieMore}</Link>
        <button onClick={close} className="btn-primary !min-h-10 text-sm">{t.legal.cookieOk}</button>
      </div>
    </div>
  );
}
