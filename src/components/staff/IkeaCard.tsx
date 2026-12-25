import { PriceBox } from "@/components/PriceBox";
import type { Dict, Locale } from "@/i18n/dict";
import { isDrilled, type IkeaList } from "@/lib/ikea/model";
import type { IkeaResult } from "@/lib/ikea/price.server";
import { SERIES_NAME, ikeaTexts } from "@/lib/ikea/texts";

/** The fronts a client listed, as checked when the request came in, and grouped for the workshop. */
export function IkeaCard({ list, result, lang, t }: { list: IkeaList; result: IkeaResult; lang: Locale; t: Dict }) {
  const x = ikeaTexts(lang);
  const at = new Map(list.rows.map((r, i) => [r.id, `${i + 1}${r.module ? ` (${r.module})` : ""}`]));
  return (
    <div className="rounded-[var(--radius-lg)] bg-white p-6">
      <h2 className="text-xs uppercase tracking-wide text-muted">{x.ui.workshop}</h2>
      <p className="mt-1 font-medium">{result.board.name} <span className="tnum text-sm font-normal text-muted">{result.board.sku}</span></p>
      <div className="mt-3 overflow-x-auto">
        <table className="tnum w-full min-w-[400px] text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="py-2 pr-3 font-medium">{x.ui.part}</th><th className="py-2 pr-3 font-medium">{x.ui.size}</th><th className="py-2 pr-3 text-right font-medium">{x.ui.qty}</th><th className="py-2 pr-3 font-medium">{x.ui.code}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {result.groups.map((g) => (
              <tr key={g.key}>
                <td className="py-2.5 pr-3">{SERIES_NAME[g.series]} · {x.part[g.part]}{isDrilled(g.part) && <span className="block text-xs text-muted">{[g.side && x.side[g.side], x.opening[g.opening]].filter(Boolean).join(" · ")}</span>}<span className={`block text-xs ${g.status === "ready" ? "text-ok" : g.status === "check" ? "text-[#7d4a17]" : "text-[#9c3b2b]"}`}>{x.status[g.status]}</span></td>
                <td className="whitespace-nowrap py-2.5 pr-3">{g.width} × {g.height}</td>
                <td className="py-2.5 pr-3 text-right">{g.qty}</td>
                <td className="py-2.5 pr-3 text-muted">{g.rows.map((r) => at.get(r)).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {result.quote ? <div className="mt-5 max-w-sm border-t border-line pt-4"><PriceBox q={result.quote} lang={lang} t={t.cfg} /></div> : <p className="mt-4 text-sm text-muted">{x.ui.clarify}</p>}
    </div>
  );
}
