"use client";

import { motion } from "motion/react";
import { ArrowRight, Phone, ShieldCheck } from "lucide-react";
import { ShieldVisual } from "./ShieldVisual";

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

/** Hero copy and actions. Entrance is short (< 0.6 s total) so the main action is never held back. */
export function Hero() {
  return (
    <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <motion.div initial="hidden" animate="show" transition={{ staggerChildren: 0.08 }}>
        <motion.p
          variants={rise}
          className="tech-label inline-flex items-center gap-2 rounded-full border border-signal/40 bg-signal/10 px-4 py-1.5 text-signal-soft"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden /> Pause · Verify · Protect
        </motion.p>
        <motion.h1
          variants={rise}
          className="mt-6 max-w-3xl text-[2.3rem] font-bold leading-[1.1] tracking-tight sm:text-6xl"
        >
          Got a call or message that feels{" "}
          <span className="bg-gradient-to-r from-signal-soft to-signal bg-clip-text text-transparent">wrong</span>? Check
          it before you act.
        </motion.h1>
        <motion.p variants={rise} className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-200">
          Paste the message. ScamPause shows the scam warning signs in plain English, and tells you exactly what to do
          next.
        </motion.p>
        <motion.div variants={rise} className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          <motion.a
            href="#analyze"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="group inline-flex min-h-16 items-center sm:whitespace-nowrap justify-center gap-3 rounded-xl bg-signal px-8 text-xl font-bold text-ink-950 shadow-[0_10px_40px_-10px_rgb(43_217_245/0.7)] transition-colors hover:bg-signal-soft"
          >
            Analyse suspicious conversation
            <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-1" aria-hidden />
          </motion.a>
          <motion.a
            href="tel:1930"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex min-h-16 items-center justify-center gap-3 rounded-xl border-2 border-red-400/80 sm:whitespace-nowrap bg-red-950/40 px-8 text-xl font-bold text-red-100 transition-colors hover:bg-red-950"
          >
            <Phone className="h-6 w-6" aria-hidden /> Lost money? Call 1930
          </motion.a>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.15 }}
        className="mx-auto hidden w-full max-w-[26rem] md:block"
      >
        <ShieldVisual />
      </motion.div>
    </div>
  );
}
