// Charitopia logo, traced from the team's hand-drawn artwork and recolored with the
// Charitopia palette: a hand embraces the
// globe, and two gold donation lines start on land (South America, North Africa)
// and loop out around the globe, together hinting at a heart.
//
// Motion: a warm glint travels along each gold line, then the lines glow once.
// Static under prefers-reduced-motion or animated={false}. Light mode only
// (docs/adr/0001-light-mode-only.md); public/logo-dark.svg is a static spare for dark
// backgrounds outside the app. The inside of the hand is transparent, so the logo
// works on any light background.

import { useId } from "react";
import { LOGO } from "./charitopia-logo-paths";

// Charitopia palette (tokens.css), same globe colors as the app's globe scene.
const C = {
  ocean: "#2E6A9E", // --info (light): strong ocean so the globe reads at header size
  green: "#84C199", // --globe-land
  sand: "#F1F0E8", // --sand-100
  peach: "#D2D0BA", // --globe-sand
  gold: "#E9B949", // --accent
} as const;

const CSS = `
.ctl-ink { fill: #1E3A2A; stroke: #1E3A2A; } .ctl-chari { fill: #1F2A24; } .ctl-topia { fill: #3E7D57; }
.ctl-glint {
  fill: none; stroke: #FFF4D6; stroke-linecap: round;
  stroke-dasharray: 10 300; stroke-dashoffset: 10; opacity: 0;
  filter: drop-shadow(0 0 6px rgb(233 185 73 / 0.9));
  animation: ctl-flow 4.4s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}
.ctl-glow { animation: ctl-glow 4.4s ease-in-out infinite; }
@keyframes ctl-flow {
  0% { stroke-dashoffset: 10; opacity: 0; }
  6% { opacity: 1; }
  46% { opacity: 1; }
  52% { stroke-dashoffset: -100; opacity: 0; }
  100% { stroke-dashoffset: -100; opacity: 0; }
}
@keyframes ctl-glow {
  0%, 48% { filter: none; }
  58% { filter: drop-shadow(0 0 10px rgb(233 185 73 / 0.8)); }
  72%, 100% { filter: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ctl-glint { display: none; }
  .ctl-glow { animation: none; }
}
`;

type CharitopiaLogoProps = {
  /** "full" = globe + wordmark (navbar, intro). "mark" = globe only. */
  variant?: "full" | "mark";
  /** Set false for a static logo regardless of motion settings. */
  animated?: boolean;
  /** Size with height utilities, e.g. "h-10 w-auto". */
  className?: string;
  title?: string;
  /** Hide from assistive tech, e.g. inside a link that already has an aria-label. */
  decorative?: boolean;
};

// Intrinsic size from the viewBox, so the browser reserves the right box before paint (no CLS).
function intrinsic(viewBox: string) {
  const [, , w, h] = viewBox.split(" ").map(Number);
  return { width: w, height: h };
}

export function CharitopiaLogo({
  variant = "full",
  animated = true,
  className,
  title = "Charitopia",
  decorative = false,
}: CharitopiaLogoProps) {
  const viewBox = LOGO.viewBox[variant];
  const clipId = `ctl-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      {...intrinsic(viewBox)}
      className={className}
      {...(decorative ? { "aria-hidden": true, focusable: false } : { role: "img", "aria-label": title })}
    >
      {!decorative && <title>{title}</title>}
      <style>{CSS}</style>
      <defs>
        <clipPath id={clipId}>
          <path d={LOGO.ocean} />
        </clipPath>
      </defs>

      {/* Globe */}
      <path d={LOGO.ocean} fill={C.ocean} />
      <g clipPath={`url(#${clipId})`}>
        <path d={LOGO.green} fill={C.green} />
        <path d={LOGO.sand} fill={C.sand} />
        <path d={LOGO.peach} fill={C.peach} />
      </g>

      {/* Globe outline and hand */}
      <path d={LOGO.ink} fillRule="evenodd" strokeWidth={LOGO.inkGrow} strokeLinejoin="round" className="ctl-ink" />

      {/* Gold donation lines and their starting points */}
      <g
        fill="none"
        stroke={C.gold}
        strokeWidth={LOGO.strandWidth}
        strokeLinecap="round"
        className={animated ? "ctl-glow" : undefined}
      >
        {LOGO.strands.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {animated &&
        LOGO.strands.map((d) => (
          <path
            key={`glint-${d}`}
            d={d}
            pathLength={100}
            strokeWidth={LOGO.strandWidth * 1.15}
            className="ctl-glint"
          />
        ))}
      {LOGO.dots.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={C.gold} />
      ))}

      {variant === "full" && (
        <>
          <path d={LOGO.chari} className="ctl-chari" />
          <path d={LOGO.topia} className="ctl-topia" />
        </>
      )}
    </svg>
  );
}

export default CharitopiaLogo;
