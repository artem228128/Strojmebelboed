// Strojmebelboed mark: an "S" built from three shelves and two side panels —
// a shelving unit seen from the front, drawn in board-width strokes.
export function LogoMark({ size = 32, tile = true }: { size?: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      {tile && <rect width="40" height="40" rx="11" fill="var(--oak)" />}
      <path d="M29 10.5H11.5V20H28.5V29.5H11" fill="none" stroke={tile ? "#fff" : "currentColor"} strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  );
}

/** `compact`: on the narrowest phones (under 380 px) only the mark shows, so the header fits. */
export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`flex items-center gap-2.5 ${light ? "text-white" : "text-ink"}`} translate="no">
      <LogoMark />
      <span className={`whitespace-nowrap text-[17px] font-semibold leading-none tracking-[-0.03em] ${compact ? "max-[379px]:hidden" : ""}`}>
        strojmebel<span className="text-[var(--oak)]">boed</span>
      </span>
    </span>
  );
}
