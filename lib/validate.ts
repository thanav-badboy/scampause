import { CATEGORY_INFO } from "./signals";
import { clampScore, guidanceFor, levelFromScore, mergeLists } from "./scoring";
import { SIGNAL_CATEGORIES, type AnalysisResult, type Severity, type Signal, type SignalCategory } from "./types";

export class AiResponseError extends Error {}

/** Normalises text for evidence matching: case, whitespace and curly quotes. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the quote really appears in the user's text (ignoring case / spacing / quote style). */
export function isVerbatim(quote: string, source: string): boolean {
  const q = normalizeForMatch(quote).replace(/^["'.…\s]+|["'.…\s]+$/g, "");
  if (q.length < 3) return false;
  return normalizeForMatch(source).includes(q);
}

function asString(v: unknown, max = 600): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function asStringArray(v: unknown, maxItems = 10, maxLen = 300): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => asString(x, maxLen)).filter(Boolean).slice(0, maxItems);
}

function isCategory(v: unknown): v is SignalCategory {
  return typeof v === "string" && (SIGNAL_CATEGORIES as readonly string[]).includes(v);
}

function asSeverity(v: unknown): Severity {
  return v === "high" || v === "medium" || v === "low" ? v : "medium";
}

/**
 * Validates and sanitises the model's JSON. Never trusts the model blindly:
 * - unknown categories are dropped
 * - evidence quotes that do not appear in the user's text are removed
 * - the level is recomputed from the score so they cannot disagree
 * - safe, pre-written guidance is always merged in
 */
export function normalizeAiResult(raw: unknown, sourceText: string, engine: string): AnalysisResult {
  if (!raw || typeof raw !== "object") throw new AiResponseError("AI response was not a JSON object.");
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.signals)) throw new AiResponseError("AI response is missing the signals list.");
  // Some models return numbers as strings ("72"); accept those, reject anything else.
  if (typeof r.riskScore === "string" && r.riskScore.trim() !== "" && Number.isFinite(Number(r.riskScore))) {
    r.riskScore = Number(r.riskScore);
  }
  if (typeof r.riskScore !== "number") throw new AiResponseError("AI response is missing a numeric riskScore.");

  const notices: string[] = [];
  let removedQuotes = 0;
  const byCategory = new Map<SignalCategory, Signal>();

  for (const item of r.signals) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    if (!isCategory(s.category)) continue;

    const quotes = asStringArray(s.evidence, 5, 300);
    const verified = quotes.filter((q) => isVerbatim(q, sourceText));
    removedQuotes += quotes.length - verified.length;
    // A signal must be grounded in at least one real excerpt, otherwise we drop it.
    if (verified.length === 0) continue;

    const existing = byCategory.get(s.category);
    if (existing) {
      for (const q of verified) if (!existing.evidence.includes(q)) existing.evidence.push(q);
      continue;
    }
    byCategory.set(s.category, {
      category: s.category,
      title: asString(s.title, 80) || CATEGORY_INFO[s.category].label,
      severity: asSeverity(s.severity),
      evidence: verified.slice(0, 3),
      explanation: asString(s.explanation, 500) || CATEGORY_INFO[s.category].why,
    });
  }

  if (removedQuotes > 0) {
    notices.push(
      `${removedQuotes} quote${removedQuotes === 1 ? "" : "s"} suggested by the AI could not be found word-for-word in your text and ${removedQuotes === 1 ? "was" : "were"} removed.`,
    );
  }

  const signals = [...byCategory.values()];
  let score = clampScore(r.riskScore);
  // If every signal was discarded as ungrounded, do not show a high score with no evidence.
  if (signals.length === 0 && score > 40) {
    score = 40;
    notices.push("The AI's score was lowered because none of its evidence could be verified in your text.");
  }

  const fallback = guidanceFor(signals.map((s) => s.category));

  return {
    riskLevel: levelFromScore(score),
    riskScore: score,
    summary:
      asString(r.summary, 700) ||
      "Review the warning signs below and verify any request through an official channel.",
    signals,
    // Our safe universal guidance always comes first; AI suggestions are added after it.
    recommendedActions: mergeLists(fallback.recommendedActions.slice(0, 2), [
      ...asStringArray(r.recommendedActions, 6),
      ...fallback.recommendedActions.slice(2),
    ]),
    doNot: mergeLists(fallback.doNot.slice(0, 2), [...asStringArray(r.doNot, 6), ...fallback.doNot.slice(2)]),
    checklist: mergeLists(asStringArray(r.checklist, 8), fallback.checklist, 8),
    mode: "ai",
    engine,
    notices,
  };
}

/** Extracts the first JSON object from a model reply (handles stray prose or code fences). */
export function parseJsonLoose(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start === -1 || end <= start) throw new AiResponseError("AI reply did not contain JSON.");
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      throw new AiResponseError("AI reply contained malformed JSON.");
    }
  }
}
