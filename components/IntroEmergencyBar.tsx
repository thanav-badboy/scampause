import { Siren } from "lucide-react";

/**
 * Emergency help while the opening intro plays. Same look and links as the homepage's red bar.
 * Server-rendered (works before hydration and without JavaScript). Shown by CSS only while
 * <html data-intro="play">, pinned above the intro layer, which starts below it (no overlap).
 */
export function IntroEmergencyBar() {
  return (
    <div className="intro-emergency items-center bg-red-700 text-white" role="region" aria-label="Emergency help">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-0 px-4 text-center text-base font-semibold">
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
  );
}
