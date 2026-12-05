export const SIGNAL_CATEGORIES = [
  "authority_impersonation",
  "threats_intimidation",
  "urgency_deadline",
  "secrecy_isolation",
  "sensitive_info_request",
  "payment_demand",
  "remote_access",
  "emotional_manipulation",
] as const;

export type SignalCategory = (typeof SIGNAL_CATEGORIES)[number];

export const RISK_LEVELS = ["Low", "Medium", "High", "Critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export type Severity = "low" | "medium" | "high";

export interface Signal {
  category: SignalCategory;
  /** Short, human-friendly name for the warning sign. */
  title: string;
  severity: Severity;
  /** Exact excerpts from the user's text. Verified on the server. */
  evidence: string[];
  /** Plain-English explanation of why this matters. */
  explanation: string;
}

export type AnalysisMode = "ai" | "demo";

export interface AnalysisResult {
  riskLevel: RiskLevel;
  /** 0–100. An indicative assessment, NOT a probability of fraud. */
  riskScore: number;
  summary: string;
  signals: Signal[];
  recommendedActions: string[];
  doNot: string[];
  checklist: string[];
  mode: AnalysisMode;
  /** e.g. "Anthropic Claude (claude-opus-5-5)" or "Rule-based demo engine". */
  engine: string;
  /** Optional transparency notes, e.g. "2 AI quotes could not be matched and were removed". */
  notices: string[];
  /** Length of the exact text that was analysed: proof the result belongs to this input. */
  analyzedChars?: number;
  /** True when live AI was configured but failed, so the rule-based engine was used instead. */
  aiFallback?: boolean;
}

export interface AnalyzeErrorBody {
  error: string;
}

export const MAX_INPUT_CHARS = 12000;
export const MIN_INPUT_CHARS = 15;
