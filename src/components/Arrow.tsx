/** An arrow drawn to sit dead centre in a round button (a text arrow sits on the font's baseline instead). */
export function Arrow({ diagonal = false, size = 16 }: { diagonal?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="block">
      {diagonal ? <path d="M4.5 11.5l7-7M5.5 4.5h6v6" /> : <path d="M2.5 8h11M9 3.5L13.5 8 9 12.5" />}
    </svg>
  );
}
