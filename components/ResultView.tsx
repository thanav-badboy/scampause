"use client";

import { forwardRef, useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import {
  AlertOctagon,
  Bot,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Info,
  ListChecks,
  Phone,
  Printer,
  Quote,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { RISK_LEVELS, type AnalysisResult, type RiskLevel, type Signal } from "@/lib/types";

const LEVEL_STYLE: Record<
  RiskLevel,
  { border: string; text: string; bar: string; stroke: string; glow: string; headline: string; plain: string }
> = {
  Low: {
    border: "border-emerald-400",
    text: "text-emerald-300",
    bar: "bg-emerald-400",
    stroke: "#34d399",
    glow: "rgb(52 211 153 / 0.35)",
    headline: "Few warning signs found",
    plain: "We found little that matches common scams. Still be careful with any request for money or details.",
  },
  Medium: {
    border: "border-amber-brand",
    text: "text-amber-soft",
    bar: "bg-amber-brand",
    stroke: "#f5b301",
    glow: "rgb(245 179 1 / 0.35)",
    headline: "Some warning signs. Be careful.",
    plain: "Parts of this match common scam tricks. Check before you do anything.",
  },
  High: {
    border: "border-orange-400",
    text: "text-orange-300",
    bar: "bg-orange-400",
    stroke: "#fb923c",
    glow: "rgb(251 146 60 / 0.38)",
    headline: "Strong scam warning signs",
    plain: "This looks like a common scam. Do not pay or share anything.",
  },
  Critical: {
    border: "border-red-400",
    text: "text-red-300",
    bar: "bg-red-500",
    stroke: "#f87171",
    glow: "rgb(248 113 113 / 0.4)",
    headline: "Serious scam warning signs. Stop now.",
    plain: "This matches several serious scam tricks at once. Stop all contact.",
  },
};

const SEVERITY_LABEL: Record<Signal["severity"], { text: string; cls: string }> = {
  high: { text: "Serious", cls: "border-red-400/70 bg-red-950 text-red-200" },
  medium: { text: "Warning", cls: "border-amber-brand/70 bg-amber-950 text-amber-soft" },
  low: { text: "Minor", cls: "border-ink-600 bg-ink-800 text-ink-200" },
};

type Props = { result: AnalysisResult; onReset: () => void };

/** Counts up to the score once. Instant when the visitor prefers reduced motion. */
function useCountUp(target: number, reduce: boolean | null) {
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setValue(target);
      return;
    }
    const controls = animate(0, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [target, reduce]);
  return value;
}

/** The heading receives focus when results appear, so keyboard and screen-reader users land on the verdict. */
export const ResultView = forwardRef<HTMLHeadingElement, Props>(function ResultView({ result, onReset }, headingRef) {
  const reduce = useReducedMotion();
  const style = LEVEL_STYLE[result.riskLevel];
  const serious = result.riskLevel === "High" || result.riskLevel === "Critical";
  const shown = useCountUp(result.riskScore, reduce);
  const pct = Math.max(result.riskScore, 3);

  // Sections after the verdict fade in with a small stagger; total delay stays well under half a second.
  const reveal = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: 0.08 + i * 0.06 },
        };

  return (
    <div className="space-y-8">
      {/* 1. Verdict: rendered immediately, never delayed */}
      <section
        aria-labelledby="verdict-heading"
        className={`panel relative overflow-hidden rounded-2xl border-2 ${style.border} p-5 sm:p-7`}
        style={{ boxShadow: `0 0 0 1px ${style.glow}, 0 24px 60px -28px ${style.glow}` }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl"
          style={{ background: style.glow }}
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
          {/* Score gauge (decorative; the meter below carries the accessible value) */}
          <div aria-hidden className="relative mx-auto h-36 w-36 shrink-0 sm:mx-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1c2c50" strokeWidth="10" />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={style.stroke}
                strokeWidth="10"
                strokeLinecap="round"
                initial={{ pathLength: reduce ? pct / 100 : 0 }}
                animate={{ pathLength: pct / 100 }}
                transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
                style={{ filter: `drop-shadow(0 0 6px ${style.glow})` }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <span className="block font-display text-5xl font-bold leading-none tabular-nums text-ink-100">{shown}</span>
                <span className="tech-label mt-1 block text-[0.7rem] text-ink-400">of 100</span>
              </div>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="tech-label flex items-center gap-2 text-ink-300">
              {serious ? <ShieldAlert className="h-4 w-4" aria-hidden /> : <ShieldCheck className="h-4 w-4" aria-hidden />}
              Result
            </p>
            <h3
              id="verdict-heading"
              ref={headingRef}
              tabIndex={-1}
              className={`mt-1 text-3xl font-bold leading-tight sm:text-4xl ${style.text} focus:outline-none`}
            >
              {result.riskLevel} risk: {style.headline}
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-ink-100">{style.plain}</p>
          </div>
        </div>

        {/* Score meter with labelled bands so the number has meaning */}
        <div className="relative mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-base font-semibold text-ink-200">Warning score</span>
            <span className="text-2xl font-bold tabular-nums text-ink-100">
              {result.riskScore}
              <span className="text-base font-semibold text-ink-300"> out of 100</span>
            </span>
          </div>
          <div
            className="mt-2 h-4 w-full overflow-hidden rounded-full bg-ink-700"
            role="meter"
            aria-label="Warning score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={result.riskScore}
            aria-valuetext={`${result.riskScore} out of 100, ${result.riskLevel} risk`}
          >
            <motion.div
              className={`h-full rounded-full ${style.bar}`}
              initial={{ width: reduce ? `${pct}%` : "0%" }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              style={{ boxShadow: `0 0 16px ${style.glow}` }}
            />
          </div>
          <ol className="mt-2 grid grid-cols-4 text-sm font-semibold" aria-label="Risk levels">
            {RISK_LEVELS.map((l) => (
              <li
                key={l}
                className={`text-center ${l === result.riskLevel ? style.text + " underline underline-offset-4" : "text-ink-400"}`}
                aria-current={l === result.riskLevel ? "true" : undefined}
              >
                {l}
              </li>
            ))}
          </ol>
        </div>

        <p className="relative mt-6 text-lg leading-relaxed text-ink-100">{result.summary}</p>

        <p className="relative mt-4 flex gap-2 text-base leading-relaxed text-ink-300">
          <Info className="mt-1 h-5 w-5 shrink-0" aria-hidden />
          <span>
            The score is an <strong className="text-ink-100">indicative assessment</strong> of how closely the text
            matches known scam tricks. It is <strong className="text-ink-100">not</strong> the chance that this is fraud.
          </span>
        </p>

        {serious && (
          <div className="relative mt-6 rounded-xl border-2 border-red-400 bg-red-950 p-4 sm:p-5">
            <p className="flex items-start gap-2 text-xl font-bold text-red-100">
              <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
              Stop. Do not pay, share an OTP or install anything.
            </p>
            <p className="mt-2 text-lg text-red-100">
              End the call or chat. Contact the organisation yourself using its official number.
            </p>
          </div>
        )}
      </section>

      {/* How the result was made: always transparent */}
      <motion.div className="space-y-3" {...reveal(0)}>
        <p className="flex flex-wrap items-center gap-2 text-base">
          {result.mode === "ai" ? (
            <span className="tech-label inline-flex items-center gap-2 rounded-full border border-signal/60 bg-signal/10 px-3 py-1.5 text-signal-soft">
              <Bot className="h-4 w-4" aria-hidden /> LIVE AI analysis
            </span>
          ) : (
            <span className="tech-label inline-flex items-center gap-2 rounded-full border border-amber-brand/70 bg-amber-950/70 px-3 py-1.5 text-amber-soft">
              <Cpu className="h-4 w-4" aria-hidden />
              {result.aiFallback ? "DEMO MODE: live AI failed, keyword check used" : "DEMO MODE: keyword check, not AI"}
            </span>
          )}
          <span className="font-mono text-[0.95rem] text-ink-300">{result.engine}</span>
        </p>
        {typeof result.analyzedChars === "number" && (
          <p className="text-base text-ink-300">
            This report was made from the {result.analyzedChars.toLocaleString("en-IN")} characters you submitted. Every
            check is done fresh on your own text.
          </p>
        )}
        {result.notices.length > 0 && (
          <ul className="space-y-2">
            {result.notices.map((n) => (
              <li
                key={n}
                className="flex gap-3 rounded-xl border border-ink-600 bg-ink-850 p-4 text-base leading-relaxed text-ink-200"
              >
                <Info className="mt-1 h-5 w-5 shrink-0 text-amber-brand" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      {/* 2. What to do (action first) */}
      <motion.div className="grid gap-5 md:grid-cols-2" {...reveal(1)}>
        <section
          aria-labelledby="do-heading"
          className="panel card-interactive rounded-2xl border-2 border-emerald-400/60 p-5 sm:p-6"
        >
          <h3 id="do-heading" className="flex items-center gap-2 text-2xl font-bold text-emerald-200">
            <CheckCircle2 className="h-7 w-7" aria-hidden /> Do this now
          </h3>
          <ul className="mt-4 space-y-4">
            {result.recommendedActions.map((a) => (
              <li key={a} className="flex gap-3 text-lg leading-relaxed text-ink-100">
                <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-400" aria-hidden />
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="dont-heading"
          className="panel card-interactive rounded-2xl border-2 border-red-400/60 p-5 sm:p-6"
        >
          <h3 id="dont-heading" className="flex items-center gap-2 text-2xl font-bold text-red-200">
            <XCircle className="h-7 w-7" aria-hidden /> Do NOT
          </h3>
          <ul className="mt-4 space-y-4">
            {result.doNot.map((a) => (
              <li key={a} className="flex gap-3 text-lg leading-relaxed text-ink-100">
                <XCircle className="mt-1 h-6 w-6 shrink-0 text-red-400" aria-hidden />
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </section>
      </motion.div>

      {/* 3. Why: the evidence */}
      <section aria-labelledby="signals-heading">
        <h3 id="signals-heading" className="text-2xl font-bold text-ink-100">
          Why we think this{" "}
          <span className="text-lg font-semibold text-ink-300">
            ({result.signals.length} warning sign{result.signals.length === 1 ? "" : "s"})
          </span>
        </h3>
        {result.signals.length === 0 ? (
          <div className="panel mt-4 rounded-2xl border-2 border-emerald-400/60 p-5">
            <p className="text-lg font-bold text-emerald-200">No common warning signs were found.</p>
            <p className="mt-2 text-lg leading-relaxed text-ink-200">
              This does <strong>not</strong> prove the conversation is safe. Scammers change their words. If anyone asks
              for money, an OTP or personal details, check with the organisation first.
            </p>
          </div>
        ) : (
          <ol className="mt-4 space-y-5">
            {result.signals.map((s, i) => {
              const sev = SEVERITY_LABEL[s.severity];
              return (
                <motion.li
                  key={s.category}
                  {...(reduce
                    ? {}
                    : {
                        initial: { opacity: 0, y: 18 },
                        animate: { opacity: 1, y: 0 },
                        transition: { duration: 0.4, delay: 0.2 + Math.min(i, 6) * 0.07 },
                      })}
                  className="panel card-interactive relative overflow-hidden rounded-2xl p-5 sm:p-6"
                >
                  <div
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-1 ${s.severity === "high" ? "bg-red-400" : s.severity === "medium" ? "bg-amber-brand" : "bg-ink-600"}`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="flex items-center gap-3 text-xl font-bold text-ink-100">
                      <span
                        aria-hidden
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-amber-brand/60 bg-amber-950 font-mono text-base font-semibold text-amber-soft"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {s.title}
                    </h4>
                    <span className={`tech-label rounded-full border px-3 py-1 ${sev.cls}`}>{sev.text}</span>
                  </div>

                  <p className="mt-4 text-base font-semibold text-ink-300">What they said:</p>
                  <ul className="mt-2 space-y-2">
                    {s.evidence.map((e) => (
                      <li
                        key={e}
                        className="flex gap-3 rounded-lg border-l-4 border-amber-brand bg-amber-brand/[0.07] px-4 py-3 text-lg leading-relaxed text-ink-100"
                      >
                        <Quote className="mt-1 h-5 w-5 shrink-0 text-amber-brand" aria-hidden />
                        <span>
                          <span className="sr-only">&ldquo;</span>
                          {e}
                          <span className="sr-only">&rdquo;</span>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-4 text-base font-semibold text-ink-300">Why this matters:</p>
                  <p className="mt-1 text-lg leading-relaxed text-ink-100">{s.explanation}</p>
                </motion.li>
              );
            })}
          </ol>
        )}
      </section>

      {/* 4. Checklist */}
      <Checklist items={result.checklist} />

      {/* 5. Already lost money */}
      <section aria-labelledby="lost-heading" className="rounded-2xl border-2 border-red-400 bg-red-950 p-5 sm:p-6">
        <h3 id="lost-heading" className="text-2xl font-bold text-red-50">
          Already sent money or shared details?
        </h3>
        <p className="mt-2 text-lg leading-relaxed text-red-100">
          Call your bank now to block your cards and accounts. Then report it. The first hours matter most.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a
            href="tel:1930"
            className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-6 text-xl font-bold text-white transition-colors hover:bg-red-500"
          >
            <Phone className="h-6 w-6" aria-hidden /> Call 1930 helpline
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-red-200 px-6 text-lg font-bold text-red-50 transition-colors hover:bg-red-900"
          >
            Report at cybercrime.gov.in
            <ExternalLink className="h-5 w-5" aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </section>

      <div className="no-print flex flex-col gap-3 sm:flex-row">
        <motion.button
          type="button"
          onClick={onReset}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-signal px-7 text-lg font-bold text-ink-950 shadow-[0_12px_36px_-14px_rgb(43_217_245/0.8)] transition-colors hover:bg-signal-soft"
        >
          <RotateCcw className="h-5 w-5" aria-hidden /> Check another conversation
        </motion.button>
        <motion.button
          type="button"
          onClick={() => window.print()}
          whileTap={{ scale: 0.98 }}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-ink-400/70 px-7 text-lg font-bold text-ink-100 transition-colors hover:border-ink-300 hover:bg-ink-800"
        >
          <Printer className="h-5 w-5" aria-hidden /> Print this advice
        </motion.button>
      </div>
    </div>
  );
});

function Checklist({ items }: { items: string[] }) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const done = items.filter((_, i) => checked[i]).length;
  const pct = items.length ? (done / items.length) * 100 : 0;
  return (
    <section aria-labelledby="checklist-heading" className="panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="checklist-heading" className="flex items-center gap-2 text-2xl font-bold text-ink-100">
          <ListChecks className="h-7 w-7 text-signal-soft" aria-hidden /> Your safety checklist
        </h3>
        <span className="font-mono text-base font-medium text-ink-300" aria-live="polite">
          {done} of {items.length} done
        </span>
      </div>
      <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700">
        <motion.div className="h-full rounded-full bg-signal" animate={{ width: `${pct}%` }} transition={{ duration: 0.35 }} />
      </div>
      <p className="mt-3 text-base text-ink-300">Tick each one when it is true for you.</p>
      <ul className="mt-3 divide-y divide-ink-700">
        {items.map((item, i) => {
          const id = `check-${i}`;
          return (
            <li key={item}>
              <label htmlFor={id} className="flex min-h-14 cursor-pointer items-center gap-4 py-3 text-lg text-ink-100">
                <input
                  id={id}
                  type="checkbox"
                  checked={Boolean(checked[i])}
                  onChange={(e) => setChecked((c) => ({ ...c, [i]: e.target.checked }))}
                  className="h-7 w-7 shrink-0 cursor-pointer accent-signal"
                />
                <span className={checked[i] ? "text-ink-300 line-through" : ""}>{item}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
