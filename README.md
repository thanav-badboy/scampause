# ScamPause

**Pause. Verify. Protect.**

ScamPause is an AI-assisted scam intervention web app built for the **PromptWars × Quad Bengaluru Fraud Shield** hackathon. It targets challenge stage **THE HOOK**: spotting manipulation (urgency, impersonation, threats, secrecy and suspicious demands) *before* money or data is lost.

A user pastes a call transcript, SMS, WhatsApp chat or email. ScamPause highlights the exact words that are warning signs, explains each one in plain English, and gives clear next steps. It is built for elderly people, students, job seekers and anyone who is not confident with technology.

## Features

- **One-screen flow:** paste a conversation → *Analyse* → safety report on the same page.
- **Three fictional demo scenarios:** fake police / "digital arrest", bank KYC / OTP scam, relative impersonation asking for urgent money.
- **Eight manipulation indicators:** authority impersonation, threats & intimidation, urgency & deadlines, secrecy & isolation, OTP / PIN / sensitive-data requests, payment demands, remote-access app requests, emotional manipulation & family impersonation.
- **Safety report:**
  - Risk level (Low / Medium / High / Critical) and a 0–100 **indicative** score. It is clearly labelled as *not* a probability of fraud.
  - Each warning sign shows **verbatim evidence excerpts** from the text and a plain-English "why it matters".
  - "Do this now" and "Do NOT" lists, plus an interactive next-step checklist.
  - "Already lost money?" panel with **1930** (tap-to-call) and **cybercrime.gov.in**.
- **Always-visible emergency guidance**: a top banner, the hero's golden rules and a dedicated section.
- **How it works** and a transparent **limitations** section.
- **Loading, empty, success and error states.**
- **Designed for elderly and non-technical users:**
  - An 18 px base text size, with most text at 19 px or larger.
  - Text contrast tuned for WCAG AAA (7:1 or more).
  - One plain typeface.
  - Large, clearly labelled buttons, with touch targets of 44 px or more.
  - Plain-language copy.
  - The report shows actions first ("Do this now" / "Do NOT"), then the evidence.
- **Accessibility:**
  - Visible labels on all inputs.
  - Screen-reader announcements when a check starts and finishes.
  - Focus moves to the result or error.
  - Visible focus rings and a skip link.
  - Support for reduced motion and pinch-zoom.
  - A print stylesheet for the advice.
  - Works down to 320 px wide screens.

## How the analysis works

```
Browser ──POST /api/analyze { text }──▶ Next.js route (server only)
                                         │
                ┌────────────────────────┼─────────────────────────┐
                ▼                        ▼                         ▼
       Google Gemini           Anthropic Claude            DEMO MODE
   (GEMINI_API_KEY, 1st)   (ANTHROPIC_API_KEY, 2nd)   (no key: rule-based)
                └────────────┬───────────┘
                             ▼
               Server-side validation (lib/validate.ts)
```

**AI mode** sends the conversation with a strict system prompt (`lib/prompt.ts`) and requests structured JSON. The text is treated as untrusted data, quotes must be verbatim, there are no definitive claims, and the model never asks for sensitive data. The server then **never trusts the model blindly**:

