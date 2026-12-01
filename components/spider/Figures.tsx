/**
 * Spider-Verse characters, drawn here as simple cartoon SVGs (original drawings in
 * the characters' costume colours; no official artwork is traced or embedded).
 * Each figure is drawn around a grip/anchor point at (0, 0) so the swing engine
 * can hang it from a web line and rotate it about that point.
 */

const INK = '#07081a';
const RED = '#e8233a';
const RED_HI = '#ff4d5e';
const BLUE = '#2357d9';
const BLUE_HI = '#4da3ff';

/** Thin web lines on the red parts of the suit. */
function SuitWeb({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={INK} strokeWidth="0.45" strokeOpacity="0.75" />;
}

/** Spider-Man mid-swing. Hand on the line at (0, 0), body hanging below and forward. */
export function SwingHero() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* back leg (blue, red boot) */}
      <path d="M7 35 L1 45 L-6 50" fill="none" stroke={BLUE} strokeWidth="6" />
      <path d="M-3 48.5 L-8 51" fill="none" stroke={RED} strokeWidth="6" />
      {/* back arm reaching forward */}
      <path d="M4 15 L14 21 L21 17" fill="none" stroke={RED} strokeWidth="5" />
      <circle cx="21.5" cy="16.5" r="2.4" fill={RED_HI} />
      {/* torso: red chest, blue sides */}
      <path d="M-1 13 C 6 11, 11 14, 11 20 L 10 33 C 8 37, 3 37, 2 33 L -2 20 Z" fill={BLUE} stroke={INK} strokeWidth="1" />
      <path d="M0 13.5 C 5 12, 9 14, 9.5 19 L 7.5 31 C 6 33, 4 33, 3.5 31 L 0 20 Z" fill={RED} />
      <SuitWeb d="M4.5 13 L5.5 31 M0.5 18 L9.5 18 M1.5 23 L8.8 23 M2.5 28 L8 28" />
      {/* chest emblem: a small black spider */}
      <g transform="translate(5.2 20.5)" stroke={INK} strokeWidth="0.55" fill={INK}>
        <ellipse rx="0.9" ry="1.6" />
        <path d="M-0.6 -0.8 L-2.4 -2.4 M0.6 -0.8 L2.4 -2.4 M-0.7 0 L-2.6 0 M0.7 0 L2.6 0 M-0.6 0.8 L-2.4 2.6 M0.6 0.8 L2.4 2.6" fill="none" />
      </g>
      {/* front leg, bent forward */}
      <path d="M6 34 L16 40 L13 51" fill="none" stroke={BLUE} strokeWidth="6.4" />
      <path d="M13.6 48 L12.6 53" fill="none" stroke={RED} strokeWidth="6.4" />
      {/* gripping arm up the line */}
      <path d="M1 15 L-0.5 7 L0 0.5" fill="none" stroke={RED} strokeWidth="5" />
      <circle cx="0" cy="0" r="2.6" fill={RED_HI} />
      {/* head: red mask, web lines, white eyes, sitting on the shoulders beside the raised arm */}
      <g transform="translate(5.6 6.6) rotate(8)">
        <ellipse rx="6" ry="6.8" fill={RED} stroke={INK} strokeWidth="1" />
        <SuitWeb d="M0 -7 L0 7 M-6 0 L6 0 M-4.3 -5 L4.3 5 M4.3 -5 L-4.3 5 M-3.4 -3.2 Q0 -4.6 3.4 -3.2 M-4.4 2.6 Q0 4.4 4.4 2.6" />
        <path d="M-5 -1.6 Q-3.6 -4.6 -0.9 -2.6 Q-1.6 0.8 -4.6 1 Z" fill="#fff" stroke={INK} strokeWidth="1" />
        <path d="M1 -2.4 Q3.8 -4.8 5.2 -1.4 Q4.4 1.2 1.4 0.8 Z" fill="#fff" stroke={INK} strokeWidth="1" />
      </g>
    </g>
  );
}

