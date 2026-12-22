"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { LOCALES, LOCALE_NAMES, type Dict, type Locale } from "@/i18n/dict";
import { CartLink } from "./catalog/CartLink";
import { LoadImg } from "./catalog/LoadImg";
import { refreshMe, useMe } from "./auth/useMe";
import { Logo } from "./Logo";
import { Arrow } from "./Arrow";
import type { Topic } from "@/lib/topics";

interface Sec { id: string; name: string; count: number; image: string | null; subs: { id: string; name: string; count: number }[] }

export function Header({ lang, t, h, cartLabel, auth, sectionNames }: { lang: Locale; t: Dict["nav"] & { catalog: string }; h: Dict["header"]; cartLabel: string; auth: { signIn: string; account: string }; sectionNames: Record<Topic | "design", string> }) {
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

  const links: { href: string; label: string; wide?: boolean }[] = [
    { href: `/${lang}/furniture`, label: sectionNames.furniture },
    { href: `/${lang}/configurator`, label: sectionNames.design },
    { href: `/${lang}/ikea`, label: sectionNames.ikea },
    { href: `/${lang}/services`, label: sectionNames.services },
    { href: `/${lang}/business`, label: sectionNames.business },
    { href: `/${lang}/collections`, label: t.collections, wide: true },
    { href: `/${lang}/studio`, label: t.studio, wide: true },
  ];
  const here = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // The same page in another language, with its filters or open design (?…) kept.
  const switchTo = (e: React.MouseEvent, l: Locale) => {
    if (!window.location.search || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    router.push(`/${l}/${rest}${window.location.search}`);
  };
  const sec = sections?.[active];

  return (
    <>
      {/* the site's sections; the shop has its own button in the bar below */}
      <div className="hidden lg:block">
        <div className="wrap flex h-12 items-center justify-between gap-6 text-sm">
          <nav className="flex min-w-0 items-center gap-5 xl:gap-7" aria-label="Main">
            {links.map((l) => {
              const on = here(l.href);
              return (
                <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={`whitespace-nowrap transition-colors hover:text-ink ${on ? "font-medium text-ink" : "text-muted"} ${l.wide ? "max-xl:hidden" : ""}`}>
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-4">
            <Link href={`/${lang}/account`} className="max-w-40 truncate text-muted hover:text-ink">{me ? me.name : h.projects}</Link>
            <div className="flex items-center gap-1 text-[13px]" role="group" aria-label="Language">
              {LOCALES.map((l) => (
                <Link key={l} href={`/${l}/${rest}`} hrefLang={l} onClick={(e) => switchTo(e, l)} aria-current={l === lang ? "true" : undefined} className={`rounded-full px-2 py-0.5 font-medium ${l === lang ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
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
              <button type="button" className="mr-1.5 grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} aria-controls="mobile-nav">
                <svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  {menu ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 8h16M3 14h16" />}
                </svg>
              </button>
            </div>
          </div>

          {mega && (
            <div id="mega" className="pop-down mt-2 hidden overflow-hidden rounded-[var(--radius-md)] bg-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.45)] md:grid md:grid-cols-[320px_1fr]">
              <ul className="thin-scroll max-h-[min(72vh,640px)] overflow-y-auto overscroll-contain border-r border-line p-2">
                {sections === null && Array.from({ length: 8 }, (_, i) => <li key={i} className="skel m-1 h-12 rounded-xl" aria-hidden />)}
                {sections?.map((s, i) => (
                  <li key={s.id}>
                    <Link
                      href={`/${lang}/catalog/${s.id}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      className={`group/row flex items-center gap-3 rounded-xl p-1.5 pr-3 text-[15px] transition-colors duration-150 ${i === active ? "bg-ink text-white" : "hover:bg-paper"}`}
                    >
                      <span className={`relative isolate grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg ${i === active ? "bg-white" : "bg-cream"}`}>
                        {s.image && <LoadImg src={s.image} alt="" loading="lazy" className="h-full w-full object-contain p-1 mix-blend-multiply" />}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{s.name}</span>
                      <span className={`tnum shrink-0 text-xs ${i === active ? "text-white/60" : "text-muted"}`}>{s.count.toLocaleString(lang)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="min-w-0 p-6 lg:p-8">
                {sec && (
                  <div key={sec.id} className="swap-in">
                    <div className="flex items-center justify-between gap-4">
                      <Link href={`/${lang}/catalog/${sec.id}`} className="display text-[clamp(28px,2.4vw,40px)] leading-[1.05] hover:underline">{sec.name}</Link>
                      <Link href={`/${lang}/catalog/all`} className="press group/all inline-flex shrink-0 items-center gap-2 rounded-full border border-line py-1.5 pl-4 pr-1.5 text-sm font-medium transition-colors hover:border-ink">
                        {h.allSections}
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-white transition-transform duration-200 group-hover/all:translate-x-0.5" aria-hidden><Arrow size={12} /></span>
                      </Link>
                    </div>
                    <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_250px]">
                      <ul className="grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
                        {sec.subs.map((sub) => (
                          <li key={sub.id}>
                            <Link href={`/${lang}/catalog/${sec.id}?sub=${sub.id}`} className="press group/sub flex h-full min-h-14 items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3 text-[15px] leading-snug transition-colors duration-150 hover:bg-ink hover:text-white">
                              <span className="min-w-0">{sub.name}</span>
                              <span className="tnum shrink-0 rounded-full bg-white px-2 py-0.5 text-xs text-muted transition-colors group-hover/sub:bg-white/15 group-hover/sub:text-white">{sub.count.toLocaleString(lang)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      {sec.image && (
                        <Link href={`/${lang}/catalog/${sec.id}`} className="card-link group group/img relative isolate hidden min-h-[250px] overflow-hidden rounded-xl bg-cream xl:block" aria-label={sec.name}>
                          <span className="zoom absolute inset-0 block bg-cream">
                            <LoadImg key={sec.image} src={sec.image} alt="" className="h-full w-full object-contain p-6 mix-blend-multiply" />
                          </span>
                          <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-[0_8px_20px_-10px_rgba(0,0,0,.4)] transition-colors group-hover/img:bg-ink group-hover/img:text-white" aria-hidden>
                            <span className="spin-arrow grid place-items-center"><Arrow diagonal size={14} /></span>
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {menu && (
            <nav id="mobile-nav" className="mt-2 max-h-[calc(100dvh-104px)] overflow-y-auto overscroll-contain rounded-[var(--radius-md)] bg-white p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,.45)] lg:hidden" aria-label="Main">
              <form action={`/${lang}/catalog/all`} role="search" className="mb-2 flex gap-2 md:hidden">
                <input name="q" type="search" placeholder={h.searchPh} aria-label={h.searchBtn} className="field" />
              </form>
              {[...links.slice(0, 3), { href: `/${lang}/catalog`, label: t.catalog }, ...links.slice(3), ...(me ? [{ href: `/${lang}/account`, label: `${auth.account} · ${me.name}` }] : [{ href: `/${lang}/account`, label: h.projects }, { href: `/${lang}/login`, label: auth.signIn }])].map((l) => (
                <Link key={l.href} href={l.href} className="display flex min-h-12 items-center justify-between gap-3 border-b border-line px-2 py-3 text-xl last:border-0">
                  <span className="min-w-0 truncate">{l.label}</span> <span aria-hidden className="shrink-0 text-muted"><Arrow size={14} /></span>
                </Link>
              ))}
              <div className="flex gap-1 px-2 py-3 text-sm">
                {LOCALES.map((l) => (
                  <Link key={l} href={`/${l}/${rest}`} hrefLang={l} onClick={(e) => switchTo(e, l)} className={`rounded-full px-3 py-2 ${l === lang ? "bg-ink text-white" : "border border-line"}`}>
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
