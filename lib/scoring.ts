import { BASE_CHECKLIST, CATEGORY_INFO, UNIVERSAL_ACTIONS, UNIVERSAL_DO_NOT } from "./signals";
import type { RiskLevel, SignalCategory } from "./types";

/** Maps an indicative 0–100 score to a level. The level is always derived from the score so the two never disagree. */
export function levelFromScore(score: number): RiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 50) return "High";
  if (score >= 25) return "Medium";
  return "Low";
}

export function clampScore(n: unknown): number {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const item = raw.trim();
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** Safe, pre-written guidance for the detected categories. Always includes the universal rules. */
export function guidanceFor(categories: SignalCategory[]) {
  const actions = [...UNIVERSAL_ACTIONS];
  const doNot = [...UNIVERSAL_DO_NOT];
  for (const c of categories) {
    actions.push(...CATEGORY_INFO[c].actions);
    doNot.push(...CATEGORY_INFO[c].doNot);
  }
  return {
    recommendedActions: dedupe(actions),
    doNot: dedupe(doNot),
    checklist: [...BASE_CHECKLIST],
  };
}

export function mergeLists(primary: string[], fallback: string[], max = 8): string[] {
  return dedupe([...primary, ...fallback]).slice(0, max);
}
