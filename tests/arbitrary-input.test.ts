/**
 * Guards against "canned" results: new, never-seen messages must be analysed on their own content.
 */
import { describe, expect, it } from "vitest";
import { analyzeWithRules } from "@/lib/demoAnalyzer";
import { SCENARIOS } from "@/lib/scenarios";

const TEST_1 = "Your electricity connection will be disconnected tonight. Pay immediately using this payment link.";
const TEST_2 =
  "Hello, your job application has been shortlisted. Please attend the interview tomorrow. Here are the company details.";
const TEST_3 = "This is your bank. Your account requires verification. Share your OTP immediately.";

const cats = (t: string) => analyzeWithRules(t).signals.map((s) => s.category).sort();
const allEvidence = (t: string) => analyzeWithRules(t).signals.flatMap((s) => s.evidence);

describe("new, unpredefined messages", () => {
  it("TEST 1 (electricity disconnection + payment link) is High or Critical with threat, payment and urgency", () => {
    const r = analyzeWithRules(TEST_1);
    expect(["High", "Critical"]).toContain(r.riskLevel);
    expect(cats(TEST_1)).toEqual(expect.arrayContaining(["threats_intimidation", "payment_demand", "urgency_deadline"]));
  });

  it("TEST 2 (plain job interview message) is Low with no signals, and still warns it is not proof of safety", () => {
    const r = analyzeWithRules(TEST_2);
    expect(r.riskLevel).toBe("Low");
    expect(r.signals).toHaveLength(0);
    expect(r.summary).toMatch(/does NOT mean it is safe/i);
  });

  it("TEST 3 (bank OTP request) is High or Critical with authority, OTP and urgency", () => {
    const r = analyzeWithRules(TEST_3);
    expect(["High", "Critical"]).toContain(r.riskLevel);
    expect(cats(TEST_3)).toEqual(
      expect.arrayContaining(["authority_impersonation", "sensitive_info_request", "urgency_deadline"]),
    );
  });

  it("each test produces a different analysis", () => {
    const sigs = [TEST_1, TEST_2, TEST_3].map((t) => JSON.stringify([cats(t), analyzeWithRules(t).riskScore]));
    expect(new Set(sigs).size).toBe(3);
  });

  it("evidence always comes from the submitted text, never from the demo scenarios", () => {
    for (const t of [TEST_1, TEST_2, TEST_3]) {
      for (const e of allEvidence(t)) expect(t).toContain(e);
    }
    const scenarioText = SCENARIOS.map((s) => s.text).join("\n");
    for (const e of allEvidence(TEST_1).concat(allEvidence(TEST_3))) {
      expect(scenarioText.includes(e)).toBe(false);
    }
  });

  it("does not return a demo scenario's result for unrelated input", () => {
    const scenarioResults = SCENARIOS.map((s) => JSON.stringify(analyzeWithRules(s.text).signals));
    for (const t of [TEST_1, TEST_2, TEST_3]) {
      expect(scenarioResults).not.toContain(JSON.stringify(analyzeWithRules(t).signals));
    }
  });

  it("is deterministic for the same input and changes when the input changes", () => {
    expect(analyzeWithRules(TEST_3)).toEqual(analyzeWithRules(TEST_3));
    const edited = "This is your bank. Please visit your branch with your ID card next week.";
    expect(cats(edited)).not.toContain("sensitive_info_request");
  });
});
