import "server-only";

/**
 * Lightweight per-IP rate limiting for /api/analyze (sliding window, in memory).
 *
 * LIMITATION: state lives in the memory of one server instance. On Vercel (serverless), each warm
 * function instance keeps its own counters and loses them on a cold start, so the effective limit
 * across all instances can be higher than configured. It still stops a single client hammering a
 * warm instance, which is the common abuse case. For a strict global limit, back this with a shared
 * store (e.g. Upstash Redis / Vercel KV) or use Vercel's WAF rate limiting. See README.
 */

const DEFAULT_MAX = 10; // requests…
const DEFAULT_WINDOW_SECONDS = 60; // …per this many seconds, per IP
const MAX_TRACKED_CLIENTS = 10_000; // memory guard

const hits = new Map<string, number[]>();

export type RateLimitResult =
  | { ok: true; limit: number; remaining: number }
  | { ok: false; limit: number; retryAfterSeconds: number };

function readPositiveInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === "") return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
}

export function rateLimitConfig() {
  return {
    // RATE_LIMIT_MAX=0 turns the limiter off (e.g. for local load testing).
    max: readPositiveInt(process.env.RATE_LIMIT_MAX, DEFAULT_MAX),
    windowMs: Math.max(1, readPositiveInt(process.env.RATE_LIMIT_WINDOW_SECONDS, DEFAULT_WINDOW_SECONDS)) * 1000,
  };
}

/**
 * Best-effort client IP. On Vercel, x-forwarded-for is set by the platform (client-supplied values are
 * overwritten), so its first entry is the visitor. Elsewhere it may be spoofable; see README.
 */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const real = req.headers.get("x-real-ip")?.trim();
  return real || "unknown";
}

function prune(now: number, windowMs: number) {
  for (const [key, times] of hits) {
    if (times.length === 0 || now - times[times.length - 1] >= windowMs) hits.delete(key);
  }
  // Still too many distinct clients: drop the oldest-inserted entries.
  while (hits.size >= MAX_TRACKED_CLIENTS) {
    const oldest = hits.keys().next().value;
    if (oldest === undefined) break;
    hits.delete(oldest);
  }
}

/** Records one request for `key` and says whether it is allowed. */
export function checkRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  const { max, windowMs } = rateLimitConfig();
  if (max === 0) return { ok: true, limit: 0, remaining: Infinity };

  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    return { ok: false, limit: max, retryAfterSeconds };
  }

  if (!hits.has(key) && hits.size >= MAX_TRACKED_CLIENTS) prune(now, windowMs);
  recent.push(now);
  hits.set(key, recent);
  return { ok: true, limit: max, remaining: max - recent.length };
}

/** Test helper: clears all counters. */
export function resetRateLimit() {
  hits.clear();
}
