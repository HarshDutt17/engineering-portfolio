'use client';

import { useEffect, useRef } from 'react';
import { clamp, motionAllowed, onMotionChange } from '@/lib/motion';
import { mountMultiverse } from '@/lib/spider/multiverse';

/**
 * Spider-Verse, loaded only while that theme is active (see SpiderLayer.tsx).
 *
 *  - The drawings: every Plate on the page is painted by lib/spider/multiverse.ts.
 *  - The joins: chapters are cut on a slant and their coloured edge closes as they arrive
 *    (--enter, 0..1); the disciplines slide in from either side and lock (--in, 0..1).
 *    Both follow the scroll position directly, and rest at 1 without motion.
 *  - The web line: clicking an element marked [data-web-target] shoots one to it.
 */

/** Shoot a web from the nearest bottom corner to the element that was clicked. */
function shootWeb(layer: SVGSVGElement, target: Element) {
  const r = target.getBoundingClientRect();
  const tx = r.left + r.width / 2;
  const ty = r.top + r.height / 2;
  const ox = tx > innerWidth / 2 ? -20 : innerWidth + 20;
  const oy = innerHeight + 20;
  const NS = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'sv-shot');
  const line = document.createElementNS(NS, 'line');
  for (const [k, v] of Object.entries({ x1: ox, y1: oy, x2: tx, y2: ty })) line.setAttribute(k, String(v));
  const len = Math.hypot(tx - ox, ty - oy);
  line.style.strokeDasharray = `${len}`;
  // A small web where it lands.
  const at = (i: number, rr: number) => {
    const a = (i / 8) * Math.PI * 2;
    return `${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`;
  };
  let d = '';
  for (let i = 0; i < 8; i++) {
    d += `M0 0 L${at(i, 22)} `;
    for (const rr of [8, 15]) d += `M${at(i, rr)} Q${at(i + 0.5, rr * 0.8)} ${at(i + 1, rr)} `;
  }
  const splat = document.createElementNS(NS, 'path');
  splat.setAttribute('d', d);
  g.append(line, splat);
  layer.appendChild(g);
  line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
  const place = `translate(${tx}px, ${ty}px)`;
  splat.animate([{ transform: `${place} scale(0)` }, { transform: `${place} scale(1)` }], {
    duration: 260,
    delay: 200,
    easing: 'cubic-bezier(.3,1.6,.5,1)',
    fill: 'both',
  });
  g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 700, fill: 'forwards' }).onfinish = () => g.remove();
}

/**
 * The web over the street hangs on the incident cycle. The live drawing finds it by itself;
 * the phone still (its hub and the cycle's width measured from the file, as fractions) is put there.
 */
function hangStill() {
  const HUB = { x: 0.5, y: 0.66, ring: 0.452 };
  const img = document.querySelector<HTMLImageElement>('[data-still="abyss"] img');
  const ring = document.querySelector('[data-cycle]');
  if (!img || !ring) return;
  const place = () => {
    img.style.cssText = '';
    if (innerWidth > 1100 || !img.naturalWidth) return;
    const box = img.closest('[data-plate]')!.getBoundingClientRect();
    const r = ring.getBoundingClientRect();
    const w = r.width / HUB.ring;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    Object.assign(img.style, {
      inset: 'auto',
      width: `${w}px`,
      height: `${h}px`,
      maxWidth: 'none',
      left: `${r.left + r.width / 2 - box.left - HUB.x * w}px`,
      top: `${r.top + r.height / 2 - box.top - HUB.y * h}px`,
    });
  };
  const ro = new ResizeObserver(place);
  ro.observe(document.querySelector('#on-call')!);
  img.addEventListener('load', place);
  return () => {
    ro.disconnect();
    img.removeEventListener('load', place);
    img.style.cssText = '';
  };
}

export default function SpiderScene() {
  const shots = useRef<SVGSVGElement>(null);

  // Phones and light devices keep the stills, as everywhere on the site (lib/boot.ts).
  useEffect(() => {
    if (!document.documentElement.classList.contains('gl')) return hangStill();
    return mountMultiverse() ?? undefined;
  }, []);

  // The joins.
  useEffect(() => {
    const cuts = Array.from(document.querySelectorAll<HTMLElement>('#ledger, #work, article[data-layout], #on-call, #about, #contact'));
    const strips = Array.from(document.querySelectorAll<HTMLElement>('#about [data-strip]'));
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!motionAllowed()) return;
      const vh = innerHeight;
      // Read everything first, then write. A strip is placed by its list, not by its own (moving) box.
      const tops = cuts.map((el) => el.getBoundingClientRect().top);
      const list = strips[0]?.parentElement?.getBoundingClientRect().top ?? 0;
      const rows = strips.map((el) => list + el.offsetTop - (strips[0]?.offsetTop ?? 0));
      cuts.forEach((el, i) => el.style.setProperty('--enter', clamp((vh - tops[i]) / (vh * 0.8), 0, 1).toFixed(3)));
      strips.forEach((el, i) => {
        const k = clamp((vh * 1.05 - rows[i]) / (vh * 0.5), 0, 1);
        el.style.setProperty('--in', (1 - (1 - k) ** 3).toFixed(4));
      });
    };
    const clear = () => {
      cuts.forEach((el) => el.style.removeProperty('--enter'));
      strips.forEach((el) => el.style.removeProperty('--in'));
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    const off = onMotionChange((on) => (on ? schedule() : clear()));
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      off();
      clear();
    };
  }, []);

  // The web line.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.('[data-web-target]');
      if (t && shots.current && motionAllowed()) shootWeb(shots.current, t);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return <svg ref={shots} className="sv-shots" aria-hidden="true" />;
}
