'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CornerWeb, Deadpool, HangHero, Hulk, SwingHero, TinySpider } from './Figures';
import { CITY_FAR, CITY_NEAR, CITY_WINDOWS } from './skyline';

/**
 * Spider-Verse, loaded only while that theme is active (see SpiderLayer.tsx).
 *
 *  - The swing: one reusable figure + web line per appearance, driven by scroll
 *    (GSAP ScrollTrigger, already a dependency) so its progress follows the page
 *    instead of looping: enter from off-screen, shoot a web to an off-screen
 *    anchor, swing through a pendulum arc, release and flip out of view.
 *    A hang-upside-down variant drops in beside Selected Work.
 *  - The web shooter: clicking an element marked [data-web-target] shoots a web
 *    to it from the nearest bottom corner, with a THWIP!.
 *  - Dressing portalled into sections: the hero's city and corner web, a speech
 *    bubble on the portrait, and two comic panels (Deadpool, Hulk).
 * Everything sits behind content (z-index -1) or beside it, never over text.
 * With motion paused or reduced there is no swinging; the static art remains.
 * Unmounting (switching theme) kills every trigger and listener.
 */

type Swing = {
  kind: 'swing';
  trigger: string;
  start: string;
  end: string;
  /** Direction of travel. */
  dir: 1 | -1;
  /** Anchor, as fractions of the viewport (y negative = above the top). */
  ax: number;
  ay: number;
  /** Web length, as a fraction of viewport height. */
  len: number;
  /** Swing angles from vertical (radians): attach and release. */
  th0: number;
  th1: number;
  scale: number;
  desktopOnly?: boolean;
};

type Drop = { kind: 'drop'; trigger: string; start: string; end: string; x: number; y: number; scale: number };

type Appearance = Swing | Drop;

const HOME: Appearance[] = [
  { kind: 'swing', trigger: '#ledger', start: 'top 95%', end: 'top 20%', dir: -1, ax: 0.42, ay: -0.62, len: 1.12, th0: 0.82, th1: -0.58, scale: 1.35 },
  { kind: 'drop', trigger: '#work', start: 'top 75%', end: 'top -35%', x: 0.94, y: 0.36, scale: 1.5 },
  { kind: 'swing', trigger: '#on-call', start: 'top 30%', end: 'top -70%', dir: 1, ax: 0.52, ay: -0.5, len: 1.02, th0: -0.84, th1: 0.56, scale: 1.2, desktopOnly: true },
  { kind: 'swing', trigger: '#contact', start: 'top 95%', end: 'top 15%', dir: -1, ax: 0.5, ay: -0.45, len: 0.85, th0: 0.78, th1: -0.5, scale: 0.95 },
];

// The opening swing (time-based, once, when the page loads at the top).
const OPENING: Swing = { kind: 'swing', trigger: '', start: '', end: '', dir: 1, ax: 0.55, ay: -0.55, len: 1.05, th0: -0.76, th1: 0.6, scale: 1.55 };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const DEG = 180 / Math.PI;

type Els = { g: SVGGElement; line: SVGLineElement; thwip: SVGTextElement };

function hide(e: Els) {
  e.g.style.display = 'none';
  e.line.style.display = 'none';
  e.thwip.style.opacity = '0';
}

function show(e: Els) {
  e.g.style.display = '';
  e.line.style.display = '';
}

