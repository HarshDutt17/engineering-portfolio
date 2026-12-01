'use client';

import { useEffect } from 'react';

/**
 * Gotham Noir only: a few small bats, now and then.
 *  - a loose colony crosses the top of the hero shortly after it appears, then
 *    a pair every so often while the hero is on screen;
 *  - a small V formation when a new chapter scrolls in (at most every 9 s);
 *  - once in a while a single bat flits in at a side edge and back out.
 * They fly in a fixed layer *behind* the page content (z-index -1), so text,
 * images and the nav always draw over them. Never with motion paused/reduced.
 * The silhouette is original: body, two ears, scalloped wings that flap.
 */

const NS = 'http://www.w3.org/2000/svg';
const WING =
  'M12 6.2 C10.6 4.2 7.6 2.6 1.6 3.2 C3.2 4.2 3.8 5.4 3.4 6.9 C4.9 6.3 6 6.7 6.6 8 C7.5 7.2 8.9 7.3 9.8 8.5 L12 7.4 Z';
const BODY = 'M11.1 4.9 L11.2 3.4 L11.8 4.5 L12.2 4.5 L12.8 3.4 L12.9 4.9 C13.6 5.6 13.6 7.6 12 9.2 C10.4 7.6 10.4 5.6 11.1 4.9 Z';

function makeBat(size: number) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 12');
  svg.setAttribute('class', 'gotham-bat');
  svg.style.width = `${size}px`;
  svg.style.setProperty('--flap', `${(0.17 + Math.random() * 0.09).toFixed(3)}s`);
  const wing = (right: boolean) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', right ? 'gotham-bat__wing gotham-bat__wing--r' : 'gotham-bat__wing');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', WING);
    if (right) p.setAttribute('transform', 'translate(24 0) scale(-1 1)');
    g.appendChild(p);
    return g;
  };
  const body = document.createElementNS(NS, 'path');
  body.setAttribute('d', BODY);
  svg.append(wing(false), wing(true), body);
  return svg;
}

export function Bats() {
  useEffect(() => {
    const root = document.documentElement;
    let layer: HTMLDivElement | null = null;
    const timers = new Set<number>();
    let heroOn = false;
    let lastFormation = -Infinity;

    const live = () => root.dataset.theme === 'gotham' && root.classList.contains('motion') && !document.hidden;
    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };

    const ensureLayer = () => {
      if (layer) return layer;
      layer = document.createElement('div');
      layer.className = 'gotham-bats';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
      return layer;
    };

    /** One bat along a gently waving line from (x0, y0) to (x1, y1), in viewport px. */
    const fly = (x0: number, y0: number, x1: number, y1: number, ms: number, size: number, delay = 0) => {
      if (!live()) return;
      const el = makeBat(size);
      ensureLayer().appendChild(el);
      const steps = 8;
      const amp = 8 + Math.random() * 20;
      const phase = Math.random() * Math.PI;
      const dir = x1 < x0 ? -1 : 1;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI * 2 + phase) * amp;
        const s = 0.85 + 0.3 * Math.sin(t * Math.PI); // a little nearer mid-flight
        frames.push({
          transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(dir * s).toFixed(3)}, ${s.toFixed(3)})`,
          opacity: i === 0 || i === steps ? 0 : 1,
        });
      }
      const a = el.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'both' });
      a.onfinish = () => el.remove();
      a.oncancel = () => el.remove();
    };

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    // A loose colony across the top of the hero, right to left.
    const colony = (n: number) => {
      for (let i = 0; i < n; i++) {
        const y = H() * (0.12 + Math.random() * 0.14);
        fly(W() + 40, y, -60, y - 40 + Math.random() * 80, 6500 + Math.random() * 2500, 16 + Math.random() * 16, i * (260 + Math.random() * 420));
      }
    };

    // A small V across the upper part of the screen, all one way.
    const formation = () => {
      const now = performance.now();
      if (now - lastFormation < 9000) return;
      lastFormation = now;
      const ltr = Math.random() < 0.5;
      const y = H() * (0.1 + Math.random() * 0.12);
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
        const dx = Math.abs(k) * 34;
        const dy = Math.abs(k) * 16;
        const [x0, x1] = ltr ? [-60 - dx, W() + 60 - dx] : [W() + 60 + dx, -60 + dx];
        fly(x0, y + dy, x1, y + dy - 30, 5200, 14 + Math.random() * 6, Math.abs(k) * 120);
      }
    };

    // One bat ducks in at a side edge and back out.
    const flit = () => {
      if (!live()) return;
      const left = Math.random() < 0.5;
      const y = H() * (0.2 + Math.random() * 0.6);
      const x0 = left ? -40 : W() + 40;
      const peek = left ? 30 + Math.random() * 40 : W() - 30 - Math.random() * 40;
      fly(x0, y, peek, y - 30, 1300, 14);
      later(() => fly(peek, y - 30, x0, y - 90, 1300, 14), 1250);
    };

    const loop = () => {
      if (live()) {
        if (heroOn && Math.random() < 0.6) colony(2);
        else if (Math.random() < 0.45) flit();
      }
      later(loop, 14000 + Math.random() * 9000);
    };

    const start = () => {
      if (!live()) return;
      later(() => {
        if (heroOn) colony(4 + Math.floor(Math.random() * 2));
      }, 1400);
    };

    // Hero presence, and chapter entrances for the formations.
    const hero = document.getElementById('top');
    const heroIo = new IntersectionObserver(([e]) => (heroOn = e.isIntersecting), { threshold: 0.3 });
    if (hero) heroIo.observe(hero);
    const seen = new WeakSet<Element>();
    const chapters = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || seen.has(e.target)) continue;
          seen.add(e.target);
          if (live()) formation();
        }
      },
      { rootMargin: '0px 0px -55% 0px' },
    );
    document.querySelectorAll('main section[id]').forEach((s) => {
      if (s.id !== 'top') chapters.observe(s);
    });

    const clear = () => layer?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const onChange = () => {
      if (live()) start();
      else clear();
    };
    const themeWatch = new MutationObserver(onChange);
    themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('motionchange', onChange);
    document.addEventListener('visibilitychange', onChange);

    start();
    later(loop, 9000);

    return () => {
      timers.forEach((t) => clearTimeout(t));
      heroIo.disconnect();
      chapters.disconnect();
      themeWatch.disconnect();
      window.removeEventListener('motionchange', onChange);
      document.removeEventListener('visibilitychange', onChange);
      clear();
      layer?.remove();
    };
  }, []);

  return null;
}
