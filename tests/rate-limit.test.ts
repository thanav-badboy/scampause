/**
 * Per-IP rate limiting on /api/analyze: limits per client, friendly 429 with Retry-After,
 * window expiry, configuration via env, and that a blocked request never reaches the AI provider.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import { checkRateLimit, clientIp, resetRateLimit } from "@/lib/rateLimit";

const TEXT = "This is your bank. Your account requires verification. Share your OTP immediately.";
const savedEnv = { ...process.env };

function post(ip: string) {
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` },
      body: JSON.stringify({ text: TEXT }),
    }),
  );
}

beforeEach(() => {
  resetRateLimit();
  delete process.env.GEMINI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.AI_PROVIDER;
  process.env.RATE_LIMIT_MAX = "3";
  process.env.RATE_LIMIT_WINDOW_SECONDS = "60";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  process.env = { ...savedEnv };
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("rate limiting", () => {
  it("allows up to the limit, then returns a friendly 429 with Retry-After", async () => {
    for (let i = 0; i < 3; i++) expect((await post("203.0.113.5")).status).toBe(200);
    const res = await post("203.0.113.5");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.error).toMatch(/Please wait about \d+ (seconds?|minutes?) and try again/);
    // No internals or secrets in the response
    expect(JSON.stringify(body)).not.toMatch(/203\.0\.113\.5|RATE_LIMIT|key|stack/i);
  });

  it("counts each IP separately", async () => {
    for (let i = 0; i < 3; i++) await post("198.51.100.1");
    expect((await post("198.51.100.1")).status).toBe(429);
    expect((await post("198.51.100.2")).status).toBe(200);
  });

  it("blocked requests never call the AI provider", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchSpy);
    for (let i = 0; i < 3; i++) await post("192.0.2.9");
    const calls = fetchSpy.mock.calls.length;
    expect((await post("192.0.2.9")).status).toBe(429);
    expect(fetchSpy.mock.calls.length).toBe(calls);
  });

  it("frees up again after the window passes", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(checkRateLimit("a", t0 + i).ok).toBe(true);
    const blocked = checkRateLimit("a", t0 + 10);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfterSeconds).toBe(60);
    expect(checkRateLimit("a", t0 + 60_000).ok).toBe(true);
  });

  it("RATE_LIMIT_MAX=0 disables the limiter", () => {
    process.env.RATE_LIMIT_MAX = "0";
    for (let i = 0; i < 50; i++) expect(checkRateLimit("b").ok).toBe(true);
  });

  it("invalid config falls back to the defaults (10 per 60 s)", () => {
    process.env.RATE_LIMIT_MAX = "lots";
    process.env.RATE_LIMIT_WINDOW_SECONDS = "-5";
    for (let i = 0; i < 10; i++) expect(checkRateLimit("c", 5_000 + i).ok).toBe(true);
    expect(checkRateLimit("c", 5_100).ok).toBe(false);
  });

  it("reads the client IP from proxy headers", () => {
    const req = (h: Record<string, string>) => new Request("http://x", { headers: h });
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(req({ "x-real-ip": "203.0.113.8" }))).toBe("203.0.113.8");
    expect(clientIp(req({}))).toBe("unknown");
  });
});
