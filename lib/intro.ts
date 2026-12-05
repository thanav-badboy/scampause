/**
 * Opening-intro gating. Shared by the inline boot script (runs before first paint) and the client component.
 *
 * The boot script sets <html data-intro="play"> only when the intro should run:
 *  - it has not already played in this browser session (sessionStorage),
 *  - the visitor does not prefer reduced motion,
 *  - the page is not being printed.
 * Without that attribute the intro layer stays display:none, so the homepage is never blocked.
 */

export const INTRO_STORAGE_KEY = "scampause-intro-seen";

/** Total length of the animated sequence, in ms (fade-out included). */
export const INTRO_DURATION_MS = 7600;

/**
 * Inline script for <head>. Kept tiny and defensive: any error means "no intro".
 * Marks the intro as seen immediately, so a reload mid-intro does not replay it.
 */
export const INTRO_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;if(window.matchMedia&&window.matchMedia("print").matches)return;var s=window.sessionStorage;if(s.getItem("${INTRO_STORAGE_KEY}"))return;s.setItem("${INTRO_STORAGE_KEY}","1");d.setAttribute("data-intro","play");}catch(e){}})();`;
