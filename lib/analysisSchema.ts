import { RISK_LEVELS, type AnalysisResult } from "./types";

/** Lightweight client-side shape check of the API response before rendering. */
export function isAnalysisResult(v: unknown): v is AnalysisResult {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.riskScore === "number" &&
    typeof r.riskLevel === "string" &&
    (RISK_LEVELS as readonly string[]).includes(r.riskLevel) &&
    typeof r.summary === "string" &&
    Array.isArray(r.signals) &&
    Array.isArray(r.recommendedActions) &&
    Array.isArray(r.doNot) &&
    Array.isArray(r.checklist) &&
    (r.mode === "ai" || r.mode === "demo")
  );
}
