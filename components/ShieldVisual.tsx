"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * The ScamPause emblem: a shield inside a slowly turning sensor ring, with a soft cyan halo.
 * Purely decorative. Motion is slow (≥ 30 s per turn) and stops entirely under prefers-reduced-motion.
 */
export function ShieldVisual({ className = "", idPrefix = "sp" }: { className?: string; idPrefix?: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const reduce = useReducedMotion();
  const spin = (duration: number, dir = 1) =>
    reduce ? {} : { animate: { rotate: 360 * dir }, transition: { duration, ease: "linear" as const, repeat: Infinity } };

  return (
    <div aria-hidden className={`relative aspect-square ${className}`}>
      {/* Halo */}
      <motion.div
        className="absolute inset-[14%] rounded-full bg-signal/20 blur-3xl"
        {...(reduce
          ? {}
          : { animate: { opacity: [0.55, 0.9, 0.55] }, transition: { duration: 6, repeat: Infinity, ease: "easeInOut" } })}
      />

      <svg viewBox="0 0 400 400" className="relative h-full w-full overflow-visible">
        <defs>
          <linearGradient id={id("shield")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#13203c" />
            <stop offset="100%" stopColor="#070e1f" />
          </linearGradient>
          <linearGradient id={id("edge")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8cefff" />
            <stop offset="55%" stopColor="#2bd9f5" />
            <stop offset="100%" stopColor="#3b6cff" />
          </linearGradient>
          <radialGradient id={id("core")} cx="50%" cy="42%" r="50%">
            <stop offset="0%" stopColor="#2bd9f5" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2bd9f5" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Static outer ring with tick marks */}
        <circle cx="200" cy="200" r="186" fill="none" stroke="#304470" strokeOpacity="0.55" />
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i * 6 * Math.PI) / 180;
          const long = i % 5 === 0;
          const r1 = 186;
          const r2 = long ? 172 : 179;
          return (
            <line
              key={i}
              x1={200 + r1 * Math.cos(a)}
              y1={200 + r1 * Math.sin(a)}
              x2={200 + r2 * Math.cos(a)}
              y2={200 + r2 * Math.sin(a)}
              stroke={long ? "#2bd9f5" : "#304470"}
              strokeOpacity={long ? 0.7 : 0.6}
              strokeWidth={long ? 2 : 1}
            />
          );
        })}

        {/* Turning sensor rings */}
        <motion.g style={{ originX: "200px", originY: "200px" }} {...spin(60)}>
          <circle cx="200" cy="200" r="156" fill="none" stroke={`url(#${id("edge")})`} strokeWidth="2" strokeDasharray="70 18 6 18" strokeOpacity="0.9" />
          <circle cx="200" cy="44" r="5" fill="#8cefff" />
        </motion.g>
        <motion.g style={{ originX: "200px", originY: "200px" }} {...spin(40, -1)}>
          <circle cx="200" cy="200" r="132" fill="none" stroke="#2bd9f5" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="2 10" />
        </motion.g>

        {/* Shield */}
        <circle cx="200" cy="196" r="112" fill={`url(#${id("core")})`} />
        <path
          d="M200 92 L282 122 V196 C282 250 247 289 200 308 C153 289 118 250 118 196 V122 Z"
          fill={`url(#${id("shield")})`}
          stroke={`url(#${id("edge")})`}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M200 110 L266 134 V196 C266 240 238 272 200 288 C162 272 134 240 134 196 V134 Z"
          fill="none"
          stroke="#2bd9f5"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
        {/* Pause glyph: the brand mark */}
        <rect x="176" y="160" width="16" height="66" rx="5" fill="#f4f7fc" />
        <rect x="208" y="160" width="16" height="66" rx="5" fill="#f4f7fc" />
      </svg>
    </div>
  );
}
