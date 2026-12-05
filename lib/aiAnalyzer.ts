import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { ApiError, GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from "@google/genai";
import { RESULT_SCHEMA, SYSTEM_PROMPT, buildUserMessage } from "./prompt";
import type { AnalysisResult } from "./types";
import { AiResponseError, normalizeAiResult, parseJsonLoose } from "./validate";

export type Provider = "gemini" | "anthropic" | "demo";

const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";
/**
 * Gemini model names change often. When GEMINI_MODEL is not set we try these in order and move on
 * only when a model name is not found (404). Any other error (bad key, quota) stops immediately.
 */
const DEFAULT_GEMINI_MODELS = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.5-flash", "gemini-2.5-flash"];
const TIMEOUT_MS = 50_000; // Claude request timeout
/** Per-attempt and total Gemini time limits; the API route itself allows 60 s. */
const GEMINI_ATTEMPT_TIMEOUT_MS = 40_000;
const GEMINI_TOTAL_TIMEOUT_MS = 50_000;

/**
 * Picks the provider from server-side env vars. Keys never leave the server.
 * Order: AI_PROVIDER override → Gemini (if GEMINI_API_KEY) → Anthropic (if ANTHROPIC_API_KEY) → rule-based demo.
 */
const PLACEHOLDER_KEYS = new Set(["your_key_here", "your-api-key", "changeme"]);

/** A key counts only if it is set and is not the placeholder copied from .env.example. */
function isRealKey(value: string | undefined): boolean {
  const v = value?.trim();
  return Boolean(v) && !PLACEHOLDER_KEYS.has(v!.toLowerCase());
}

export function resolveProvider(): Provider {
  const forced = process.env.AI_PROVIDER?.trim().toLowerCase();
  const hasGemini = isRealKey(process.env.GEMINI_API_KEY);
  const hasAnthropic = isRealKey(process.env.ANTHROPIC_API_KEY);
  if (forced === "demo") return "demo";
  if (forced === "gemini" && hasGemini) return "gemini";
  if (forced === "anthropic" && hasAnthropic) return "anthropic";
  if (hasGemini) return "gemini";
  if (hasAnthropic) return "anthropic";
  return "demo";
}

function geminiModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured ? [configured] : DEFAULT_GEMINI_MODELS;
}

export function providerLabel(p: Provider): string {
  if (p === "gemini") return `Google Gemini (${geminiModels()[0]})`;
  if (p === "anthropic") return `Anthropic Claude (${process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL})`;
  return "Rule-based demo engine";
}

export async function analyzeWithAi(provider: Exclude<Provider, "demo">, text: string): Promise<AnalysisResult> {
  const { raw, engine } = provider === "gemini" ? await callGemini(text) : await callAnthropic(text);
  return normalizeAiResult(parseJsonLoose(raw), text, engine);
}

/** Uses Google's official @google/genai SDK. The key is read here, on the server, and never logged. */
async function callGemini(text: string): Promise<{ raw: string; engine: string }> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY?.trim(),
    // One retry for transient errors (429 / 5xx); after that the route falls back to demo mode.
    httpOptions: { timeout: GEMINI_ATTEMPT_TIMEOUT_MS, retryOptions: { attempts: 2 } },
  });
  // One deadline for the whole call (retries and model fallbacks), kept under the 60 s route limit.
  const deadline = AbortSignal.timeout(GEMINI_TOTAL_TIMEOUT_MS);
  const thinkingLevel = geminiThinkingLevel();
  let lastError: AiResponseError | null = null;

  for (const model of geminiModels()) {
    let useThinking = thinkingLevel !== null;
    let response: GenerateContentResponse | undefined;
    while (!response) {
      try {
        response = await ai.models.generateContent({
          model,
          contents: buildUserMessage(text),
          config: {
            systemInstruction: SYSTEM_PROMPT,
            temperature: 0.2,
            // Structured output: Gemini must return JSON matching the ScamPause analysis schema.
            responseMimeType: "application/json",
            responseJsonSchema: RESULT_SCHEMA,
            // Spotting manipulation in a short text needs little deliberate reasoning; low thinking keeps replies fast.
            ...(useThinking && thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
            abortSignal: deadline,
          },
        });
      } catch (err) {
        if (err instanceof ApiError) {
          // Older models may not accept thinkingLevel: retry this model once without it.
          if (err.status === 400 && useThinking) {
            useThinking = false;
            continue;
          }
          if (err.status === 404) break; // model name not found: try the next one
          throw new AiResponseError(describeGeminiStatus(err.status));
        }
        const name = err instanceof Error ? err.name : "";
        if (name === "TimeoutError" || name === "AbortError" || deadline.aborted) {
          throw new AiResponseError("Gemini took too long to respond.");
        }
        throw new AiResponseError("Gemini could not be reached.");
      }
    }
    if (!response) {
      lastError = new AiResponseError(`Gemini model "${model}" was not found.`);
      continue;
    }

    const blocked = response.promptFeedback?.blockReason;
    if (blocked) throw new AiResponseError(`Gemini declined to analyse this text (${blocked}).`);
    const out = response.text?.trim();
    if (!out) {
      const reason = response.candidates?.[0]?.finishReason;
      throw new AiResponseError(reason ? `Gemini returned no text (${reason}).` : "Gemini returned an empty response.");
    }
    return { raw: out, engine: `Google Gemini (${response.modelVersion || model})` };
  }
  throw lastError ?? new AiResponseError("No Gemini model is available.");
}

/** GEMINI_THINKING_LEVEL: MINIMAL | LOW (default) | MEDIUM | HIGH, or "default" to let the model decide. */
function geminiThinkingLevel(): ThinkingLevel | null {
  const raw = (process.env.GEMINI_THINKING_LEVEL?.trim() || "LOW").toUpperCase();
  if (raw === "DEFAULT" || raw === "AUTO") return null;
  return (Object.values(ThinkingLevel) as string[]).includes(raw) ? (raw as ThinkingLevel) : ThinkingLevel.LOW;
}

function describeGeminiStatus(status: number): string {
  if (status === 400) return "Gemini rejected the request (HTTP 400). Check that GEMINI_API_KEY is valid.";
  if (status === 401 || status === 403) return `Gemini rejected the API key (HTTP ${status}).`;
  if (status === 429) return "Gemini quota or rate limit reached (HTTP 429).";
  if (status >= 500) return `Gemini had a server error (HTTP ${status}).`;
  return `Gemini request failed (HTTP ${status}).`;
}

async function callAnthropic(text: string): Promise<{ raw: string; engine: string }> {
  const model = process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL;
  const client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    timeout: TIMEOUT_MS,
    maxRetries: 1,
  });
  let response;
  try {
    response = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      // If the primary model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(text) }],
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: RESULT_SCHEMA as unknown as Record<string, unknown> },
      },
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new AiResponseError("Claude rejected the API key (HTTP 401).");
    if (err instanceof Anthropic.RateLimitError) throw new AiResponseError("Claude rate limit reached (HTTP 429).");
    if (err instanceof Anthropic.APIConnectionError) throw new AiResponseError("Claude could not be reached.");
    if (err instanceof Anthropic.APIError) throw new AiResponseError(`Claude request failed (HTTP ${err.status ?? "?"}).`);
    throw err;
  }

  if (response.stop_reason === "refusal") throw new AiResponseError("The AI model declined to analyse this text.");
  if (response.stop_reason === "max_tokens") throw new AiResponseError("The AI response was cut off before it finished.");
  const out = response.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
  if (!out) throw new AiResponseError("The AI returned an empty response.");
  return { raw: out, engine: `Anthropic Claude (${response.model || model})` };
}
