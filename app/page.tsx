import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  EyeOff,
  Gauge,
  Globe,
  KeyRound,
  Lock,
  Phone,
  ScanSearch,
  ShieldCheck,
  Siren,
  Timer,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Analyzer } from "@/components/Analyzer";
import { CyberBackground } from "@/components/CyberBackground";
import { Hero } from "@/components/Hero";

const GOLDEN_RULES: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "Never share your OTP, PIN or password",
    body: "No bank, police officer or government office will ever ask for them.",
    icon: KeyRound,
  },
  {
    title: "Never pay because someone is rushing or scaring you",
    body: "Threats and deadlines are a sign to stop, not to hurry.",
    icon: Timer,
  },
  {
    title: "Check for yourself",
    body: "Call the organisation on its official number. Never use a number from the message.",
    icon: Phone,
  },
];

const STEPS: { n: string; title: string; body: string; icon: LucideIcon }[] = [
  { n: "1", title: "Paste", body: "Copy the SMS or WhatsApp chat, or type what the caller said.", icon: ClipboardPaste },
  {
    n: "2",
    title: "Check",
    body: "ScamPause looks for 8 common scam tricks, such as fake police, threats, rushing you, secrecy, and requests for OTPs, money or apps.",
    icon: ScanSearch,
  },
  { n: "3", title: "Understand", body: "You see the exact words that are warning signs, and why each one matters.", icon: Gauge },
  {
    n: "4",
    title: "Stay safe",
    body: "You get clear steps: what to do now, what NOT to do, and who to call if money is gone.",
    icon: ShieldCheck,
  },
];

const LIMITS: [string, string][] = [
  ["It is a second opinion, not a final answer.", "AI can be wrong. It can miss new scam tricks and can flag real messages."],
  ["The score is only a guide.", "It shows how closely the text matches known scam tricks. It is not the chance that this is fraud."],
  ["“No warning signs” does not mean safe.", "Always check requests for money or details through an official channel."],
  ["It reads text only.", "It does not check audio or video, and it cannot detect fake (deepfake) voices or faces."],
  ["Demo mode is always labelled.", "Without an AI key, a simple keyword check is used, and every result says so."],
  [
    "Your privacy.",
    "Your text is sent only to be checked and is not saved by ScamPause. In AI mode, the AI provider processes it. Remove real account numbers before pasting.",
  ],
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="tech-label mb-3 text-signal-soft">{children}</p>;
}