/** Hanging upside down from a line attached at the feet (0, 0). */
export function HangHero() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M-2 0 L-3 14 M2 0 L3 14" fill="none" stroke={RED} strokeWidth="5.4" />
      <path d="M-3 3 L-3 18 M3 3 L3 18" fill="none" stroke={BLUE} strokeWidth="5.8" />
      <path d="M-5 17 C -7 22, -7 30, -5 35 L 5 35 C 7 30, 7 22, 5 17 Z" fill={BLUE} stroke={INK} strokeWidth="1" />
      <path d="M-3.6 18 C -5 23, -5 30, -3.4 34 L 3.4 34 C 5 30, 5 23, 3.6 18 Z" fill={RED} />
      <SuitWeb d="M0 18 L0 34 M-4.4 22 L4.4 22 M-4.6 27 L4.6 27 M-4 31 L4 31" />
      {/* arms folded, hanging */}
      <path d="M-5 32 L-9 40 L-4 44 M5 32 L9 40 L4 44" fill="none" stroke={RED} strokeWidth="4.6" />
      <g transform="translate(0 42) rotate(180)">
        <ellipse rx="6" ry="7" fill={RED} stroke={INK} strokeWidth="1" />
        <SuitWeb d="M0 -7 L0 7 M-6 0 L6 0 M-4.2 -5 L4.2 5 M4.2 -5 L-4.2 5" />
        <path d="M-5 -1.6 Q-3.6 -4.6 -0.9 -2.6 Q-1.6 0.8 -4.6 1 Z" fill="#fff" stroke={INK} strokeWidth="1" />
        <path d="M5 -1.6 Q3.6 -4.6 0.9 -2.6 Q1.6 0.8 4.6 1 Z" fill="#fff" stroke={INK} strokeWidth="1" />
      </g>
    </g>
  );
}

/** Deadpool, sitting with his legs over an edge at y = 0; katanas on his back. */
export function Deadpool() {
  const DP = '#c8102e';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* katana handles over the shoulders */}
      <path d="M-11 -44 L-4 -30 M11 -44 L4 -30" stroke="#1b1b1b" strokeWidth="2.6" />
      <path d="M-12 -46 L-10 -42 M12 -46 L10 -42" stroke="#9aa3b5" strokeWidth="3" />
      {/* legs dangling over the edge */}
      {/* thighs along the ledge, shins hanging over its edge */}
      <path d="M-7 -3 L4 -2 M3 -3 L13 -2" fill="none" stroke={DP} strokeWidth="6.4" />
      <path className="sv-dangle" d="M4 -1 L5 16" fill="none" stroke={DP} strokeWidth="5.6" />
      <path className="sv-dangle sv-dangle--b" d="M13 -1 L15 15" fill="none" stroke={DP} strokeWidth="5.6" />
      <path d="M5 15 L9 17 M15 14 L19 16" stroke="#1b1b1b" strokeWidth="4.6" />
      {/* torso with black side panels and a belt */}
      <path d="M-10 -32 C -12 -20, -11 -8, -9 -2 L 9 -2 C 11 -8, 12 -20, 10 -32 Z" fill="#1b1b1b" />
      <path d="M-6.5 -32 C -8 -20, -7.5 -8, -6 -3 L 6 -3 C 7.5 -8, 8 -20, 6.5 -32 Z" fill={DP} />
      <rect x="-10" y="-10" width="20" height="3.2" rx="1" fill="#1b1b1b" />
      <circle cx="0" cy="-8.4" r="2.2" fill="#f2c200" stroke="#1b1b1b" strokeWidth="0.8" />
      {/* arms: one propping, one giving a thumbs-up */}
      <path d="M-9 -28 L-15 -16 L-12 -4" fill="none" stroke={DP} strokeWidth="5" />
      <path d="M9 -28 L17 -32 L19 -40" fill="none" stroke={DP} strokeWidth="5" />
      <path d="M19 -41 L19 -46" stroke="#1b1b1b" strokeWidth="3.2" />
      {/* head: red mask with black eye patches and white eyes */}
      <g transform="translate(0 -40)">
        <ellipse rx="8" ry="9" fill={DP} stroke="#1b1b1b" strokeWidth="1" />
        <path d="M-7.4 -3.5 Q-3 -6.5 -0.8 -1.5 Q-2.5 3.2 -7.6 2 Z" fill="#1b1b1b" />
        <path d="M7.4 -3.5 Q3 -6.5 0.8 -1.5 Q2.5 3.2 7.6 2 Z" fill="#1b1b1b" />
        <ellipse cx="-3.8" cy="-0.6" rx="1.7" ry="1.2" fill="#fff" />
        <ellipse cx="3.8" cy="-0.6" rx="1.3" ry="1.4" fill="#fff" />
      </g>
    </g>
  );
}

