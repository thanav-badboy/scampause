/**
 * DEMO MODE: transparent, rule-based analysis used when no AI key is configured.
 * It matches keyword patterns only. It does not understand context like an AI model,
 * and it is labelled as such everywhere in the UI.
 */
import { CATEGORY_INFO } from "./signals";
import { guidanceFor, levelFromScore } from "./scoring";
import type { AnalysisResult, Severity, Signal, SignalCategory } from "./types";

interface Rule {
  category: SignalCategory;
  weight: number;
  severity: Severity;
  patterns: RegExp[];
}

const FAMILY =
  "(?:mom|mum|mummy|mother|maa|dad|daddy|papa|father|uncle|aunty|auntie|beta|son|daughter|brother|bhai|sister|didi|grandma|grandpa|nani|nana|dadi|dada)";

export const RULES: Rule[] = [
  {
    category: "sensitive_info_request",
    weight: 26,
    severity: "high",
    patterns: [
      /\b(otp|one[- ]time password|verification code|security code)\b/i,
      /\b(upi pin|atm pin|\bpin\b|cvv|password|net ?banking|login (id|details)|mpin)\b/i,
      // Identity / card details only count when someone asks for them, not when they are merely mentioned.
      /\b(share|tell|send|give|confirm|provide|enter|type|read out|verify|update|what is)\b.{0,40}\b(card number|account number|expiry date|aadhaar|aadhar|pan (card|number)|date of birth)\b/i,
      // "Your account needs verification / KYC update" is the usual pretext for collecting details.
      /\b(account|kyc|card|details|profile|sim)\b.{0,25}\b(requires?|needs?|needed|pending|due for)\b.{0,15}\b(verification|verify|update|re-?kyc|validation)\b/i,
      /\b(verify|update|validate|confirm)\b.{0,15}\b(your|the)\b.{0,15}\b(account|kyc|card|details|identity)\b/i,
    ],
  },
  {
    category: "remote_access",
    weight: 26,
    severity: "high",
    patterns: [
      /\b(anydesk|teamviewer|quick ?support|rustdesk|airdroid|ammyy)\b/i,
      /\b(screen ?shar\w*|share (your|the) screen|remote (access|support|app|control))\b/i,
      /\b(install|download)\b.{0,40}\b(app|apk|application|software|link)\b/i,
      /\.apk\b/i,
    ],
  },
  {
    category: "payment_demand",
    weight: 20,
    severity: "high",
    patterns: [
      /\b(transfer|send|pay|deposit|remit)\b.{0,40}(money|amount|rs\.?|inr|₹|rupees|\d)/i,
      /(₹|rs\.?|inr)\s?\d[\d,]*/i,
      /\b\d[\d,]*\s?(rupees|lakh|lakhs|crore)\b/i,
      /\b(safe account|secure account|verification account|rbi account|escrow|security deposit|refundable|processing fee|registration fee|clearance fee)\b/i,
      /\b(upi|gpay|google pay|phonepe|paytm|qr code|gift card|crypto|bitcoin|usdt)\b/i,
      // Payment demanded through a link, or "pay now" style instructions without an amount.
      /\b(pay|payment|recharge|clear (the|your) (bill|dues))\b.{0,40}\b(link|now|immediately|today|tonight|online|here|below)\b/i,
      /\b(payment link|pay now|click (the|this|below) link|pending (bill|payment|dues)|overdue (bill|payment)|unpaid bill)\b/i,
    ],
  },
  {
    category: "threats_intimidation",
    weight: 18,
    severity: "high",
    patterns: [
      /\b(arrest\w*|warrant|jail|prison|custody|fir\b|non[- ]bailable|digital arrest)\b/i,
      /\b(legal action|case (has been |is )?(registered|filed|booked)|court case|prosecut\w*)\b/i,
      /\b(money laundering|drugs?|narcotics|illegal parcel|contraband|hawala|terror\w*)\b/i,
      /\b(block(ed)?|suspend(ed)?|freez(e|ing)|frozen|deactivat\w*|disconnect(ed)?)\b.{0,30}\b(account|card|sim|number|service)\b/i,
      /\b(account|card|sim|number|connection|electricity|power|supply|service|gas|wallet)\b.{0,30}\b(will be|is being|has been|shall be|to be)\b.{0,15}\b(block\w*|suspend\w*|frozen|freez\w*|deactivat\w*|closed|disconnect\w*|cut|terminat\w*|cancel\w*)\b/i,
      /\b(penalty|heavy fine)\b/i,
    ],
  },
  {
    category: "authority_impersonation",
    weight: 15,
    severity: "medium",
    patterns: [
      /\b(police|cbi|cyber ?cell|crime branch|customs|ncb|narcotics bureau|enforcement directorate|income tax|trai|rbi|reserve bank|supreme court|high court|magistrate|judge)\b/i,
      /\b(officer|inspector|commissioner|constable|sub[- ]inspector)\b/i,
      /\b(bank (manager|official|executive|officer)|kyc (department|team|update|verification)|customer care|head office)\b/i,
      /\b(calling from|this is|message from|we are|from the)\b.{0,30}\b(bank|sbi|hdfc|icici|axis|kotak|police|department|government|fedex|dhl|courier|telecom|electricity|power company|airtel|jio|vodafone)\b/i,
      // Messages written as if from a utility or service provider ("your electricity connection…").
      /\b(electricity|power|gas|water)\s+(board|department|office|connection|bill|supply)\b/i,
      /\b(bescom|tneb|msedcl|tata power|adani electricity|bses|kseb)\b/i,
    ],
  },
  {
    category: "secrecy_isolation",
    weight: 15,
    severity: "high",
    patterns: [
      /\b(don'?t|do not|never)\b.{0,15}\b(tell|inform|share this with|involve|call)\b.{0,25}\b(anyone|anybody|family|wife|husband|friends?|mom|dad|parents|bank|police)\b/i,
      /\b(keep (this|it) (secret|confidential|between us)|strictly confidential|nobody (should|must|can) know)\b/i,
      /\b(don'?t|do not)\b.{0,10}\b(disconnect|cut the call|hang up|end the call|leave the call)\b/i,
      /\b(stay on (the )?(video )?call|lock (yourself|the door|your room)|be alone|go to a (separate|private) room)\b/i,
    ],
  },
  {
    category: "urgency_deadline",
    weight: 12,
    severity: "medium",
    patterns: [
      /\b(immediately|urgent\w*|right now|right away|asap|at once|hurry)\b/i,
      /\bwithin\s+\d+\s*(minutes?|mins?|hours?|hrs?)\b/i,
      /\b(today itself|tonight|by today|before (midnight|tonight|end of (the )?day|\d)|last (chance|warning|reminder)|expires? (today|soon|in))\b/i,
      /\b(no time|don'?t waste time|quickly|very fast)\b/i,
    ],
  },
  {
    category: "emotional_manipulation",
    weight: 12,
    severity: "medium",
    patterns: [
      new RegExp(`\\b(this is|it'?s|it is) (your )?${FAMILY}\\b`, "i"),
      /\b(new number|changed my number|lost my phone|phone (is )?(broken|lost|stolen))\b/i,
      /\b(accident|hospital|icu|surgery|kidnap\w*|in trouble|emergency|stranded)\b/i,
      /\b(please help|i'?m scared|i am scared|crying|begging you|only you can help)\b/i,
    ],
  },
];

const MAX_EXCERPT = 180;
const MAX_EVIDENCE_PER_SIGNAL = 3;

/** Splits text into lines / sentences while keeping the original wording (so excerpts are exact). */
export function segment(text: string): string[] {
  return text
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function excerpt(segmentText: string, match: RegExpExecArray): string {
  if (segmentText.length <= MAX_EXCERPT) return segmentText;
  const start = Math.max(0, match.index - 60);
  return segmentText.slice(start, start + MAX_EXCERPT).trim();
}

export function analyzeWithRules(text: string): AnalysisResult {
  const segments = segment(text);
  const signals: Signal[] = [];
  let score = 0;

  for (const rule of RULES) {
    const evidence: string[] = [];
    for (const seg of segments) {
      for (const p of rule.patterns) {
        const m = p.exec(seg);
        if (m) {
          const e = excerpt(seg, m);
          if (!evidence.includes(e)) evidence.push(e);
          break;
        }
      }
      if (evidence.length >= MAX_EVIDENCE_PER_SIGNAL) break;
    }
    if (evidence.length > 0) {
      const info = CATEGORY_INFO[rule.category];
      signals.push({
        category: rule.category,
        title: info.label,
        severity: rule.severity,
        evidence,
        explanation: info.why,
      });
      // Repeated evidence adds a little weight, capped.
      score += rule.weight + Math.min(evidence.length - 1, 2) * 3;
    }
  }

  const found = new Set(signals.map((s) => s.category));
  const asksForValue =
    found.has("sensitive_info_request") || found.has("payment_demand") || found.has("remote_access");
  const pressure =
    found.has("threats_intimidation") || found.has("urgency_deadline") || found.has("secrecy_isolation");

  if (signals.length >= 3) score += 8;
  // A request for money / credentials combined with pressure is the core scam pattern.
  if (asksForValue && pressure) score = Math.max(score, 62);
  score = Math.min(100, score);

  // Order signals from most to least serious.
  const rank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  signals.sort((a, b) => rank[a.severity] - rank[b.severity]);

  const riskLevel = levelFromScore(score);
  const guidance = guidanceFor(signals.map((s) => s.category));

  return {
    riskLevel,
    riskScore: score,
    summary: summarize(riskLevel, signals),
    signals,
    ...guidance,
    mode: "demo",
    engine: "Rule-based demo engine (keyword patterns, no AI)",
    notices: [
      "DEMO MODE: this result comes from simple keyword rules, not a live AI model. It can miss scams that use different wording and can flag harmless messages.",
    ],
  };
}

function summarize(level: string, signals: Signal[]): string {
  if (signals.length === 0) {
    return "The demo rules did not find common warning words in this text. That does NOT mean it is safe. Scammers change their wording all the time, so still verify any request for money or details through an official channel.";
  }
  // Lower-case only the first letter so acronyms like OTP / PIN stay readable.
  const names = signals.slice(0, 3).map((s) => s.title.charAt(0).toLowerCase() + s.title.slice(1));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  if (level === "Critical" || level === "High") {
    return `This conversation shows several classic scam warning signs: ${list}. Stop and verify independently before you share anything or send money.`;
  }
  return `Some warning signs were found: ${list}. Be cautious and verify the request through an official channel before acting.`;
}
