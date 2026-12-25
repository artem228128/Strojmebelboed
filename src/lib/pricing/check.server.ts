// Trying out price rules on fixed example designs before they go live.
import "server-only";
import { PRESETS, normalizeConfig } from "@/lib/configurator/engine";
import type { MaterialSet } from "@/lib/configurator/materials";
import { priceDesign } from "@/lib/configurator/pricing.server";
import { formulaOk, rulesErrors, type RuleError, type Rules, type RulesVersion } from "./rules";

export interface Example { type: string; size: string; before: number; after: number; left: number; share: number; low: boolean }
export interface RulesCheck { errors: RuleError[]; formula: boolean; examples: Example[]; low: boolean; big: boolean }

export function checkRules(next: Rules, current: RulesVersion, m: MaterialSet): RulesCheck {
  const errors = rulesErrors(next);
  const formula = formulaOk();
  if (errors.length || !formula) return { errors, formula, examples: [], low: false, big: false };
  const examples = Object.entries(PRESETS).map(([type, preset]) => {
    const c = normalizeConfig(preset, m);
    const a = priceDesign(c, m, current);
    const b = priceDesign(c, m, { rev: 0, rules: next });
    return { type, size: `${c.width}×${c.height}×${c.depth}`, before: a.quote.total, after: b.quote.total, left: b.owner.contribution, share: b.owner.share, low: b.owner.share * 100 < next.minContribution || b.owner.contribution < 0 };
  });
  return { errors, formula, examples, low: examples.some((e) => e.low), big: examples.some((e) => Math.abs(e.after / e.before - 1) > 0.1) };
}