/** Position the swinger for progress p (0..1). Phases: enter 0–.16, swing .16–.82, release .82–1. */
function drawSwing(c: Swing, e: Els, p: number) {
  if (p <= 0.001 || p >= 0.999) return hide(e);
  show(e);
  const W = innerWidth;
  const H = innerHeight;
  const small = W < 760;
  const k = small ? 0.6 : 1;
  const A = { x: c.ax * W, y: c.ay * H };
  const L = c.len * H * (small ? 0.8 : 1);
  const at = (th: number) => ({ x: A.x + L * Math.sin(th), y: A.y + L * Math.cos(th) });
  const RANGE = 0.8 * Math.PI;
  const norm = (1 - Math.cos(RANGE)) / 2;
  const thAt = (u: number) => c.th0 + (c.th1 - c.th0) * ((1 - Math.cos(RANGE * u)) / 2 / norm);
  const ropeRot = (h: { x: number; y: number }) => Math.atan2(A.x - h.x, -(A.y - h.y)) * DEG;

  let hand: { x: number; y: number };
  let rot: number;
  let webEnd: { x: number; y: number } | null;
  let alpha = 1;
  let thwip = 0;

  if (p < 0.16) {
    // Enter: fly in from beyond the edge, the web shooting up to the anchor.
    const t = easeOut(p / 0.16);
    const P0 = at(c.th0);
    const S = { x: c.dir > 0 ? -0.12 * W : 1.12 * W, y: P0.y + 0.18 * H };
    hand = { x: S.x + (P0.x - S.x) * t, y: S.y + (P0.y - S.y) * t };
    rot = ropeRot(P0) * t + c.dir * 35 * (1 - t);
    const w = clamp(p / 0.13);
    webEnd = { x: hand.x + (A.x - hand.x) * w, y: hand.y + (A.y - hand.y) * w };
    thwip = clamp((p - 0.09) / 0.04) * (1 - clamp((p - 0.2) / 0.06));
  } else if (p < 0.82) {
    // Swing: a pendulum, fastest at the bottom of the arc.
    const u = (p - 0.16) / 0.66;
    hand = at(thAt(u));
    rot = ropeRot(hand);
    webEnd = A;
    thwip = 1 - clamp((p - 0.2) / 0.06);
  } else {
    // Release: carry on along the tangent, fall a little, flip, and leave.
    const t = (p - 0.82) / 0.18;
    const R = at(c.th1);
    const dthdu = (c.th1 - c.th0) * ((RANGE / 2) * Math.sin(RANGE)) / norm;
    const v = { x: L * Math.cos(c.th1) * dthdu * (0.18 / 0.66), y: -L * Math.sin(c.th1) * dthdu * (0.18 / 0.66) };
    hand = { x: R.x + v.x * t, y: R.y + v.y * t + 0.22 * H * t * t };
    rot = ropeRot(R) + c.dir * 360 * easeOut(t);
    const back = clamp(t * 1.6);
    webEnd = back >= 1 ? null : { x: R.x + (A.x - R.x) * back, y: R.y + (A.y - R.y) * back };
    alpha = 1 - clamp((t - 0.6) / 0.4);
    if (webEnd) {
      e.line.setAttribute('x1', String(A.x));
      e.line.setAttribute('y1', String(A.y));
      e.line.setAttribute('x2', String(webEnd.x));
      e.line.setAttribute('y2', String(webEnd.y));
    }
  }

  if (p < 0.82 && webEnd) {
    e.line.setAttribute('x1', String(hand.x));
    e.line.setAttribute('y1', String(hand.y));
    e.line.setAttribute('x2', String(webEnd.x));
    e.line.setAttribute('y2', String(webEnd.y));
  }
  e.line.style.display = webEnd ? '' : 'none';
  const s = c.scale * k;
  e.g.setAttribute('transform', `translate(${hand.x.toFixed(1)} ${hand.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(c.dir * s).toFixed(3)} ${s.toFixed(3)})`);
  e.g.style.opacity = String(alpha);
  e.thwip.setAttribute('x', String(hand.x + c.dir * 30));
  e.thwip.setAttribute('y', String(hand.y - 24));
  e.thwip.style.opacity = String(thwip);
}