/** Hulk, mid-roar, one fist raised (webbed to the frame), feet at y = 0. */
export function Hulk() {
  const G = '#4f9a3a';
  const G_D = '#2f6b25';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* legs and torn purple shorts */}
      <path d="M-14 -22 L-18 -2 M12 -22 L16 -2" stroke={G_D} strokeWidth="11" />
      <path d="M-20 -30 L20 -30 L22 -16 L14 -12 L8 -18 L0 -14 L-8 -18 L-14 -12 L-22 -16 Z" fill="#6b3fa0" stroke="#2a1840" strokeWidth="1" />
      {/* huge torso */}
      <path d="M-26 -72 C -32 -60, -26 -38, -18 -30 L 18 -30 C 26 -38, 32 -60, 26 -72 C 14 -80, -14 -80, -26 -72 Z" fill={G} stroke="#1d3d17" strokeWidth="1.4" />
      <path d="M-14 -64 Q0 -58 14 -64 M-12 -50 Q0 -46 12 -50 M0 -60 L0 -38" fill="none" stroke="#1d3d17" strokeWidth="1.2" strokeOpacity="0.6" />
      {/* lower arm and fist */}
      <path d="M24 -66 L36 -46 L34 -28" fill="none" stroke={G} strokeWidth="12" />
      <circle cx="34" cy="-25" r="8" fill={G_D} />
      {/* raised arm and fist (this is the one that gets webbed) */}
      <path d="M-24 -66 L-38 -82 L-40 -100" fill="none" stroke={G} strokeWidth="12" />
      <circle cx="-40" cy="-104" r="8.5" fill={G_D} />
      {/* head: heavy brow, black hair, open roar */}
      <g transform="translate(0 -84)">
        <path d="M-11 -6 C -12 -16, 12 -16, 11 -6 C 12 4, 8 12, 0 12 C -8 12, -12 4, -11 -6 Z" fill={G} stroke="#1d3d17" strokeWidth="1.2" />
        <path d="M-12 -7 C -10 -18, 10 -18, 12 -7 L 9 -10 L 6 -6 L 2 -10 L -2 -6 L -6 -10 L -9 -6 Z" fill="#111" />
        <path d="M-8 -3 L-2 -1 M8 -3 L2 -1" stroke="#1d3d17" strokeWidth="2.2" />
        <path d="M-5 4 Q0 10 5 4 Q0 6 -5 4 Z" fill="#3a0d0d" stroke="#1d3d17" strokeWidth="0.8" />
      </g>
    </g>
  );
}

/** A tiny spider for the hanging threads. */
export function TinySpider() {
  return (
    <g stroke="#f3f5fb" strokeWidth="0.9" strokeLinecap="round" fill="#f3f5fb">
      <ellipse cx="0" cy="0" rx="2" ry="2.8" />
      <circle cx="0" cy="-3.6" r="1.4" />
      <path
        d="M-1.4 -1.5 L-5 -4 L-6.5 -7 M1.4 -1.5 L5 -4 L6.5 -7 M-1.8 0 L-6 -0.5 L-7.5 -3 M1.8 0 L6 -0.5 L7.5 -3 M-1.6 1 L-5.5 3.5 L-6.5 7 M1.6 1 L5.5 3.5 L6.5 7 M-1 2 L-3.5 6 L-3.8 9 M1 2 L3.5 6 L3.8 9"
        fill="none"
      />
    </g>
  );
}

/** A corner web: spokes from (0, 0) into the quadrant, with sagging rings. */
export function CornerWeb({ size = 320, spokes = 8, rings = 7 }: { size?: number; spokes?: number; rings?: number }) {
  const r2 = (n: number) => Math.round(n * 10) / 10;
  const angles = Array.from({ length: spokes }, (_, i) => (i / (spokes - 1)) * (Math.PI / 2));
  const lines = angles.map((a) => `M0 0 L${r2(Math.cos(a) * size)} ${r2(Math.sin(a) * size)}`).join(' ');
  const ringPaths = Array.from({ length: rings }, (_, k) => {
    const r = size * ((k + 1) / (rings + 0.6));
    let d = '';
    angles.forEach((a, i) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) d += `M${r2(x)} ${r2(y)}`;
      else {
        const m = (a + angles[i - 1]) / 2;
        const sag = r * 0.86;
        d += ` Q${r2(Math.cos(m) * sag)} ${r2(Math.sin(m) * sag)} ${r2(x)} ${r2(y)}`;
      }
    });
    return d;
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="sv-corner-web" aria-hidden="true">
      <path d={lines} />
      {ringPaths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export const SPIDER_COLORS = { INK, RED, RED_HI, BLUE, BLUE_HI };
