/**
 * The motion system, for script. CSS holds the same tokens (globals.css, :root):
 * keep the two in step. Everything decorative checks `motionAllowed()` and listens
 * for `motionchange` (fired by the Pause motion control), so pausing reaches every
 * loop: the sculpture, cursor trailing, scroll-driven movement.
 */

export const ease = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
} as const;

export const dur = { hover: 240, move: 700, reveal: 1100, scene: 1500 } as const;
export const stagger = { item: 90, line: 120 } as const;

/** True when the visitor allows motion (no OS reduced-motion, not paused here). */
export function motionAllowed() {
  return document.documentElement.classList.contains('motion');
}

/** Turn motion on or off (the Pause motion control), remember it, and tell every listener. */
export function setMotion(on: boolean) {
  const root = document.documentElement;
  root.classList.toggle('motion', on);
  if (on) delete root.dataset.motion;
  else root.dataset.motion = 'off';
  try {
    if (on) localStorage.removeItem('motion');
    else localStorage.setItem('motion', 'off');
  } catch {
    /* storage unavailable: applies to this page only */
  }
  window.dispatchEvent(new CustomEvent('motionchange', { detail: on }));
}

/** Subscribe to the Pause motion control. Returns an unsubscribe function. */
export function onMotionChange(cb: (on: boolean) => void) {
  const h = (e: Event) => cb((e as CustomEvent<boolean>).detail);
  window.addEventListener('motionchange', h);
  return () => window.removeEventListener('motionchange', h);
}

/** Frame-rate independent smoothing: the share of the remaining distance to cover this frame. */
export function damp(halfLifeMs: number, dtMs: number) {
  return 1 - Math.pow(2, -dtMs / halfLifeMs);
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
