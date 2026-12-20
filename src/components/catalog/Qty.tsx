"use client";

type Labels = { qty: string; dec: string; inc: string };

/** Stepper used for quantities in the shop and for counts in the configurator. The minus rests at min, the plus at max. */
export function Qty({ value, onChange, size = "md", labels, min = 1, max = 9999 }: { value: number; onChange: (n: number) => void; size?: "sm" | "md"; labels: Labels; min?: number; max?: number }) {
  const clamp = (n: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? Math.round(n) : min));
  const sm = size === "sm";
  const btn = `grid ${sm ? "h-8 w-8" : "h-11 w-11"} place-items-center rounded-full transition-[background-color,transform,opacity] duration-150 hover:bg-paper active:scale-90 disabled:opacity-35 disabled:hover:bg-transparent`;
  const icon = sm ? 12 : 14;
  return (
    <div className={`flex shrink-0 items-center rounded-full border border-line bg-white ${sm ? "p-0.5" : "p-1"}`} role="group" aria-label={labels.qty}>
      <button type="button" className={btn} aria-label={labels.dec} disabled={value <= min} onClick={() => onChange(clamp(value - 1))}>
        <svg width={icon} height={icon} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2.5 7h9" /></svg>
      </button>
      <input
        aria-label={labels.qty}
        inputMode="numeric"
        className={`tnum ${sm ? "h-8 w-8 text-sm" : "h-11 w-10"} bg-transparent text-center font-medium outline-none`}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        onFocus={(e) => e.target.select()}
      />
      <button type="button" className={btn} aria-label={labels.inc} disabled={value >= max} onClick={() => onChange(clamp(value + 1))}>
        <svg width={icon} height={icon} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2.5 7h9M7 2.5v9" /></svg>
      </button>
    </div>
  );
}
