import type { Visual } from "@/lib/catalog/data";

// Product picture for the demo catalogue: boards, edges and fronts show their decor;
// hardware shows a line drawing of its kind. Real photos come with the supplier feed.
export function ProductVisual({ visual, color, plain, className = "" }: { visual: Visual; color?: string; plain?: boolean; className?: string }) {
  if (color && (visual === "board" || visual === "floor" || visual === "glass" || visual === "profile")) {
    if (visual === "profile")
      return (
        <div className={`grid place-items-center bg-paper ${className}`} aria-hidden>
          <div className="relative h-[46%] w-[70%]">
            {[0, 1, 2].map((i) => (
              <span key={i} className="swatch absolute rounded-full border border-black/10 shadow-sm" data-plain={plain ? "" : undefined} style={{ ["--c" as string]: color, inset: `${i * 9}% ${18 - i * 9}% ${18 - i * 9}% ${i * 9}%` }} />
            ))}
          </div>
        </div>
      );
    return (
      <div className={`grid place-items-center bg-paper ${className}`} aria-hidden>
        <span
          className={`swatch block h-[72%] w-[72%] rounded-[var(--radius-sm)] border border-black/10 shadow-[0_14px_30px_-18px_rgba(28,24,20,.6)] ${visual === "glass" ? "opacity-90" : ""}`}
          data-plain={plain || visual === "glass" ? "" : undefined}
          style={{ ["--c" as string]: color, backgroundImage: visual === "glass" ? "linear-gradient(135deg, rgba(255,255,255,.7) 0 18%, transparent 18% 40%, rgba(255,255,255,.4) 40% 46%, transparent 46%)" : undefined }}
        />
      </div>
    );
  }
  return (
    <div className={`grid place-items-center bg-paper text-ink ${className}`} aria-hidden>
      <svg viewBox="0 0 120 90" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[visual] ?? ICONS.box}
      </svg>
    </div>
  );
}

const oak = "var(--oak)";
const ICONS: Partial<Record<Visual, React.ReactNode>> = {
  hinge: (
    <>
      <circle cx="40" cy="45" r="17" />
      <circle cx="40" cy="45" r="11" stroke={oak} />
      <path d="M57 40h36a6 6 0 0 1 6 6v0a6 6 0 0 1-6 6H57" />
      <circle cx="88" cy="46" r="2.5" />
    </>
  ),
  runner: (
    <>
      <rect x="10" y="36" width="100" height="10" rx="2" />
      <rect x="22" y="48" width="88" height="8" rx="2" stroke={oak} />
      <circle cx="30" cy="41" r="2" />
      <circle cx="98" cy="52" r="2" />
    </>
  ),
  handle: (
    <>
      <path d="M18 52h84" strokeWidth="5" stroke={oak} />
      <path d="M30 52v-14M90 52v-14" strokeWidth="3" />
      <circle cx="30" cy="36" r="3" />
      <circle cx="90" cy="36" r="3" />
    </>
  ),
  profile: <path d="M20 25h80v14H50v26H20z" />,
  lift: (
    <>
      <rect x="20" y="20" width="80" height="50" rx="3" />
      <path d="M30 60l26-26 20 10" stroke={oak} />
      <circle cx="56" cy="34" r="3" />
    </>
  ),
  leg: (
    <>
      <rect x="40" y="18" width="40" height="10" rx="2" />
      <path d="M54 28v40M66 28v40" />
      <rect x="46" y="66" width="28" height="8" rx="2" stroke={oak} />
    </>
  ),
  fixing: (
    <>
      <circle cx="35" cy="45" r="14" />
      <path d="M29 45h12M35 39v12" stroke={oak} />
      <path d="M62 38h46M62 52h46M62 38v14M108 38l-6 7 6 7" />
    </>
  ),
  rail: (
    <>
      <path d="M12 24h96" strokeWidth="4" />
      <path d="M32 24v10M88 24v10" />
      <path d="M30 34l-8 40M90 34l8 40" stroke={oak} />
      <path d="M60 24v46l-10 6" />
    </>
  ),
  led: (
    <>
      <rect x="12" y="38" width="96" height="14" rx="3" />
      {[24, 40, 56, 72, 88].map((x) => (
        <circle key={x} cx={x} cy="45" r="3" stroke={oak} />
      ))}
      <path d="M24 30v-6M56 30v-8M88 30v-6" stroke={oak} />
    </>
  ),
  sink: (
    <>
      <rect x="18" y="40" width="84" height="32" rx="6" />
      <rect x="28" y="46" width="64" height="20" rx="4" stroke={oak} />
      <path d="M60 40V20h16v8" />
    </>
  ),
  tool: (
    <>
      <rect x="18" y="34" width="84" height="22" rx="3" />
      <circle cx="40" cy="45" r="5" stroke={oak} />
      <circle cx="80" cy="45" r="5" stroke={oak} />
    </>
  ),
  service: (
    <>
      <rect x="14" y="46" width="92" height="20" rx="2" />
      <circle cx="60" cy="34" r="16" stroke={oak} />
      <path d="M60 18v32M44 34h32" stroke={oak} strokeWidth="1" />
    </>
  ),
  box: (
    <>
      <path d="M20 32l40-14 40 14v34l-40 14-40-14z" />
      <path d="M20 32l40 14 40-14M60 46v34" stroke={oak} />
    </>
  ),
  chair: (
    <>
      <path d="M40 14v40h40" />
      <path d="M40 54l-4 26M80 54l4 26M44 54l2 26M76 54l-2 26" />
      <path d="M40 46h40" stroke={oak} strokeWidth="4" />
    </>
  ),
  metal: (
    <>
      <path d="M22 20v52M98 20v52M22 20h76M22 46h76M22 72h76" />
      <path d="M22 46h76" stroke={oak} />
    </>
  ),
  board: <rect x="20" y="20" width="80" height="50" rx="2" />,
  floor: <path d="M10 60l40-30h60L70 60z" />,
  glass: <rect x="24" y="16" width="72" height="58" rx="2" />,
};
