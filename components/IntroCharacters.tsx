/**
 * The ScamPause defenders: three tiny cartoon guardians in the brand's blue/cyan.
 *  - Shieldy: the brave leader. Carries the ScamPause shield (with the pause mark) and bounces scams away.
 *  - Zap: the excitable little bot. Zaps scams into harmless sparkles with a soft energy beam.
 *  - Netto: the cheeky one. Scoops scams out of the air with a glowing net.
 * Pure SVG, decorative only (the intro is aria-hidden). Eyes blink via the `intro-blink` CSS animation.
 */

type Props = { className?: string };

const BODY_TOP = "#3f86ff";
const BODY_BOTTOM = "#1c3fb0";
const CYAN = "#2bd9f5";
const CYAN_SOFT = "#8cefff";
const FACE = "#f4f7fc";
const INK = "#050a17";
const BLUSH = "#ff8fb1";

export function Shieldy({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <linearGradient id="ic-shieldy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={BODY_TOP} />
          <stop offset="100%" stopColor={BODY_BOTTOM} />
        </linearGradient>
      </defs>
      <ellipse cx="58" cy="112" rx="30" ry="5" fill="#000" opacity="0.35" />
      {/* feet */}
      <ellipse cx="45" cy="104" rx="10" ry="6" fill={BODY_BOTTOM} />
      <ellipse cx="71" cy="104" rx="10" ry="6" fill={BODY_BOTTOM} />
      {/* body */}
      <path d="M58 22c24 0 40 18 40 44 0 24-17 38-40 38S18 90 18 66c0-26 16-44 40-44z" fill="url(#ic-shieldy)" />
      {/* helmet fin */}
      <path d="M50 24c2-10 14-12 16 0" fill="none" stroke={CYAN} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="46" cy="40" rx="10" ry="5" fill="#fff" opacity="0.18" />
      {/* determined brows */}
      <path d="M36 50l14 4M80 50l-14 4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      {/* eyes */}
      <g className="intro-blink">
        <ellipse cx="45" cy="64" rx="8" ry="9.5" fill={FACE} />
        <ellipse cx="71" cy="64" rx="8" ry="9.5" fill={FACE} />
        <circle cx="47" cy="66" r="4.4" fill={INK} />
        <circle cx="73" cy="66" r="4.4" fill={INK} />
        <circle cx="48.6" cy="64" r="1.5" fill="#fff" />
        <circle cx="74.6" cy="64" r="1.5" fill="#fff" />
      </g>
      <circle cx="35" cy="78" r="5" fill={BLUSH} opacity="0.5" />
      <circle cx="81" cy="78" r="5" fill={BLUSH} opacity="0.5" />
      {/* confident smile */}
      <path d="M50 80q8 7 16 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {/* the ScamPause shield */}
      <g transform="translate(84 58) rotate(8)">
        <path d="M14 0l14 5v13c0 10-6 17-14 20C6 35 0 28 0 18V5z" fill="#0b1530" stroke={CYAN} strokeWidth="3" strokeLinejoin="round" />
        <rect x="9" y="11" width="3.6" height="14" rx="1.2" fill={FACE} />
        <rect x="15.4" y="11" width="3.6" height="14" rx="1.2" fill={FACE} />
      </g>
      {/* arm holding the shield */}
      <path d="M90 76q6 2 8 -4" fill="none" stroke={BODY_BOTTOM} strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export function Zap({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <linearGradient id="ic-zap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2fd6f2" />
          <stop offset="100%" stopColor="#1769d1" />
        </linearGradient>
        <radialGradient id="ic-zap-thrust" cx="50%" cy="0%" r="100%">
          <stop offset="0%" stopColor={CYAN_SOFT} stopOpacity="0.9" />
          <stop offset="100%" stopColor={CYAN} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* hover thruster glow */}
      <ellipse cx="60" cy="106" rx="18" ry="10" fill="url(#ic-zap-thrust)" />
      {/* antenna */}
      <line x1="60" y1="30" x2="60" y2="14" stroke={CYAN_SOFT} strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="11" r="6" fill={CYAN_SOFT} />
      <circle cx="60" cy="11" r="10" fill={CYAN} opacity="0.25" />
      {/* head/body */}
      <rect x="26" y="30" width="68" height="64" rx="22" fill="url(#ic-zap)" />
      <rect x="32" y="34" width="22" height="7" rx="3.5" fill="#fff" opacity="0.22" />
      {/* side bolts */}
      <circle cx="24" cy="62" r="6" fill="#1769d1" stroke={CYAN_SOFT} strokeWidth="2" />
      <circle cx="96" cy="62" r="6" fill="#1769d1" stroke={CYAN_SOFT} strokeWidth="2" />
      {/* visor */}
      <rect x="36" y="48" width="48" height="24" rx="12" fill={INK} />
      {/* happy ^ ^ eyes */}
      <g className="intro-blink">
        <path d="M44 63q5-8 10 0M66 63q5-8 10 0" fill="none" stroke={CYAN_SOFT} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {/* excited open mouth */}
      <path d="M52 80h16q0 9-8 9t-8-9z" fill={FACE} />
      <circle cx="36" cy="82" r="4" fill={BLUSH} opacity="0.45" />
      <circle cx="84" cy="82" r="4" fill={BLUSH} opacity="0.45" />
    </svg>
  );
}

export function Netto({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <linearGradient id="ic-netto" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a9dff" />
          <stop offset="100%" stopColor="#2346c4" />
        </linearGradient>
      </defs>
      <ellipse cx="54" cy="112" rx="28" ry="5" fill="#000" opacity="0.35" />
      {/* net (stick + hoop + mesh) */}
      <g className="intro-net">
        <line x1="86" y1="86" x2="104" y2="38" stroke="#c9d6ef" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="106" cy="24" rx="14" ry="16" fill={CYAN} fillOpacity="0.12" stroke={CYAN} strokeWidth="3" />
        <path d="M94 18h24M93 26h26M95 34h22M100 9v30M106 8v32M112 9v30" stroke={CYAN_SOFT} strokeOpacity="0.55" strokeWidth="1.2" />
      </g>
      {/* ears */}
      <path d="M28 40l4-22 16 14z" fill="url(#ic-netto)" />
      <path d="M80 40l-4-22-16 14z" fill="url(#ic-netto)" />
      <path d="M32 34l2-10 7 7z" fill={CYAN} opacity="0.8" />
      <path d="M76 34l-2-10-7 7z" fill={CYAN} opacity="0.8" />
      {/* fluffy body */}
      <circle cx="54" cy="68" r="38" fill="url(#ic-netto)" />
      <circle cx="22" cy="74" r="8" fill="url(#ic-netto)" />
      <circle cx="86" cy="74" r="8" fill="url(#ic-netto)" />
      <circle cx="54" cy="104" r="9" fill="#2346c4" />
      <ellipse cx="42" cy="44" rx="10" ry="5" fill="#fff" opacity="0.2" />
      {/* one big sparkly eye + a cheeky wink */}
      <g className="intro-blink">
        <ellipse cx="42" cy="64" rx="8" ry="9" fill={FACE} />
        <circle cx="43.5" cy="66" r="4.6" fill={INK} />
        <circle cx="45" cy="63.5" r="1.6" fill="#fff" />
      </g>
      <path d="M60 64q7 -6 14 0" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="32" cy="78" r="5" fill={BLUSH} opacity="0.5" />
      <circle cx="76" cy="78" r="5" fill={BLUSH} opacity="0.5" />
      {/* grin with tongue */}
      <path d="M44 78q10 10 20 0z" fill={INK} />
      <path d="M50 82q4 5 8 0z" fill={BLUSH} />
      {/* hand on the net */}
      <circle cx="86" cy="84" r="6" fill="#2346c4" />
    </svg>
  );
}
