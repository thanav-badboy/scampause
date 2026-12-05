"use client";

import { Component, memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  BellRing,
  Gift,
  Link2,
  MessageSquareWarning,
  PhoneIncoming,
  type LucideIcon,
} from "lucide-react";
import { INTRO_DURATION_MS } from "@/lib/intro";
import { Netto, Shieldy, Zap } from "./IntroCharacters";
import { ShieldVisual } from "./ShieldVisual";

/*
 * Timeline (ms)
 *   0     Scene 1: scam invasion (messages, links, notifications fly in)
 *   2200  Scene 2: the defenders arrive and neutralise each scam
 *   4600  the defenders gather
 *   5100  Scene 3: dark cinematic brand reveal (existing shield emblem + wordmark + tagline)
 *   7000  fade out to the existing homepage
 *   7600  done
 */
const T = { defend: 2200, gather: 4600, reveal: 5100, exit: 7000, done: INTRO_DURATION_MS };

type Catcher = 0 | 1 | 2; // 0 Shieldy (shield bounce), 1 Zap (beam), 2 Netto (net)
type Scam = {
  id: string;
  icon: LucideIcon;
  title: string;
  sub?: string;
  x: number; // centre, % of width
  y: number; // centre, % of height
  from: [string, string]; // entry offset
  tilt: number;
  catcher: Catcher;
  catchAt: number;
  wideOnly?: boolean;
  tone: "red" | "amber";
};

// All fictional.
const SCAMS: Scam[] = [
  { id: "kyc", icon: MessageSquareWarning, title: "URGENT: KYC expired", sub: "Update now or account closes", x: 27, y: 18, from: ["-60vw", "-10vh"], tilt: -4, catcher: 0, catchAt: 2900, tone: "red" },
  { id: "warn", icon: AlertTriangle, title: "", x: 52, y: 10, from: ["0vw", "-40vh"], tilt: 6, catcher: 2, catchAt: 4050, tone: "amber" },
  { id: "link", icon: Link2, title: "free-gift-r3ward.xyz", x: 74, y: 17, from: ["60vw", "-20vh"], tilt: 5, catcher: 1, catchAt: 3100, tone: "amber" },
  { id: "otp", icon: BellRing, title: "Account BLOCKED", sub: "Share OTP to unlock", x: 50, y: 33, from: ["0vw", "-70vh"], tilt: 2, catcher: 1, catchAt: 3800, tone: "red" },
  { id: "prize", icon: Gift, title: "You won ₹50,00,000!", sub: "Pay ₹999 fee to claim", x: 75, y: 42, from: ["70vw", "10vh"], tilt: -5, catcher: 2, catchAt: 3300, tone: "amber" },
  { id: "police", icon: PhoneIncoming, title: "“Police” calling…", sub: "You are under digital arrest", x: 26, y: 44, from: ["-70vw", "20vh"], tilt: 4, catcher: 0, catchAt: 3550, tone: "red", wideOnly: true },
  { id: "pay", icon: Link2, title: "bit.ly/pay-f1ne-now", x: 60, y: 56, from: ["40vw", "60vh"], tilt: -3, catcher: 1, catchAt: 4250, tone: "amber", wideOnly: true },
];

// Where each defender stands (centre x %, top of capture zone y %).
const HEROES = [
  { name: "Shieldy", Art: Shieldy, x: 20, gatherX: 29 },
  { name: "Zap", Art: Zap, x: 50, gatherX: 50 },
  { name: "Netto", Art: Netto, x: 80, gatherX: 71 },
] as const;
const HERO_Y = 74; // where beams/nets reach (%)
const HOP = [0, -26, 0]; // the defenders' celebratory hop (stable reference)

/** Deterministic pseudo-random for the particle field (same on every render). */
const rand = (i: number) => {
  const s = Math.sin(i * 9301 + 49297) * 233280;
  return s - Math.floor(s);
};
const PARTICLES = Array.from({ length: 26 }, (_, i) => ({
  left: rand(i) * 100,
  top: 30 + rand(i + 50) * 70,
  size: 1.5 + rand(i + 100) * 2.5,
  delay: rand(i + 150) * 1.6,
  dur: 2.6 + rand(i + 200) * 2,
}));