export default function Home() {
  return (
    <>
      <a
        href="#analyze"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-signal focus:px-5 focus:py-3 focus:text-lg focus:font-bold focus:text-ink-950"
      >
        Skip to the message checker
      </a>

      {/* Emergency bar: always the first thing on screen, never animated */}
      <div className="no-print bg-red-700 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-0 px-4 py-1 text-center text-base font-semibold">
          <span className="inline-flex items-center gap-2">
            <Siren className="h-5 w-5" aria-hidden /> Lost money to a scam?
          </span>
          <a href="tel:1930" className="text-link inline-flex min-h-11 items-center px-1 font-extrabold">
            Call 1930
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link inline-flex min-h-11 items-center px-1 font-extrabold"
          >
            cybercrime.gov.in<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>

      <header className="no-print sticky top-0 z-40 border-b border-ink-700/70 bg-ink-950/80 backdrop-blur-md">
        <nav className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4" aria-label="Main">
          <a href="#top" className="flex min-h-11 items-center gap-3" aria-label="ScamPause, go to top">
            <span className="relative grid h-10 w-10 place-items-center rounded-lg border border-signal/50 bg-ink-850 shadow-[0_0_20px_-6px_rgb(43_217_245/0.8)]">
              <span className="flex gap-1" aria-hidden>
                <span className="h-4.5 w-1.5 rounded-sm bg-ink-100" />
                <span className="h-4.5 w-1.5 rounded-sm bg-ink-100" />
              </span>
            </span>
            <span className="font-display text-xl font-bold tracking-tight">
              Scam<span className="text-signal">Pause</span>
            </span>
          </a>
          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href="#how"
              className="hidden min-h-11 items-center rounded-lg px-3 text-base font-semibold text-ink-200 transition-colors hover:bg-ink-800 hover:text-ink-100 md:inline-flex"
            >
              How it works
            </a>
            <a
              href="#limits"
              className="hidden min-h-11 items-center rounded-lg px-3 text-base font-semibold text-ink-200 transition-colors hover:bg-ink-800 hover:text-ink-100 md:inline-flex"
            >
              Limitations
            </a>
            <a
              href="#analyze"
              className="inline-flex min-h-12 items-center whitespace-nowrap rounded-lg bg-signal px-4 text-base font-bold text-ink-950 transition-colors hover:bg-signal-soft"
            >
              <span className="hidden min-[420px]:inline">Check a message</span>
              <span className="min-[420px]:hidden">Check now</span>
            </a>
          </div>
        </nav>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="relative isolate overflow-hidden border-b border-ink-800">
          <CyberBackground />
          <Hero />

          {/* Golden rules: static (never animated in), so safety advice is visible at once */}
          <div className="relative mx-auto max-w-6xl px-4 pb-16">
            <h2 className="text-2xl font-bold">3 rules that stop most scams</h2>
            <ol className="mt-5 grid gap-4 md:grid-cols-3">
              {GOLDEN_RULES.map((r, i) => {
                const Icon = r.icon;
                return (
                  <li key={r.title} className="panel card-interactive flex gap-4 rounded-2xl p-5 md:flex-col md:gap-3">
                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        aria-hidden
                        className="grid h-11 w-11 place-items-center rounded-xl border border-signal/40 bg-signal/10 text-signal-soft"
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      <span aria-hidden className="tech-label hidden text-ink-400 md:inline">
                        Rule {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div>
                      <p className="text-xl font-bold leading-snug text-ink-100">
                        <span className="sr-only">Rule {i + 1}: </span>
                        {r.title}
                      </p>
                      <p className="mt-2 text-lg leading-relaxed text-ink-300">{r.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Analyzer */}
        <section id="analyze" aria-labelledby="analyze-heading" className="relative scroll-mt-20">
          <div aria-hidden className="cyber-glow pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative mx-auto max-w-6xl px-4 py-16">
            <div className="mx-auto max-w-4xl">
              <SectionLabel>Scam check</SectionLabel>
              <h2 id="analyze-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
                Check a suspicious conversation
              </h2>
              <p className="mt-3 flex items-start gap-3 text-xl leading-relaxed text-ink-200">
                <Lock className="mt-1.5 h-5 w-5 shrink-0 text-signal-soft" aria-hidden />
                <span>
                  It takes a few seconds. ScamPause will <strong className="text-ink-100">never</strong> ask for your
                  OTP, password or bank details.
                </span>
              </p>
            </div>
            <div className="mt-10">
              <Analyzer />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 border-t border-ink-800">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <SectionLabel>Process</SectionLabel>
            <h2 id="how-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
              How it works
            </h2>
            <ol className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Connecting line behind the step cards on wide screens */}
              <div
                aria-hidden
                className="absolute left-8 right-8 top-[2.85rem] hidden h-px bg-gradient-to-r from-signal/0 via-signal/40 to-signal/0 lg:block"
              />
              {STEPS.map((s) => {
                const Icon = s.icon;
                return (
                  <li key={s.n} className="panel card-interactive relative rounded-2xl p-6">
                    <div className="flex items-center justify-between">
                      <span
                        aria-hidden
                        className="grid h-11 w-11 place-items-center rounded-xl border border-signal/40 bg-ink-850 text-signal-soft"
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      <span aria-hidden className="font-mono text-2xl font-semibold text-ink-600">
                        0{s.n}
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-bold text-ink-100">
                      <span className="sr-only">Step {s.n}: </span>
                      {s.title}
                    </p>
                    <p className="mt-2 text-lg leading-relaxed text-ink-300">{s.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Emergency guidance */}
        <section aria-labelledby="emergency-heading" className="border-t border-ink-800 bg-ink-900/40">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 lg:grid-cols-2">
            <div>
              <p className="tech-label mb-3 text-amber-soft">Emergency</p>
              <h2 id="emergency-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
                Emergency guidance
              </h2>
              <ul className="mt-6 space-y-5 text-lg leading-relaxed text-ink-100">
                <li className="flex gap-3">
                  <XCircle className="mt-1 h-6 w-6 shrink-0 text-red-400" aria-hidden />
                  <span>
                    <strong>Never share</strong> your OTP, PIN, password or banking details with anyone. This includes
                    people who say they are from your bank or the police.
                  </span>
                </li>
                <li className="flex gap-3">
                  <XCircle className="mt-1 h-6 w-6 shrink-0 text-red-400" aria-hidden />
                  <span>
                    <strong>Do not send money under pressure.</strong> There is no such thing as a &ldquo;digital
                    arrest&rdquo; or a &ldquo;safe account&rdquo; for checking your money.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-400" aria-hidden />
                  <span>
                    <strong>Contact the organisation yourself</strong>, using its official website, the number on your
                    card, or by visiting a branch.
                  </span>
                </li>
              </ul>
            </div>
            <div className="rounded-2xl border-2 border-red-400 bg-red-950 p-6 shadow-[0_24px_60px_-30px_rgb(248_113_113/0.5)] sm:p-8">
              <h3 className="flex items-center gap-3 text-2xl font-bold text-red-50">
                <AlertTriangle className="h-7 w-7 shrink-0" aria-hidden /> If you have already lost money
              </h3>
              <ol className="mt-5 list-decimal space-y-3 pl-6 text-lg leading-relaxed text-red-50">
                <li>Call your bank now. Ask them to block the payment, your cards and net banking.</li>
                <li>
                  Call the national cybercrime helpline <strong>1930</strong> as soon as possible.
                </li>
                <li>Report it at cybercrime.gov.in. Keep screenshots, phone numbers and transaction IDs.</li>
              </ol>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href="tel:1930"
                  className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-6 text-xl font-bold text-white transition-colors hover:bg-red-500"
                >
                  <Phone className="h-6 w-6" aria-hidden /> Call 1930
                </a>
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-red-200 px-6 text-lg font-bold text-red-50 transition-colors hover:bg-red-900"
                >
                  <Globe className="h-6 w-6" aria-hidden /> cybercrime.gov.in
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Limitations */}
        <section id="limits" aria-labelledby="limits-heading" className="scroll-mt-20 border-t border-ink-800">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <SectionLabel>Limitations</SectionLabel>
            <h2 id="limits-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
              What ScamPause can and cannot do
            </h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-2">
              {LIMITS.map(([title, body], i) => (
                <li key={title} className="panel flex gap-4 rounded-2xl p-6">
                  {i === 5 ? (
                    <EyeOff className="mt-1 h-6 w-6 shrink-0 text-signal-soft" aria-hidden />
                  ) : (
                    <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-amber-brand" aria-hidden />
                  )}
                  <div>
                    <p className="text-xl font-bold text-ink-100">{title}</p>
                    <p className="mt-2 text-lg leading-relaxed text-ink-300">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-base text-ink-300 md:flex-row md:items-center md:justify-between">
          <p>
            <span className="font-display font-bold text-ink-100">ScamPause</span> · Pause. Verify. Protect. · Built for
            PromptWars × Quad Bengaluru Fraud Shield.
          </p>
          <p>Not linked to any bank, police force or government body.</p>
        </div>
      </footer>
    </>
  );
}
