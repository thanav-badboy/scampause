import { NextResponse } from "next/server";
import { analyzeWithAi, providerLabel, resolveProvider } from "@/lib/aiAnalyzer";
import { analyzeWithRules } from "@/lib/demoAnalyzer";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS, type AnalysisResult, type AnalyzeErrorBody } from "@/lib/types";
import { AiResponseError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Lets the UI show whether live AI or demo mode is active. Reveals no secrets. */
export async function GET() {
  const provider = resolveProvider();
  return NextResponse.json({
    mode: provider === "demo" ? "demo" : "ai",
    engine: providerLabel(provider),
  });
}

export async function POST(req: Request) {
  // Per-IP limit, checked before any parsing or AI call, to protect the AI provider quota.
  const limit = checkRateLimit(clientIp(req));
  if (!limit.ok) {
    const wait = limit.retryAfterSeconds;
    const when = wait < 60 ? `about ${wait} second${wait === 1 ? "" : "s"}` : `about ${Math.ceil(wait / 60)} minute${wait > 60 ? "s" : ""}`;
    return NextResponse.json<AnalyzeErrorBody>(
      {
        error: `You have checked a lot of messages in a short time. Please wait ${when} and try again.`,
      },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(wait) } },
    );
  }

  let text: unknown;
  try {
    const body = (await req.json()) as { text?: unknown };
    text = body?.text;
  } catch {
    return error("Please send the conversation as JSON: { \"text\": \"...\" }.", 400);
  }

  if (typeof text !== "string") return error("Please paste a conversation to analyse.", 400);
  const cleaned = text.replace(/\u0000/g, "").trim();
  if (cleaned.length < MIN_INPUT_CHARS) {
    return error(`Please paste a little more of the conversation (at least ${MIN_INPUT_CHARS} characters).`, 400);
  }
  if (cleaned.length > MAX_INPUT_CHARS) {
    return error(`That text is too long. Please paste up to ${MAX_INPUT_CHARS.toLocaleString("en-IN")} characters.`, 413);
  }

  // Every request is analysed from scratch on exactly this text. Nothing is cached or reused.
  const provider = resolveProvider();
  if (provider === "demo") {
    return respond({ ...analyzeWithRules(cleaned), analyzedChars: cleaned.length });
  }

  try {
    return respond({ ...(await analyzeWithAi(provider, cleaned)), analyzedChars: cleaned.length });
  } catch (err) {
    // Never leak provider error bodies (they can echo request data). Log server-side only.
    console.error("[analyze] AI analysis failed:", err instanceof Error ? err.message : err);
    const reason =
      err instanceof AiResponseError ? err.message : "The AI service could not be reached or returned an error.";
    const fallback = analyzeWithRules(cleaned);
    fallback.notices = [
      `Live AI analysis failed: ${reason} Your text was checked with the rule-based demo engine instead, so you still get guidance.`,
      ...fallback.notices,
    ];
    return respond({ ...fallback, analyzedChars: cleaned.length, aiFallback: true });
  }
}

function respond(result: AnalysisResult) {
  return NextResponse.json<AnalysisResult>(result, { headers: { "Cache-Control": "no-store" } });
}

function error(message: string, status: number) {
  return NextResponse.json<AnalyzeErrorBody>({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
