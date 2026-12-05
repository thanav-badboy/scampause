/**
 * Ambient command-centre backdrop: soft blue/cyan lighting, a technical grid and one slow scan sweep.
 * CSS only (no JS, no particles), decorative, hidden from assistive tech and from print.
 */
export function CyberBackground() {
  return (
    <div aria-hidden className="cyber-bg pointer-events-none absolute inset-0 overflow-hidden">
      <div className="cyber-glow absolute inset-0" />
      <div className="cyber-grid absolute inset-0" />
      <div className="cyber-sweep absolute inset-x-0 top-0" />
      {/* Fade into the page so the next section starts on a clean surface */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink-950" />
    </div>
  );
}