/** Drop in upside down on a line from the top, hang and sway, then zip back up. */
function drawDrop(c: Drop, e: Els, p: number) {
  if (p <= 0.001 || p >= 0.999) return hide(e);
  show(e);
  const W = innerWidth;
  const H = innerHeight;
  const small = W < 760;
  const x = c.x * W;
  const target = c.y * H;
  let y: number;
  let sway = 0;
  if (p < 0.3) y = -80 + (target + 80) * backOut(p / 0.3);
  else if (p < 0.7) {
    y = target;
    sway = 7 * Math.sin(((p - 0.3) / 0.4) * Math.PI * 2);
  } else y = target - (target + 140) * easeIn((p - 0.7) / 0.3);
  const s = c.scale * (small ? 0.6 : 1);
  e.line.setAttribute('x1', String(x));
  e.line.setAttribute('y1', '-10');
  e.line.setAttribute('x2', String(x));
  e.line.setAttribute('y2', String(y));
  e.g.setAttribute('transform', `translate(${x} ${y.toFixed(1)}) rotate(${sway.toFixed(2)}) scale(${s})`);
  e.g.style.opacity = '1';
  e.thwip.style.opacity = '0';
}

function draw(c: Appearance, e: Els, p: number) {
  if (c.kind === 'swing') drawSwing(c, e, p);
  else drawDrop(c, e, p);
}

/** THWIP: shoot a web from the nearest bottom corner to the element that was clicked. */
function shootWeb(layer: SVGSVGElement, target: Element) {
  const r = target.getBoundingClientRect();
  const tx = r.left + r.width / 2;
  const ty = r.top + r.height / 2;
  const fromLeft = tx > innerWidth / 2;
  const ox = fromLeft ? -20 : innerWidth + 20;
  const oy = innerHeight + 20;
  const NS = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'sv-shot');
  const line = document.createElementNS(NS, 'line');
  line.setAttribute('x1', String(ox));
  line.setAttribute('y1', String(oy));
  line.setAttribute('x2', String(tx));
  line.setAttribute('y2', String(ty));
  const len = Math.hypot(tx - ox, ty - oy);
  line.style.strokeDasharray = `${len}`;
  line.style.strokeDashoffset = `${len}`;
  // A small splat web where it lands.
  const splat = document.createElementNS(NS, 'g');
  splat.setAttribute('transform', `translate(${tx} ${ty})`);
  splat.setAttribute('class', 'sv-splat');
  let d = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    d += `M0 0 L${(Math.cos(a) * 22).toFixed(1)} ${(Math.sin(a) * 22).toFixed(1)} `;
  }
  for (const rr of [8, 15]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = ((i + 1) / 8) * Math.PI * 2;
      d += `M${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} Q${(Math.cos((a + b) / 2) * rr * 0.8).toFixed(1)} ${(Math.sin((a + b) / 2) * rr * 0.8).toFixed(1)} ${(Math.cos(b) * rr).toFixed(1)} ${(Math.sin(b) * rr).toFixed(1)} `;
    }
  }
  const sp = document.createElementNS(NS, 'path');
  sp.setAttribute('d', d);
  splat.appendChild(sp);
  const word = document.createElementNS(NS, 'text');
  word.textContent = 'THWIP!';
  word.setAttribute('x', String(tx + (fromLeft ? -36 : 36)));
  word.setAttribute('y', String(ty - 30));
  word.setAttribute('text-anchor', fromLeft ? 'end' : 'start');
  word.setAttribute('class', 'sv-word');
  g.append(line, splat, word);
  layer.appendChild(g);
  line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
  splat.animate([{ transform: `translate(${tx}px, ${ty}px) scale(0)` }, { transform: `translate(${tx}px, ${ty}px) scale(1)` }], {
    duration: 260,
    delay: 200,
    easing: 'cubic-bezier(.3,1.6,.5,1)',
    fill: 'both',
  });
  word.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, delay: 180, fill: 'both', easing: 'cubic-bezier(.3,1.6,.5,1)' });
  g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1100, fill: 'forwards' }).onfinish = () => g.remove();
}

