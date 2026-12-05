/**
 * Exercises the real /api/analyze route handler with a mocked network, covering:
 * provider selection, that the exact user text is sent to Gemini, Gemini model fallback,
 * graceful fallback to rule-based analysis, and empty-input handling.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST, GET } from "@/app/api/analyze/route";
import type { AnalysisResult } from "@/lib/types";
import { resetRateLimit } from "@/lib/rateLimit";

const TEST_3 = "This is your bank. Your account requires verification. Share your OTP immediately.";

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function geminiReply(obj: unknown) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const savedEnv = { ...process.env };

beforeEach(() => {
  resetRateLimit();
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.AI_PROVIDER;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  process.env = { ...savedEnv };
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("POST /api/analyze", () => {
  it("rejects empty and whitespace input", async () => {
    for (const body of [{ text: "" }, { text: "    " }, {}, "not json"]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeTruthy();
    }
  });

  it("uses DEMO MODE on the submitted text when no AI key is set", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await post({ text: TEST_3 });
    const j = (await res.json()) as AnalysisResult;
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(j.mode).toBe("demo");
    expect(j.analyzedChars).toBe(TEST_3.length);
    expect(j.signals.flatMap((s) => s.evidence).every((e) => TEST_3.includes(e))).toBe(true);
    expect((await (await GET()).json()).mode).toBe("demo");
  });

  it("uses LIVE Gemini when GEMINI_API_KEY is set, sending the exact user text", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.ANTHROPIC_API_KEY = "also-set"; // Gemini must still win
    const fetchSpy = vi.fn(async () =>
      geminiReply({
        riskScore: 80,
        summary: "Matches a bank OTP scam pattern.",
        signals: [
          {
            category: "sensitive_info_request",
            title: "Asks for your OTP",
            severity: "high",
            evidence: ["Share your OTP immediately."],
            explanation: "Banks never ask for OTPs.",
          },
        ],
        recommendedActions: ["Call your bank on the number on your card."],
        doNot: ["Do not share the OTP."],
        checklist: ["I did not share my OTP."],
      }),
    );
    vi.stubGlobal("fetch", fetchSpy);

    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("ai");
    expect(j.engine).toMatch(/Gemini/);
    expect(j.riskLevel).toBe("Critical");
    expect(j.signals[0].evidence).toEqual(["Share your OTP immediately."]);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string | URL, RequestInit];
    expect(String(url)).toContain("generativelanguage.googleapis.com");
    expect(String(url)).not.toContain("test-key"); // key goes in a header, not the URL
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("test-key");
    // Structured output: the ScamPause JSON schema is sent with the request.
    expect(String(init.body)).toContain('"responseMimeType":"application/json"');
    expect(String(init.body)).toContain('"responseJsonSchema"');
    expect(String(init.body)).toContain(JSON.stringify(TEST_3).slice(1, -1));
    expect((await (await GET()).json()).mode).toBe("ai");
  });

  it("tries the next Gemini model when one is not found (404)", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 404 }))
      .mockResolvedValueOnce(
        geminiReply({ riskScore: 10, summary: "Few signs.", signals: [], recommendedActions: [], doNot: [], checklist: [] }),
      );
    vi.stubGlobal("fetch", fetchSpy);
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(j.mode).toBe("ai");
  });

  it("falls back to rule-based analysis of the same text when Gemini fails, and says so", async () => {
    process.env.GEMINI_API_KEY = "bad-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("demo");
    expect(j.aiFallback).toBe(true);
    expect(j.notices[0]).toMatch(/Live AI analysis failed: Gemini rejected the API key \(HTTP 403\)/);
    expect(j.signals.map((s) => s.category)).toContain("sensitive_info_request");
  });

  it("falls back when Gemini returns malformed JSON", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }))),
    );
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("demo");
    expect(j.aiFallback).toBe(true);
  });

  it("treats the .env.example placeholder as no key (stays in DEMO MODE)", async () => {
    process.env.GEMINI_API_KEY = "your_key_here";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("demo");
    expect(j.aiFallback).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("handles Gemini rate limits (429) gracefully", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: { code: 429, message: "quota" } }), { status: 429 })),
    );
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("demo");
    expect(j.aiFallback).toBe(true);
    expect(j.notices[0]).toMatch(/rate limit/i);
  });

  it("never writes the API key to the logs", async () => {
    process.env.GEMINI_API_KEY = "secret-key-123";
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
    await post({ text: TEST_3 });
    const logged = JSON.stringify(logSpy.mock.calls);
    expect(logged).not.toContain("secret-key-123");
  });

  it("AI_PROVIDER=demo forces rule-based mode even with a key", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.AI_PROVIDER = "demo";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const j = (await (await post({ text: TEST_3 })).json()) as AnalysisResult;
    expect(j.mode).toBe("demo");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
