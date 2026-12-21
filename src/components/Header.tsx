"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { LOCALES, LOCALE_NAMES, type Dict, type Locale } from "@/i18n/dict";
import { CartLink } from "./catalog/CartLink";
import { LoadImg } from "./catalog/LoadImg";
import { refreshMe, useMe } from "./auth/useMe";
import { Logo } from "./Logo";

interface Sec { id: string; name: string; count: number; image: string | null; subs: { id: string; name: string; count: number }[] }

export function Header({ lang, t, h, cartLabel, auth }: { lang: Locale; t: Dict["nav"] & { catalog: string }; h: Dict["header"]; cartLabel: string; auth: { signIn: string; account: string } }) {
  const me = useMe().user;
  // Signing in, signing up and signing out all leave these pages: re-check the session then.
  const lastPath = useRef<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const [tree, setTree] = useState<{ lang: Locale; sections: Sec[] } | null>(null);
  const sections = tree?.lang === lang ? tree.sections : null;
  const [active, setActive] = useState(0);
  const megaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lastPath.current && /\/(login|register|account)$/.test(lastPath.current)) void refreshMe();
    lastPath.current = pathname;
  }, [pathname]);
  const rest = pathname.split("/").slice(2).join("/");

  // The catalogue tree is loaded ahead of the first click: from this tab's storage at once, else
  // fetched once the page is idle (or the pointer nears the button), so the menu opens with no wait.
  const loading = useRef<string | null>(null);
  const loadSections = useCallback(() => {
    if (loading.current === lang) return;
    loading.current = lang;
    const key = `mega-sections:${lang}`;
    const done = (list: Sec[]) => setTree({ lang, sections: list });
    let saved: Sec[] | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) ?? "null"); } catch {}
    if (saved) return void Promise.resolve(saved).then(done);
    fetch(`/api/catalog/sections?lang=${lang}`)
      .then((r) => r.json())
      .then((d) => {
        done(d.sections);
        try { sessionStorage.setItem(key, JSON.stringify(d.sections)); } catch {}
      })
      .catch(() => { loading.current = null; done([]); });
  }, [lang]);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(loadSections, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = setTimeout(loadSections, 800);
    return () => clearTimeout(id);
  }, [loadSections]);

  useEffect(() => {
    if (!mega) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMega(false);
    const onClick = (e: MouseEvent) => megaRef.current && !megaRef.current.contains(e.target as Node) && setMega(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [mega]);

  // close menus on navigation
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setMega(false);
    setMenu(false);
  }

  const links = [
    { href: `/${lang}/configurator`, label: t.configurator },
    { href: `/${lang}/collections`, label: t.collections },
    { href: `/${lang}/studio`, label: t.studio },
  ];
  const sec = sections?.[active];

  return (
    <>
      {/* utility bar */}
      <div className="hidden border-b border-line text-[13px] text-muted md:block">
        <div className="wrap flex h-10 items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              {h.location}
            </span>
            <Link href={`/${lang}/studio`} className="hover:text-ink">{h.callback}</Link>
            <Link href={`/${lang}/studio`} className="hover:text-ink">{h.delivery}</Link>
          </div>
          <div className="flex items-center gap-6">
            {!me && <Link href={`/${lang}/account`} className="hover:text-ink">{h.projects}</Link>}
            <Link href={me ? `/${lang}/account` : `/${lang}/login`} className="font-medium text-ink hover:underline">{me ? me.name : auth.signIn}</Link>
            <div className="flex items-center gap-1" role="group" aria-label="Language">
              {LOCALES.map((l) => (
                <Link key={l} href={`/${l}/${rest}`} hrefLang={l} aria-current={l === lang ? "true" : undefined} className={`rounded-full px-2 py-0.5 font-medium ${l === lang ? "bg-ink text-white" : "hover:text-ink"}`}>
                  {LOCALE_NAMES[l]}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* floating bar */}
      <header className="sticky top-0 z-40 pt-3" ref={megaRef}>
        <div className="wrap">
          <div className="flex h-16 items-center gap-3 rounded-full bg-walnut/95 pl-5 pr-2 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,.6)] backdrop-blur-md lg:gap-4">
            <Link href={`/${lang}`} aria-label="Strojmebelboed" className="flex h-11 shrink-0 items-center rounded-full">
              <Logo light compact />
            </Link>
            <button
              type="button"
              onClick={() => { loadSections(); setMega(!mega); }}
              onPointerEnter={loadSections}
              onFocus={loadSections}
              aria-expanded={mega}
              aria-controls="mega"
              className="ml-2 hidden h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-[#e9e9e6] md:inline-flex"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                {mega ? <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.6" /> : [1, 6, 11].flatMap((y) => [1, 6, 11].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1" />))}
              </svg>
              {h.catalogBtn}
            </button>
            <form
              role="search"
              className="hidden min-w-0 flex-1 md:flex"
              onSubmit={(e) => {
                e.preventDefault();
                const q = new FormData(e.currentTarget).get("q")?.toString().trim();
                router.push(`/${lang}/catalog/all${q ? `?q=${encodeURIComponent(q)}` : ""}`);
              }}
            >
              <label htmlFor="hdr-q" className="sr-only">{h.searchBtn}</label>
              <div className="flex h-11 w-full items-center rounded-full bg-white/10 pl-4 pr-1 transition-colors focus-within:bg-white/15">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 opacity-60" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
                <input id="hdr-q" name="q" type="search" autoComplete="off" placeholder={h.searchPh} className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-white placeholder:text-white/50 focus:outline-none" />
              </div>
            </form>
            <nav className="hidden items-center gap-5 text-sm xl:flex" aria-label="Main">
              {links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined} className={`whitespace-nowrap transition-colors hover:text-white ${pathname.startsWith(l.href) ? "text-white" : "text-white/65"}`}>
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1 md:ml-0">
              <Link
                href={me ? `/${lang}/account` : `/${lang}/login`}
                aria-label={me ? `${auth.account}: ${me.name}` : auth.signIn}
                title={me ? me.name : auth.signIn}
                className="relative grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-white/10"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" /></svg>
                {me && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#2f8f46] ring-2 ring-walnut" aria-hidden />}
              </Link>
              <CartLink lang={lang} label={cartLabel} />
              <button type="button" className="mr-1.5 grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 xl:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} aria-controls="mobile-nav">
                <svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  {menu ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 8h16M3 14h16" />}
                </svg>
              </button>
            </div>
          </div>

          {mega && (
            <div id="mega" className="mt-2 hidden overflow-hidden rounded-[var(--radius-md)] bg-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.45)] md:grid md:grid-cols-[300px_1fr]">
              <ul className="no-scrollbar max-h-[70vh] overflow-y-auto border-r border-line p-2">
                {sections === null && <li className="p-4 text-sm text-muted">…</li>}
                {sections?.map((s, i) => (
                  <li key={s.id}>
                    <Link
                      href={`/${lang}/catalog/${s.id}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] ${i === active ? "bg-paper" : ""}`}
                    >
                      <span className="min-w-0">{s.name}</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 opacity-40" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="p-8">
                {sec && (
                  <>
                    <div className="flex items-baseline justify-between gap-4">
                      <Link href={`/${lang}/catalog/${sec.id}`} className="display text-3xl hover:underline">{sec.name}</Link>
                      <Link href={`/${lang}/catalog/all`} className="text-sm text-muted hover:text-ink">{h.allSections} →</Link>
                    </div>
                    <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_220px]">
                      <ul className="grid grid-cols-1 content-start gap-x-8 gap-y-1 sm:grid-cols-2">
                        {sec.subs.map((sub) => (
                          <li key={sub.id}>
                            <Link href={`/${lang}/catalog/${sec.id}?sub=${sub.id}`} className="flex justify-between gap-3 border-b border-line py-2.5 text-[15px] hover:text-oak-dark">
                              <span>{sub.name}</span>
                              <span className="tnum text-sm text-muted">{sub.count}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      {sec.image && (
                        <div className="tile relative isolate hidden aspect-square overflow-hidden lg:block">
                          <LoadImg key={sec.image} src={sec.image} alt="" className="h-full w-full object-contain p-4 mix-blend-multiply" />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {menu && (
            <nav id="mobile-nav" className="mt-2 rounded-[var(--radius-md)] bg-white p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,.45)] xl:hidden" aria-label="Main">
              <form action={`/${lang}/catalog/all`} role="search" className="mb-2 flex gap-2 md:hidden">
                <input name="q" type="search" placeholder={h.searchPh} aria-label={h.searchBtn} className="field" />
              </form>
              {[{ href: `/${lang}/catalog`, label: t.catalog }, ...links, ...(me ? [{ href: `/${lang}/account`, label: `${auth.account} · ${me.name}` }] : [{ href: `/${lang}/account`, label: h.projects }, { href: `/${lang}/login`, label: auth.signIn }])].map((l) => (
                <Link key={l.href} href={l.href} className="display flex items-center justify-between border-b border-line px-2 py-4 text-2xl last:border-0">
                  {l.label} <span aria-hidden className="text-muted">→</span>
                </Link>
              ))}
              <div className="flex gap-1 px-2 py-3 text-sm md:hidden">
                {LOCALES.map((l) => (
                  <Link key={l} href={`/${l}/${rest}`} hrefLang={l} className={`rounded-full px-3 py-2 ${l === lang ? "bg-ink text-white" : "border border-line"}`}>
                    {LOCALE_NAMES[l]}
                  </Link>
                ))}
              </div>
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