export default function SpiderScene() {
  const layer = useRef<SVGSVGElement>(null);
  const shots = useRef<SVGSVGElement>(null);
  const [mounts, setMounts] = useState<{
    hero: Element | null;
    portrait: Element | null;
    contact: Element | null;
    work: Element | null;
    onCall: Element | null;
  } | null>(null);

  // Where the section dressing goes (present on the homepage only).
  useEffect(() => {
    setMounts({
      hero: document.getElementById('top'),
      portrait: document.querySelector('#top figure > div'),
      contact: document.getElementById('contact'),
      work: document.querySelector('#work > .wrap'),
      onCall: document.querySelector('#on-call > .wrap'),
    });
  }, []);

  // The swings.
  useEffect(() => {
    const root = layer.current;
    if (!root) return;
    const docEl = document.documentElement;
    if (!docEl.classList.contains('motion')) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const groups = Array.from(root.querySelectorAll<SVGGElement>('[data-swinger]'));
      const els = (i: number): Els => ({
        g: groups[i],
        line: root.querySelectorAll<SVGLineElement>('[data-web]')[i],
        thwip: root.querySelectorAll<SVGTextElement>('[data-thwip]')[i],
      });
      const triggers: { kill(): void }[] = [];
      const small = innerWidth < 760;
      const onHome = !!document.getElementById('top');

      HOME.forEach((c, i) => {
        const e = els(i + 1);
        hide(e);
        if (!onHome || !document.querySelector(c.trigger)) return;
        if (c.kind === 'swing' && c.desktopOnly && small) return;
        triggers.push(
          ScrollTrigger.create({
            trigger: c.trigger,
            start: c.start,
            end: c.end,
            onUpdate: (self) => draw(c, e, self.progress),
            onToggle: (self) => !self.isActive && draw(c, e, self.progress > 0.5 ? 1 : 0),
          }),
        );
      });

      // The opening swing: once, if the page is at its top.
      const e0 = els(0);
      hide(e0);
      let tween: { kill(): void } | undefined;
      if (scrollY < innerHeight * 0.3) {
        const state = { p: 0 };
        tween = gsap.to(state, { p: 1, duration: 3, delay: 0.5, ease: 'none', onUpdate: () => drawSwing(OPENING, e0, state.p) });
      }

      cleanup = () => {
        triggers.forEach((t) => t.kill());
        tween?.kill();
      };
    })();

    // Pause Motion while the theme is active: stop everything and hide the swingers.
    const onMotion = (ev: Event) => {
      if (!(ev as CustomEvent<boolean>).detail) {
        cleanup?.();
        root.querySelectorAll<SVGGElement>('[data-swinger]').forEach((g) => (g.style.display = 'none'));
        root.querySelectorAll<SVGLineElement>('[data-web]').forEach((l) => (l.style.display = 'none'));
      }
    };
    window.addEventListener('motionchange', onMotion);
    return () => {
      cancelled = true;
      window.removeEventListener('motionchange', onMotion);
      cleanup?.();
    };
  }, []);

  // The web shooter.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.('[data-web-target]');
      if (!t || !shots.current || !document.documentElement.classList.contains('motion')) return;
      shootWeb(shots.current, t);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Cameo panels animate their action when they come into view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && en.target.setAttribute('data-on', '')),
      { threshold: 0.45 },
    );
    const t = window.setTimeout(() => document.querySelectorAll('.sv-cameo').forEach((el) => io.observe(el)), 50);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [mounts]);

  const swingers = [OPENING, ...HOME];

  return (
    <>
      {/* Behind the page: the swingers and their web lines. */}
      <svg ref={layer} className="sv-layer" aria-hidden="true">
        {swingers.map((c, i) => (
          <g key={i}>
            <line data-web="" className="sv-web" style={{ display: 'none' }} />
            <g data-swinger="" className="sv-swinger" style={{ display: 'none' }}>
              {c.kind === 'drop' ? <HangHero /> : <SwingHero />}
            </g>
            <text data-thwip="" className="sv-word sv-word--small" style={{ opacity: 0 }}>
              THWIP!
            </text>
          </g>
        ))}
      </svg>

      {/* Above the page, briefly: web shots. Never takes pointer events. */}
      <svg ref={shots} className="sv-shots" aria-hidden="true" />

      {mounts?.hero &&
        createPortal(
          <div className="sv-hero" aria-hidden="true">
            <div className="sv-hero__glow" />
            <div className="sv-hero__web">
              <CornerWeb size={300} />
            </div>
            <div className="sv-thread" style={{ left: '93%', ['--len' as string]: '38%' }}>
              <span className="sv-thread__spider">
                <svg viewBox="-9 -9 18 20">
                  <TinySpider />
                </svg>
              </span>
            </div>
            <div className="sv-issue">
              <span>No.</span>
              <strong>01</strong>
              <span>Engineering</span>
            </div>
            <svg className="sv-city" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice">
              <path d={CITY_FAR} className="sv-city__far" />
              <path d={CITY_NEAR} className="sv-city__near" />
              {CITY_WINDOWS.map(([x, y], i) => (
                <rect key={i} x={x} y={y} width="3" height="4" className="sv-city__win" style={{ ['--i' as string]: i }} />
              ))}
            </svg>
          </div>,
          mounts.hero,
        )}

      {mounts?.portrait &&
        createPortal(
          <p className="sv-bubble sv-bubble--portrait" aria-hidden="true">
            Your friendly neighbourhood <em>backend engineer.</em>
          </p>,
          mounts.portrait,
        )}

      {mounts?.work &&
        createPortal(
          <figure className="sv-cameo sv-cameo--dp" aria-hidden="true">
            <span className="sv-caption">Meanwhile, in the case files…</span>
            <svg viewBox="-110 -80 220 120" className="sv-cameo__art">
              <rect x="-110" y="0" width="220" height="40" className="sv-ledge" />
              <g transform="translate(-30 0)">
                <Deadpool />
              </g>
              <g className="sv-cameo__hang" transform="translate(62 -80)">
                <line x1="0" y1="0" x2="0" y2="22" className="sv-web" />
                <g transform="translate(0 22) scale(0.9)">
                  <HangHero />
                </g>
              </g>
            </svg>
            <p className="sv-bubble sv-bubble--dp">Four case studies and not one chimichanga?</p>
            <p className="sv-bubble sv-bubble--sm">Read them. They’re good.</p>
          </figure>,
          mounts.work,
        )}

      {mounts?.onCall &&
        createPortal(
          <figure className="sv-cameo sv-cameo--hulk" aria-hidden="true">
            <span className="sv-caption">Load test, unscheduled.</span>
            <svg viewBox="-120 -150 240 160" className="sv-cameo__art">
              <path
                className="sv-burst"
                d="M0 -130 L16 -98 L52 -116 L42 -80 L86 -78 L54 -54 L90 -30 L46 -26 L58 8 L20 -14 L0 18 L-20 -14 L-58 8 L-46 -26 L-90 -30 L-54 -54 L-86 -78 L-42 -80 L-52 -116 L-16 -98 Z"
              />
              <text x="-64" y="-2" className="sv-burst__word" transform="rotate(-10 -64 -2)">
                SMASH!
              </text>
              <g transform="translate(10 0)">
                <Hulk />
              </g>
              {/* Spider-Man has webbed the raised fist to the panel corner. */}
              <path d="M-120 -150 Q-90 -118 -30 -104" className="sv-web sv-web--pin" />
              <path d="M-120 -150 Q-74 -132 -30 -104" className="sv-web sv-web--pin" />
            </svg>
            <p className="sv-bubble sv-bubble--hulk">HULK SMASH… STILL UNDER 30 MIN TO RECOVER.</p>
          </figure>,
          mounts.onCall,
        )}

      {mounts?.contact &&
        createPortal(
          <div className="sv-contact-web" aria-hidden="true">
            <CornerWeb size={260} />
          </div>,
          mounts.contact,
        )}
    </>
  );
}