export function IntroSequence() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (document.documentElement.getAttribute("data-intro") === "play") setActive(true);
  }, []);

  const finish = useCallback(() => {
    document.documentElement.setAttribute("data-intro", "done");
    setActive(false);
  }, []);

  if (!active) return null;
  return (
    <IntroBoundary onError={finish}>
      <IntroStage onDone={finish} />
    </IntroBoundary>
  );
}

/** If anything in the intro throws, end it instead of taking the homepage down with it. */
class IntroBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function IntroStage({ onDone }: { onDone: () => void }) {
  const [t, setT] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(false);

  const end = useCallback(
    (fast: boolean) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setLeaving(true);
      window.setTimeout(onDone, fast ? 280 : 600);
    },
    [onDone],
  );

  useEffect(() => {
    const start = performance.now();
    const tick = window.setInterval(() => {
      const elapsed = performance.now() - start;
      setT(elapsed);
      if (elapsed >= T.exit) end(false);
    }, 60);
    // Hard stop even if timers are throttled (background tab etc.)
    const hardStop = window.setTimeout(() => end(true), T.done + 1500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") end(true);
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    skipRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(hardStop);
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
    };
  }, [end]);

  const defending = t >= T.defend;
  const gathering = t >= T.gather;
  const revealing = t >= T.reveal;

  return (
    <motion.div
      className="intro-stage fixed inset-x-0 bottom-0 top-[var(--intro-bar-h)] z-[100] overflow-hidden bg-ink-950 text-ink-100"
      initial={{ opacity: 1 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: leaving ? 0.55 : 0 }}
    >
      {/* Skip: always visible, focus lands here first */}
      <button
        ref={skipRef}
        type="button"
        onClick={() => end(true)}
        className="absolute right-4 top-4 z-30 inline-flex min-h-12 items-center rounded-full border border-ink-400/60 bg-ink-950/70 px-5 text-base font-semibold text-ink-100 backdrop-blur transition-colors hover:border-signal hover:text-signal-soft sm:right-6 sm:top-6"
      >
        Skip intro
      </button>
      <p className="sr-only" role="status">
        ScamPause intro playing. Emergency help, Call 1930, is available at the top of the screen. Press Skip intro or Escape to go straight to the website.
      </p>

      <div aria-hidden className="absolute inset-0">
        {/* Scene 1/2 environment */}
        <div className="cyber-glow absolute inset-0" />
        <div className="cyber-grid absolute inset-0 opacity-80" />

        {/* Scam invasion */}
        {SCAMS.map((s, i) => (
          <ScamItem key={s.id} scam={s} index={i} caught={t >= s.catchAt} />
        ))}

        {/* Energy beams (Zap) */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {SCAMS.filter((s) => s.catcher === 1 && t > s.catchAt - 320 && t < s.catchAt + 160).map((s) => (
            <g key={s.id} style={{ filter: "drop-shadow(0 0 6px #2bd9f5)" }}>
              <line x1={HEROES[1].x} y1={HERO_Y} x2={s.x} y2={s.y} stroke="#8cefff" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinecap="round" opacity="0.9" />
              <line x1={HEROES[1].x} y1={HERO_Y} x2={s.x} y2={s.y} stroke="#ffffff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </g>
          ))}
        </svg>

        {/* Sparkle bursts where scams were neutralised */}
        {SCAMS.filter((s) => t >= s.catchAt && t < s.catchAt + 700).map((s) => (
          <Burst key={s.id} x={s.catcher === 2 ? HEROES[2].x + 6 : s.x} y={s.catcher === 2 ? HERO_Y - 10 : s.y} />
        ))}

        {/* Scene 3 darkness + particles */}
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: revealing ? 1 : 0 }}
          transition={{ duration: 0.7 }}
          style={{
            background:
              "radial-gradient(ellipse 60% 45% at 50% 42%, rgb(43 217 245 / 0.14), transparent 70%), linear-gradient(#02050c, #050a17)",
          }}
        />
        {revealing &&
          PARTICLES.map((p, i) => (
            <span
              key={i}
              className="intro-particle absolute rounded-full bg-signal-soft"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.dur}s`,
              }}
            />
          ))}

        {/* Brand reveal: the existing ScamPause shield emblem, wordmark and tagline */}
        <AnimatePresence>
          {revealing && (
            <motion.div
              key="brand"
              className="absolute inset-x-0 top-[9%] flex flex-col items-center px-4 text-center sm:top-[8%]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <motion.div
                initial={{ scale: 0.55, opacity: 0, filter: "blur(10px)" }}
                animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="w-[clamp(150px,30vw,250px)]"
              >
                <ShieldVisual idPrefix="intro-sp" />
              </motion.div>
              <Wordmark />
              <motion.div
                className="mt-4 h-px bg-gradient-to-r from-transparent via-signal to-transparent"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "min(60vw, 420px)", opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.7 }}
              />
              <motion.p
                className="tech-label mt-4 text-[clamp(0.8rem,2.6vw,1.05rem)] tracking-[0.35em] text-signal-soft"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.15, duration: 0.6 }}
              >
                Pause. Verify. Protect.
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The defenders */}
        {HEROES.map((h, i) => (
          <Hero
            key={h.name}
            index={i}
            name={h.name}
            Art={h.Art}
            x={gathering ? h.gatherX : h.x}
            show={defending}
            gathered={gathering}
            revealing={revealing}
            acting={SCAMS.some((s) => s.catcher === i && t > s.catchAt - 350 && t < s.catchAt + 250)}
          />
        ))}
      </div>
    </motion.div>
  );
}

// memo: the stage re-renders every 60 ms; re-rendering these would restart their delayed animations.
const ScamItem = memo(function ScamItem({ scam, index, caught }: { scam: Scam; index: number; caught: boolean }) {
  const Icon = scam.icon;
  const red = scam.tone === "red";
  const heroX = HEROES[2].x + 6;
  // How each defender neutralises a scam
  const gone =
    scam.catcher === 0
      ? { x: scam.x < 50 ? "-18vw" : "18vw", y: "-45vh", rotate: scam.tilt * 10, scale: 0.4, opacity: 0 } // bounced off the shield
      : scam.catcher === 1
        ? { scale: 0, opacity: 0, rotate: 0 } // zapped into sparkles
        : { x: `${heroX - scam.x}vw`, y: `${HERO_Y - 10 - scam.y}vh`, scale: 0.12, opacity: 0, rotate: 30 }; // scooped into the net

  return (
    <div
      className={`absolute -translate-x-1/2 -translate-y-1/2 ${scam.wideOnly ? "hidden sm:block" : ""}`}
      style={{ left: `${scam.x}%`, top: `${scam.y}%` }}
    >
      <motion.div
        initial={{ x: scam.from[0], y: scam.from[1], opacity: 0, scale: 0.7, rotate: scam.tilt * 3 }}
        animate={
          caught
            ? gone
            : { x: 0, y: [0, -6, 0], opacity: 1, scale: 1, rotate: scam.tilt }
        }
        transition={
          caught
            ? { duration: scam.catcher === 1 ? 0.3 : 0.55, ease: [0.4, 0, 0.2, 1] }
            : {
                x: { type: "spring", stiffness: 70, damping: 14, delay: index * 0.17 },
                opacity: { duration: 0.3, delay: index * 0.17 },
                scale: { type: "spring", stiffness: 90, damping: 12, delay: index * 0.17 },
                rotate: { duration: 0.8, delay: index * 0.17 },
                y: { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: index * 0.17 },
              }
        }
      >
        {scam.title ? (
          <div
            className={`flex max-w-[44vw] items-center gap-2.5 rounded-2xl border px-3 py-2 shadow-[0_14px_40px_-14px_rgb(0_0_0/0.9)] backdrop-blur sm:max-w-none sm:px-4 sm:py-3 ${
              red ? "border-red-400/70 bg-red-950/85" : "border-amber-brand/70 bg-amber-950/85"
            }`}
          >
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${
                red ? "bg-red-500/25 text-red-200" : "bg-amber-brand/25 text-amber-soft"
              }`}
            >
              <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block truncate text-[clamp(0.7rem,2.6vw,1rem)] font-bold leading-tight text-ink-100">
                {scam.title}
              </span>
              {scam.sub && (
                <span className="block truncate text-[clamp(0.62rem,2.2vw,0.85rem)] leading-tight text-ink-300">
                  {scam.sub}
                </span>
              )}
            </span>
          </div>
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-2xl border border-amber-brand/70 bg-amber-950/85 text-amber-soft shadow-[0_0_30px_-6px_rgb(245_179_1/0.6)] sm:h-16 sm:w-16">
            <Icon className="h-8 w-8 sm:h-9 sm:w-9" />
          </span>
        )}
      </motion.div>
    </div>
  );
});

