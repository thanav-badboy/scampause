import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { IntroEmergencyBar } from "@/components/IntroEmergencyBar";
import { IntroSequence } from "@/components/IntroSequence";
import { MotionProvider } from "@/components/MotionProvider";
import { INTRO_BOOT_SCRIPT } from "@/lib/intro";
import "./globals.css";

// Headings: Space Grotesk. Body: IBM Plex Sans (very legible at large sizes). Technical labels: IBM Plex Mono.
const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-space", display: "swap" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: "ScamPause: Pause. Verify. Protect.",
  description:
    "Paste a suspicious call, SMS or WhatsApp message. ScamPause points out scam warning signs like threats, urgency, secrecy and OTP requests, and tells you what to do next.",
};

export const viewport: Viewport = {
  themeColor: "#050a17",
  width: "device-width",
  initialScale: 1,
  // Never block pinch-zoom: many users need to enlarge text.
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the intro boot script sets data-intro on <html> before React hydrates.
    <html lang="en-IN" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Decides before first paint whether the opening intro plays (once per session, never with reduced motion). */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <div className="intro-cover" aria-hidden />
        <IntroEmergencyBar />
        <MotionProvider>
          <IntroSequence />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
