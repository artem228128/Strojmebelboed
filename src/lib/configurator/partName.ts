/**
 * Part names are built in English by the engine ("Left · Base 2 · Shelf S3"): a run, a group of units
 * and the part, with the section number. This puts one into the page's language.
 */
export function partName(name: string, t: { partNames: Record<string, string>; sectionAbbr: string }): string {
  return name
    .split(" · ")
    .map((seg) => {
      const m = seg.match(/^(.*?)(?: S(\d+)| (\d+))?$/)!;
      const base = t.partNames[m[1]] ?? m[1];
      if (m[2]) return `${base} ${t.sectionAbbr}${m[2]}`;
      if (m[3]) return `${base} ${m[3]}`;
      return base;
    })
    .join(" · ");
}