function Burst({ x, y }: { x: number; y: number }) {
  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
      <motion.span
        className="absolute left-1/2 top-1/2 block h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-signal-soft"
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 1.6, opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
      {[0, 72, 144, 216, 288].map((deg) => (
        <motion.span
          key={deg}
          className="absolute left-1/2 top-1/2 block h-2 w-2 rounded-full bg-signal-soft shadow-[0_0_8px_#8cefff]"
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{
            x: Math.cos((deg * Math.PI) / 180) * 42,
            y: Math.sin((deg * Math.PI) / 180) * 42,
            opacity: 0,
          }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      ))}
      <motion.span
        className="tech-label absolute left-1/2 top-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-emerald-400/70 bg-emerald-950/90 px-2 py-0.5 text-[0.65rem] text-emerald-200"
        initial={{ opacity: 0, y: 0 }}
        animate={{ opacity: [0, 1, 1, 0], y: -26 }}
        transition={{ duration: 0.7 }}
      >
        Blocked
      </motion.span>
    </div>
  );
}

const Hero = memo(function Hero({
  index,
  name,
  Art,
  x,
  show,
  gathered,
  revealing,
  acting,
}: {
  index: number;
  name: string;
  Art: (p: { className?: string }) => ReactNode;
  x: number;
  show: boolean;
  gathered: boolean;
  revealing: boolean;
  acting: boolean;
}) {
  return (
    <motion.div
      className="absolute bottom-[6%] w-[clamp(84px,14vw,150px)] -translate-x-1/2"
      initial={{ left: `${x}%`, y: "60vh", opacity: 0 }}
      animate={{
        left: `${x}%`,
        y: show ? (revealing ? 0 : gathered ? HOP : 0) : "60vh",
        opacity: show ? 1 : 0,
        scale: revealing ? 0.78 : 1,
      }}
      transition={{
        left: { type: "spring", stiffness: 80, damping: 15 },
        y: gathered && !revealing ? { duration: 0.5, delay: index * 0.08 } : { type: "spring", stiffness: 120, damping: 13, delay: index * 0.12 },
        opacity: { duration: 0.3, delay: index * 0.12 },
        scale: { duration: 0.5 },
      }}
    >
      {/* Shieldy's protective bubble */}
      {index === 0 && show && !gathered && (
        <motion.span
          className="absolute left-1/2 top-1/2 block aspect-square w-[190%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-signal/70 bg-signal/10 shadow-[0_0_40px_-4px_rgb(43_217_245/0.6)]"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: acting ? 1.12 : 1, opacity: acting ? 1 : 0.6 }}
          transition={{ duration: 0.35 }}
        />
      )}
      <motion.div
        animate={{
          y: [0, -5, 0],
          rotate: acting ? (index === 2 ? [0, -14, 10, 0] : [0, -4, 4, 0]) : 0,
          scale: acting ? 1.08 : 1,
        }}
        transition={{
          y: { duration: 1.6 + index * 0.2, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 0.45 },
          scale: { duration: 0.2 },
        }}
        className="relative"
      >
        <Art className="h-auto w-full drop-shadow-[0_10px_24px_rgb(43_217_245/0.35)]" />
      </motion.div>
      <p className="tech-label mt-1 text-center text-[clamp(0.6rem,1.8vw,0.8rem)] text-signal-soft">{name}</p>
    </motion.div>
  );
});

function Wordmark() {
  const letters = "SCAMPAUSE".split("");
  return (
    <h2 className="relative mt-5 overflow-hidden font-display text-[clamp(2.3rem,9vw,5.2rem)] font-bold leading-none tracking-[0.08em]">
      {letters.map((ch, i) => (
        <motion.span
          key={i}
          className={`inline-block ${i >= 4 ? "text-signal drop-shadow-[0_0_18px_rgb(43_217_245/0.6)]" : "text-ink-100"}`}
          initial={{ opacity: 0, y: "0.4em", filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 0.35 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {ch}
        </motion.span>
      ))}
      {/* light sweep across the wordmark */}
      <motion.span
        className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent mix-blend-overlay"
        initial={{ left: "-40%" }}
        animate={{ left: "120%" }}
        transition={{ delay: 1, duration: 0.9, ease: "easeInOut" }}
      />
    </h2>
  );
}