- Unknown categories are dropped.
- Every evidence quote is checked against the original text. Quotes that do not appear in it are removed, and the user is told how many.
- Signals with no verified evidence are dropped. If nothing is verified, the score is capped at 40.
- The risk level is **recomputed from the score**, so the two cannot disagree.
- Pre-written safe guidance (never share an OTP, don't pay under pressure, verify independently) is always merged in.

If the AI call fails (bad key, quota, network, timeout, refusal or malformed output), the server analyses the **same submitted text** with the rule-based engine. The result is labelled "DEMO MODE: live AI failed" and states the reason, for example "Gemini rejected the API key (HTTP 403)".

**Every request is analysed from scratch.** Nothing is cached, and the three demo scenarios are only sample text that fills the input box. Each result reports how many characters of *your* text it was built from, and every evidence quote is taken from that text.

**DEMO MODE** (`lib/demoAnalyzer.ts`) runs when no key is configured. It uses transparent keyword rules with fixed weights. Every result shows a "DEMO MODE: rule-based, not AI" badge and a notice. It is **not** presented as AI.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Google's official `@google/genai` SDK (primary AI) · `@anthropic-ai/sdk` (optional alternative). Vitest is used for tests.

## Setup

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local   # then replace your_key_here with your Gemini API key (or leave it for demo mode)
npm run dev                  # http://localhost:3000
```

Other scripts:

```bash
npm run build   # production build
npm start       # serve the production build
npm test        # run the analysis/validation test suite
npm run lint    # TypeScript type-check
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | One of the two keys for AI mode | Google Gemini API key. **Used first if present.** |
| `GEMINI_MODEL` | No | Pin a model. If unset, ScamPause tries `gemini-flash-latest`, `gemini-3.8-flash`, `gemini-3.5-flash`, then `gemini-2.5-flash`, moving on only when a model name is not found. |
| `GEMINI_THINKING_LEVEL` | No | `LOW` by default for fast replies. Can be `MINIMAL`, `MEDIUM`, `HIGH` or `DEFAULT` (model decides). |
| `ANTHROPIC_API_KEY` | One of the two keys for AI mode | Claude API key. Used when no Gemini key is set. |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-opus-5-5`. |
| `AI_PROVIDER` | No | Force `anthropic`, `gemini` or `demo`. |
| `RATE_LIMIT_MAX` | No | Analysis requests allowed per IP per window. Default `10`. `0` turns the limit off. |
| `RATE_LIMIT_WINDOW_SECONDS` | No | Length of the rate-limit window in seconds. Default `60`. |

Get a Gemini key at https://aistudio.google.com/apikey. The `your_key_here` placeholder is treated as "no key", so a copied but unedited `.env.local` stays in demo mode. Keys are read only in the server route. They are never prefixed with `NEXT_PUBLIC_` and are never sent to the browser. `GET /api/analyze` reports only the mode and model name, never a key. `.env*` files are git-ignored, and only `.env.example`, with empty placeholders, is committed.

With Claude, requests use structured JSON output and the API's server-side refusal fallback (`fallbacks: "default"`). If the primary model declines, the API retries on a fallback model in the same call.

## Rate limiting

`POST /api/analyze` allows **10 requests per IP per 60 seconds** by default (sliding window, see `lib/rateLimit.ts`). The check runs before the body is parsed or any AI call is made, so blocked requests cost nothing.

Over the limit, the API returns HTTP `429` with a `Retry-After` header and a plain-language message ("You have checked a lot of messages in a short time. Please wait about … and try again."), which the existing error panel shows. The response contains no IP address, configuration or other internals, and IP addresses are never logged.

**Limitation: the counters live in memory.** That is lightweight and needs no extra service, but on Vercel (serverless):
- each warm function instance keeps its own counters, so traffic spread across several instances can exceed the configured limit in total;
- counters reset when an instance cold-starts or is redeployed.

It reliably stops one client hammering the app, but it is not a strict global quota. For that, keep the same `checkRateLimit` interface and back it with a shared store such as Upstash Redis or Vercel KV, or add a rate-limit rule in the Vercel Firewall (WAF). Also set a spending cap or quota on the Gemini API key itself.

The client IP comes from the first `x-forwarded-for` entry (then `x-real-ip`). Vercel sets these headers itself, so they cannot be spoofed there. Behind another proxy, make sure it overwrites them. Visitors behind a shared IP (an office or mobile carrier NAT) share one limit.

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, **Add New → Project** and import the repo. The framework is auto-detected as Next.js.
3. Under **Settings → Environment Variables**, add `ANTHROPIC_API_KEY` *or* `GEMINI_API_KEY` (optional; without one the app runs in demo mode).
4. Deploy. The API route sets `maxDuration = 60` seconds for slower AI responses.

## Tests

Run `npm test`. There are 44 tests in five files.

`tests/arbitrary-input.test.ts` covers new messages that are not demo scenarios:
- An electricity-disconnection / payment-link message.
- A plain job-interview message.
- A bank OTP request.

For these it checks that each gets a different analysis, that evidence comes from that text only, and that no demo result is reused.

`tests/api-route.test.ts` calls the real route handler with a mocked network. It covers:
- Empty input is rejected.
- Demo mode is used when no key is set.
- Gemini is used when a key is set, ahead of Anthropic, and receives the exact text.
- The API key goes in a header, not the URL.
- When a Gemini model name is not found, the next one is tried.
- Falls back to the rule-based engine on a bad key or malformed JSON.
- `AI_PROVIDER=demo` forces demo mode.

`tests/rate-limit.test.ts` covers the per-IP limit: requests over the limit get a friendly `429` with `Retry-After` and no internals, each IP is counted separately, blocked requests never reach the AI provider, the window expires, `RATE_LIMIT_MAX=0` disables it, invalid settings fall back to the defaults, and the IP is read from proxy headers.

`tests/analysis.test.ts` covers:

- Each demo scenario is flagged High/Critical with the expected tactics.
- Every demo evidence excerpt is an exact substring of the input.
- A harmless message is Low *and* still carries the "this does not mean it is safe" warning.
- Score-to-level mapping.
- AI validation: invented quotes are removed, unknown categories are dropped, the level is recomputed from the score, the score is capped when nothing is verified, and malformed JSON is rejected.

## Limitations

- ScamPause is a **second opinion, not a verdict**. AI and rules can miss new scam scripts and can flag genuine messages.
- The score is an **indicative pattern-match assessment**, not a calibrated probability of fraud.
- **No warning signs ≠ safe.** Users are always told to verify money or data requests independently.
- **Text only.** It does not analyse audio or video and **does not detect deepfakes**.
- Demo mode is keyword-based and English-focused. It does not understand context or other languages.
- In AI mode the pasted text is processed by the configured AI provider. ScamPause itself does not store it. Users are told to remove real account numbers before pasting.
- No user accounts or history. Rate limiting is per server instance and in memory (see [Rate limiting](#rate-limiting)), so it is not a strict global quota on Vercel.

## Safety note

All sample conversations are fictional. ScamPause never asks for OTPs, passwords, account numbers or other sensitive information. It is not affiliated with any bank, police force or government body. In India, if money has been lost, call your bank immediately and the cybercrime helpline **1930**, and report at **cybercrime.gov.in**.
