// Calendar days as "2026-12-22", always in Dutch time: the server runs in UTC.
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The next n-th working day (Saturday and Sunday are skipped; public holidays are not). */
export function addWorkdays(day: string, n: number) {
  let d = day;
  while (n > 0) {
    d = addDays(d, 1);
    const w = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (w !== 0 && w !== 6) n--;
  }
  return d;
}

/** A real calendar day: "2026-02-31" is not. */
export const isDay = (v: string) => /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) && addDays(v, 0) === v;

export const fmtDay = (lang: string, day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
