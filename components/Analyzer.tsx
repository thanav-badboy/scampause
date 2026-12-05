"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AlertTriangle, ArrowRight, Check, Cpu, FileText, Loader2, RotateCcw, ScanSearch, ShieldCheck } from "lucide-react";
import { isAnalysisResult } from "@/lib/analysisSchema";
import { SCENARIOS } from "@/lib/scenarios";
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS, type AnalysisResult } from "@/lib/types";
import { ResultView } from "./ResultView";

type Status = "idle" | "loading" | "success" | "error";
type ModeInfo = { mode: "ai" | "demo"; engine: string } | null;

/**
 * Short, calm entrance for each state panel. There is deliberately no exit animation: the new state
 * replaces the old one immediately, so a fast result can never be held back behind an exiting panel.
 */
const swap = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export function Analyzer() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [activeScenario, setActiveScenario] = useState<string | null>(null);
  const [modeInfo, setModeInfo] = useState<ModeInfo>(null);
  const [announcement, setAnnouncement] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setModeInfo(d))
      .catch(() => setModeInfo(null));
  }, []);

  // Move focus to new content so keyboard and screen-reader users are taken straight to it.
  // Called when the new panel mounts (after the short exit animation of the previous one).
  function focusResult() {
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    verdictRef.current?.focus({ preventScroll: true });
  }
  function focusError() {
    errorRef.current?.focus({ preventScroll: true });
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength < MIN_INPUT_CHARS;
  const tooLong = text.length > MAX_INPUT_CHARS;
  const loading = status === "loading";
  const canAnalyze = !tooShort && !tooLong && !loading;

  async function analyze() {
    if (tooShort || tooLong || loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setAnnouncement("Checking the conversation. Please wait.");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Something went wrong. Please try again.";
        throw new Error(msg);
      }
      if (!isAnalysisResult(data)) throw new Error("We received an unexpected response. Please try again.");
      setResult(data);
      setStatus("success");
      setAnnouncement(
        `Check complete. ${data.riskLevel} risk. ${data.signals.length} warning sign${data.signals.length === 1 ? "" : "s"} found.`,
      );
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      // fetch() rejects with a TypeError ("Failed to fetch") when the network is down.
      const friendly =
        e instanceof TypeError
          ? "We could not reach ScamPause. Please check your internet connection and try again."
          : e instanceof Error
            ? e.message
            : "Something went wrong. Please try again.";
      setError(friendly);
      setStatus("error");
      setAnnouncement("");
    }
  }

  function loadScenario(id: string) {
    const s = SCENARIOS.find((x) => x.id === id);
    if (!s) return;
    setText(s.text);
    setActiveScenario(id);
    setStatus("idle");
    setResult(null);
    setError("");
    setAnnouncement(`Example loaded: ${s.label}. Press "Check this conversation" to continue.`);
    // Bring the text box and the main button back into view (important on small phones).
    requestAnimationFrame(() => {
      document.getElementById("step-1")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function reset() {
    abortRef.current?.abort();
    setText("");
    setActiveScenario(null);
    setResult(null);
    setError("");
    setStatus("idle");
    setAnnouncement("Cleared. You can paste a new conversation.");
    // The text box is always mounted, so focus it right away (rAF is paused in background tabs).
    inputRef.current?.focus({ preventScroll: true });
    document.getElementById("step-1")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Screen-reader status announcements (always present so changes are read out) */}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {/* Step 1: input */}
      <div id="step-1" className="panel relative scroll-mt-24 overflow-hidden rounded-2xl p-5 sm:p-8">
        {/* Top edge light */}
        <div aria-hidden className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-signal/70 to-transparent" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <label htmlFor="conversation" className="text-2xl font-bold text-ink-100">
            <span className="tech-label mb-1 block text-signal-soft">Step 1 of 2</span>
            Paste the message or conversation
          </label>
          {modeInfo && <ModeBadge mode={modeInfo.mode} />}
        </div>
        <p id="input-help" className="mt-2 text-lg leading-relaxed text-ink-300">
          This can be an SMS, a WhatsApp chat, an email, or what a caller said to you. Please remove your real account
          numbers first.
        </p>

        <div className="relative mt-5">
          <textarea
            id="conversation"
            ref={inputRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setActiveScenario(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) analyze();
            }}
            rows={9}
            readOnly={loading}
            placeholder={"For example:\nCaller: This is the police. A case has been filed against you. Pay the fine now or you will be arrested."}
            aria-describedby="input-help char-count input-status"
            aria-invalid={tooLong}
            className="block w-full resize-y rounded-xl border-2 border-ink-600 bg-ink-950/80 p-4 text-lg leading-relaxed text-ink-100 transition-[border-color,box-shadow] placeholder:text-ink-400 focus:border-signal focus:shadow-[0_0_0_4px_rgb(43_217_245/0.18),0_0_32px_-8px_rgb(43_217_245/0.45)] focus:outline-none"
          />
          {/* While checking, a scan line passes over the user's own text */}
          {loading && (
            <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
              <div className="absolute inset-0 bg-signal/[0.03]" />
              <div className="scan-line absolute inset-x-0 h-12 -translate-y-full bg-gradient-to-b from-transparent to-signal/25">
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-signal shadow-[0_0_14px_2px_rgb(43_217_245/0.7)]" />
              </div>
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-base text-ink-300">
          <span>Your text is not saved.</span>
          <span id="char-count" className={`font-mono text-[0.95rem] ${tooLong ? "font-bold text-red-300" : ""}`}>
            {text.length.toLocaleString("en-IN")} of {MAX_INPUT_CHARS.toLocaleString("en-IN")} characters
          </span>
        </div>

        <p id="input-status" className="mt-3 min-h-7 text-base font-semibold" aria-live="polite">
          {tooLong ? (
            <span className="text-red-300">This text is too long. Please shorten it.</span>
          ) : trimmedLength === 0 ? (
            <span className="text-ink-300">Paste some text, or choose an example below.</span>
          ) : tooShort ? (
            <span className="text-amber-soft">Please add a little more text (at least {MIN_INPUT_CHARS} characters).</span>
          ) : null}
        </p>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <motion.button
            type="button"
            onClick={analyze}
            disabled={!canAnalyze}
            aria-busy={loading}
            whileHover={canAnalyze ? { y: -2 } : undefined}
            whileTap={canAnalyze ? { scale: 0.98 } : undefined}
            className="group relative inline-flex min-h-16 flex-1 items-center justify-center gap-3 overflow-hidden rounded-xl bg-signal px-6 text-xl font-bold text-ink-950 shadow-[0_12px_36px_-12px_rgb(43_217_245/0.8)] transition-colors hover:bg-signal-soft disabled:cursor-not-allowed disabled:border-2 disabled:border-ink-600 disabled:bg-ink-800 disabled:text-ink-300 disabled:shadow-none"
          >
            {loading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-signal-soft motion-reduce:animate-none" aria-hidden />
                Checking…
              </>
            ) : (
              <>
                <ScanSearch className="h-6 w-6" aria-hidden />
                Check this conversation
                <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-1 group-disabled:translate-x-0" aria-hidden />
              </>
            )}
          </motion.button>
          {text && (
            <motion.button
              type="button"
              onClick={reset}
              whileTap={{ scale: 0.98 }}
              className="inline-flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 border-ink-400/70 bg-ink-950/40 px-6 text-lg font-bold text-ink-100 transition-colors hover:border-ink-300 hover:bg-ink-800"
            >
              <RotateCcw className="h-5 w-5" aria-hidden /> Clear text
            </motion.button>
          )}
        </div>
      </div>

      {/* Examples */}
      <div className="rounded-2xl border border-ink-600/60 bg-ink-900/50 p-5 sm:p-8">
        <h3 className="text-xl font-bold text-ink-100">No message to check? Try an example</h3>
        <p className="mt-1 text-lg text-ink-300">These are made-up conversations. All names and numbers are fictional.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-3" role="group" aria-label="Example conversations">
          {SCENARIOS.map((s, i) => {
            const active = activeScenario === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => loadScenario(s.id)}
                aria-pressed={active}
                className={`card-interactive min-h-16 rounded-xl border-2 px-5 py-4 text-left ${
                  active
                    ? "border-signal bg-signal/10 shadow-[0_0_0_1px_rgb(43_217_245/0.25),0_0_32px_-12px_rgb(43_217_245/0.6)]"
                    : "border-ink-600 bg-ink-850 hover:bg-ink-800"
                }`}
              >
                <span className="tech-label flex items-center gap-2 text-ink-400">
                  <FileText className="h-4 w-4" aria-hidden /> Example {String(i + 1).padStart(2, "0")}
                </span>
                <span className="mt-2 block text-lg font-bold text-ink-100">{s.label}</span>
                <span className="mt-1 block text-base leading-snug text-ink-300">{s.description}</span>
                {active && (
                  <span className="mt-2 flex items-center gap-1.5 text-base font-semibold text-signal-soft">
                    <Check className="h-5 w-5" aria-hidden /> Loaded into the box above
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: output */}
      <div ref={resultRef} className="scroll-mt-24">
        <h3 className="mb-4 text-2xl font-bold text-ink-100">
          <span className="tech-label mb-1 block text-signal-soft">Step 2 of 2</span>
          Read your safety report
        </h3>
        <div>
          {status === "idle" && (
            <motion.div key="idle" {...swap}>
              <EmptyState />
            </motion.div>
          )}
          {status === "loading" && (
            <motion.div key="loading" {...swap}>
              <LoadingState demo={modeInfo?.mode !== "ai"} chars={text.trim().length} />
            </motion.div>
          )}
          {status === "error" && (
            <motion.div key="error" {...swap}>
              <OnMount run={focusError} />
              <div
                ref={errorRef}
                tabIndex={-1}
                role="alert"
                className="rounded-2xl border-2 border-red-400 bg-red-950 p-6 focus:outline-none"
              >
                <p className="flex items-center gap-2 text-2xl font-bold text-red-100">
                  <AlertTriangle className="h-7 w-7" aria-hidden /> We could not check this
                </p>
                <p className="mt-3 text-lg text-red-50">{error}</p>
                <p className="mt-3 text-lg text-red-100">
                  While you wait: never share an OTP or PIN, and do not send money under pressure.
                </p>
                <motion.button
                  type="button"
                  onClick={analyze}
                  disabled={tooShort || tooLong}
                  whileTap={{ scale: 0.98 }}
                  className="mt-5 inline-flex min-h-14 items-center gap-2 rounded-xl bg-signal px-6 text-lg font-bold text-ink-950 transition-colors hover:bg-signal-soft disabled:opacity-60"
                >
                  <RotateCcw className="h-5 w-5" aria-hidden /> Try again
                </motion.button>
              </div>
            </motion.div>
          )}
          {status === "success" && result && (
            <motion.div key="success" {...swap}>
              <OnMount run={focusResult} />
              <ResultView ref={verdictRef} result={result} onReset={reset} />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Runs a callback once, after its siblings have mounted (used to move focus to freshly shown content). */
function OnMount({ run }: { run: () => void }) {
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    run();
  });
  return null;
}

function ModeBadge({ mode }: { mode: "ai" | "demo" }) {
  return mode === "ai" ? (
    <span className="tech-label inline-flex items-center gap-2 rounded-full border border-signal/60 bg-signal/10 px-3 py-1.5 text-signal-soft">
      <span className="relative flex h-2.5 w-2.5" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal" />
      </span>
      LIVE AI ANALYSIS
    </span>
  ) : (
    <span className="tech-label inline-flex items-center gap-2 rounded-full border border-amber-brand/70 bg-amber-950/70 px-3 py-1.5 text-amber-soft">
      <Cpu className="h-4 w-4" aria-hidden /> DEMO MODE: keyword check (no AI key)
    </span>
  );
}

function EmptyState() {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-ink-600 px-6 py-12 text-center">
      <div aria-hidden className="cyber-grid absolute inset-0 opacity-60" />
      <div className="relative grid h-16 w-16 place-items-center rounded-2xl border border-signal/30 bg-signal/10">
        <ShieldCheck className="h-9 w-9 text-signal-soft" aria-hidden />
      </div>
      <p className="relative mt-4 text-xl font-bold text-ink-100">Your report will appear here</p>
      <p className="relative mt-2 max-w-md text-lg leading-relaxed text-ink-300">
        It shows how risky the message looks, the exact words that are warning signs, and what to do next.
      </p>
    </div>
  );
}

const CHECKS = [
  "Threats and fake officials",
  "Rushing you and asking for secrecy",
  "Requests for OTP, money or apps",
  "Matching the exact words as evidence",
];

/**
 * Processing indicator. The checks advance on a timer purely as a visual cue (the real analysis is one request);
 * an elapsed counter reassures people during a slower AI check. The safety reminder is shown immediately.
 */
function LoadingState({ demo, chars }: { demo: boolean; chars: number }) {
  const reduce = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(t);
  }, []);
  const stepEvery = demo ? 1 : 3;
  const active = Math.min(Math.floor(elapsed / stepEvery), CHECKS.length - 1);

  return (
    <div className="panel relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <div aria-hidden className="cyber-grid absolute inset-0 opacity-50" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="tech-label flex items-center gap-2 text-signal-soft">
            <span className="relative flex h-2.5 w-2.5" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-70 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal" />
            </span>
            {demo ? "Keyword check running" : "AI analysis running"}
          </p>
          <p className="font-mono text-base text-ink-300" aria-hidden>
            {chars.toLocaleString("en-IN")} chars · {elapsed}s
          </p>
        </div>
        <p className="mt-3 text-2xl font-bold text-ink-100">Checking for scam warning signs…</p>
        <p className="mt-2 text-lg text-ink-300">
          {demo ? "This takes a second or two." : "The AI is reading the conversation. This can take up to a minute."}
        </p>

        <div className="relative mt-6 h-2 overflow-hidden rounded-full bg-ink-700" aria-hidden>
          <div className="animate-scan absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-signal to-transparent" />
        </div>

        <ul className="mt-6 space-y-3 text-lg">
          {CHECKS.map((c, i) => {
            const done = i < active;
            const now = i === active;
            return (
              <motion.li
                key={c}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: reduce ? 0 : i * 0.06 }}
                className={`flex items-center gap-3 ${done ? "text-ink-200" : now ? "text-ink-100" : "text-ink-400"}`}
              >
                <span
                  aria-hidden
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${
                    done
                      ? "border-signal/60 bg-signal/15 text-signal-soft"
                      : now
                        ? "border-signal text-signal"
                        : "border-ink-600 text-ink-400"
                  }`}
                >
                  {done ? (
                    <Check className="h-4 w-4" />
                  ) : now ? (
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                {c}
              </motion.li>
            );
          })}
        </ul>
        <p className="mt-6 flex items-start gap-2 rounded-xl border border-amber-brand/50 bg-amber-950/50 p-4 text-lg font-semibold text-amber-soft">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
          Meanwhile: do not share any OTP or send any money.
        </p>
      </div>
    </div>
  );
}
