import { describe, expect, it } from "vitest";
import { analyzeWithRules } from "@/lib/demoAnalyzer";
import { SCENARIOS } from "@/lib/scenarios";
import { levelFromScore } from "@/lib/scoring";
import { isVerbatim, normalizeAiResult, parseJsonLoose } from "@/lib/validate";

const scenario = (id: string) => SCENARIOS.find((s) => s.id === id)!.text;
const cats = (text: string) => analyzeWithRules(text).signals.map((s) => s.category);

describe("demo rule engine", () => {
  it("flags the digital arrest scenario as Critical with core tactics", () => {
    const r = analyzeWithRules(scenario("digital-arrest"));
    expect(r.riskLevel).toBe("Critical");
    expect(r.mode).toBe("demo");
    expect(cats(scenario("digital-arrest"))).toEqual(
      expect.arrayContaining([
        "authority_impersonation",
        "threats_intimidation",
        "secrecy_isolation",
        "payment_demand",
        "urgency_deadline",
      ]),
    );
  });

  it("flags the bank KYC scenario including OTP and remote access", () => {
    const r = analyzeWithRules(scenario("bank-kyc"));
    expect(["High", "Critical"]).toContain(r.riskLevel);
    expect(cats(scenario("bank-kyc"))).toEqual(expect.arrayContaining(["sensitive_info_request", "remote_access"]));
  });

  it("flags the relative impersonation scenario", () => {
    const r = analyzeWithRules(scenario("relative-impersonation"));
    expect(["High", "Critical"]).toContain(r.riskLevel);
    expect(cats(scenario("relative-impersonation"))).toEqual(
      expect.arrayContaining(["emotional_manipulation", "payment_demand", "secrecy_isolation"]),
    );
  });

  it("every evidence excerpt is an exact substring of the input", () => {
    for (const s of SCENARIOS) {
      for (const sig of analyzeWithRules(s.text).signals) {
        for (const e of sig.evidence) expect(s.text).toContain(e);
      }
    }
  });

  it("keeps a harmless message Low and still warns that it is not proof of safety", () => {
    const r = analyzeWithRules("Hi! Are we still meeting for lunch on Saturday at the cafe near the station?");
    expect(r.riskLevel).toBe("Low");
    expect(r.signals).toHaveLength(0);
    expect(r.summary.toLowerCase()).toContain("does not mean it is safe");
  });

  it("only flags identity details when they are requested, not merely mentioned", () => {
    expect(cats("A case was registered against your Aadhaar number yesterday.")).not.toContain("sensitive_info_request");
    expect(cats("Please confirm your Aadhaar number and date of birth.")).toContain("sensitive_info_request");
  });

  it("keeps acronyms readable in the summary", () => {
    expect(analyzeWithRules(scenario("bank-kyc")).summary).toMatch(/OTP, PIN/);
  });

  it("always includes the universal OTP and pressure rules", () => {
    const r = analyzeWithRules("Hello, just checking in about the weekend plan with everyone.");
    expect(r.doNot.join(" ")).toMatch(/OTP/);
    expect(r.doNot.join(" ")).toMatch(/pressure/);
  });
});

describe("risk levels", () => {
  it("maps score bands to levels", () => {
    expect(levelFromScore(0)).toBe("Low");
    expect(levelFromScore(24)).toBe("Low");
    expect(levelFromScore(25)).toBe("Medium");
    expect(levelFromScore(50)).toBe("High");
    expect(levelFromScore(75)).toBe("Critical");
    expect(levelFromScore(100)).toBe("Critical");
  });
});

describe("AI response validation", () => {
  const source = "Caller: This is the police. Tell me the OTP now or you will be arrested.";

  it("keeps verified quotes, drops invented ones, and recomputes level from score", () => {
    const r = normalizeAiResult(
      {
        riskScore: 88,
        riskLevel: "Low", // wrong on purpose: must be ignored
        summary: "Looks like a police impersonation scam.",
        signals: [
          {
            category: "sensitive_info_request",
            title: "Asks for OTP",
            severity: "high",
            evidence: ["Tell me the OTP now", "Send your PIN immediately"],
            explanation: "Nobody genuine asks for an OTP.",
          },
          {
            category: "threats_intimidation",
            title: "Arrest threat",
            severity: "high",
            evidence: ["you will be jailed for ten years"],
            explanation: "Invented quote only.",
          },
          { category: "not_a_category", title: "x", severity: "high", evidence: ["police"], explanation: "x" },
        ],
        recommendedActions: ["Hang up."],
        doNot: ["Do not share the OTP."],
        checklist: ["I hung up."],
      },
      source,
      "test",
    );
    expect(r.riskLevel).toBe("Critical");
    expect(r.signals.map((s) => s.category)).toEqual(["sensitive_info_request"]);
    expect(r.signals[0].evidence).toEqual(["Tell me the OTP now"]);
    expect(r.notices.join(" ")).toMatch(/could not be found/);
    expect(r.doNot[0]).toMatch(/Never share an OTP/);
    expect(r.mode).toBe("ai");
  });

  it("caps the score when no evidence can be verified", () => {
    const r = normalizeAiResult(
      { riskScore: 95, summary: "", signals: [], recommendedActions: [], doNot: [], checklist: [] },
      source,
      "test",
    );
    expect(r.riskScore).toBeLessThanOrEqual(40);
  });

  it("rejects malformed responses", () => {
    expect(() => normalizeAiResult({ foo: 1 }, source, "test")).toThrow();
    expect(() => normalizeAiResult("nope", source, "test")).toThrow();
  });

  it("parses JSON wrapped in prose or code fences", () => {
    expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(() => parseJsonLoose("no json here")).toThrow();
  });

  it("matches quotes regardless of case, spacing and curly quotes", () => {
    expect(isVerbatim("tell me  the otp", source)).toBe(true);
    expect(isVerbatim("Don’t tell", "Please don't tell Dad")).toBe(true);
    expect(isVerbatim("ab", source)).toBe(false);
  });
});
