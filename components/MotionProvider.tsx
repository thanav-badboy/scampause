"use client";

import { MotionConfig } from "motion/react";

/**
 * reducedMotion="user": when the visitor's OS asks for reduced motion, Motion skips transform and
 * layout animations (opacity fades remain, instantly short). CSS animations are handled in globals.css.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.45 }}>
      {children}
    </MotionConfig>
  );
}
