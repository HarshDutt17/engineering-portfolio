'use client';

import { useEffect, useRef } from 'react';
import { clamp, damp, motionAllowed } from '@/lib/motion';

/**
 * A quiet custom cursor for mice and trackpads only (html.fine). A dot that sits
 * exactly on the pointer, and a thin ring that trails it slightly.
 *  - links: the ring opens a little; some links carry a small label beside the dot
 *    (data-cursor="View ↗", external links "Open ↗", downloads "Download ↓")
 *  - CTAs (data-magnetic): the ring steps aside and the button leans toward the pointer
 *  - text: the dot becomes a thin caret; form fields get the native cursor back
 * The element never takes pointer events. With motion paused or reduced, the ring
 * no longer trails and nothing is magnetic. Without JS, the native cursor stays.
 */
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const box = el.current;
    const d = dot.current;
    const r = ring.current;
    const l = label.current;
    if (!box || !d || !r || !l || !root.classList.contains('fine')) return;

    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let raf = 0;
    let last = 0;
    let shown = false;
    let magnet: HTMLElement | null = null;
    let magnetRect: DOMRect | null = null;
    let state = '';
    let text = '';

    const frame = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const k = motionAllowed() ? damp(38, dt) : 1;
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (magnet && magnetRect && motionAllowed()) {
        const mx = clamp((x - (magnetRect.left + magnetRect.width / 2)) * 0.2, -7, 7);
        const my = clamp((y - (magnetRect.top + magnetRect.height / 2)) * 0.3, -5, 5);
        magnet.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (Math.abs(x - rx) + Math.abs(y - ry) > 0.15) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        last = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const set = (next: string, nextText = '') => {
      if (next !== state) {
        state = next;
        box.dataset.state = next;
      }
      if (nextText !== text) {
        text = nextText;
        l.textContent = nextText;
        if (nextText) box.dataset.label = '';
        else delete box.dataset.label;
      }
    };

    const release = () => {
      if (magnet) magnet.style.transform = '';
      magnet = null;
      magnetRect = null;
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target as Element | null;
      if (!t || !t.closest) return;
      if (t.closest('.tone-night')) box.dataset.night = '';
      else delete box.dataset.night;
      if (t.closest('img, canvas, video, [data-media]')) box.dataset.media = '';
      else delete box.dataset.media;

      if (t.closest('input, textarea, select, [contenteditable="true"], iframe')) {
        release();
        return set('native');
      }
      const hit = t.closest<HTMLElement>('a[href], button, summary, [role="button"], label[for]');
      if (hit) {
        const own = hit.getAttribute('data-cursor');
        let tag = own ?? '';
        if (!own && hit instanceof HTMLAnchorElement) {
          if (hit.target === '_blank') tag = 'Open ↗';
          else if (hit.hasAttribute('download')) tag = 'Download ↓';
        }
        if (hit.hasAttribute('data-magnetic')) {
          if (magnet !== hit) {
            release();
            magnet = hit;
            magnetRect = hit.getBoundingClientRect();
          }
          return set('cta', tag);
        }
        release();
        return set(tag ? 'label' : 'link', tag);
      }
      release();
      const area = t.closest<HTMLElement>('[data-cursor]');
      if (area) return set('label', area.getAttribute('data-cursor') ?? '');
      if (t.closest('p, li, dd, dt, h1, h2, h3, h4, h5, blockquote, figcaption, td, th')) return set('text');
      set('');
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        box.dataset.hidden = '';
        return;
      }
      x = e.clientX;
      y = e.clientY;
      if (!shown || box.dataset.hidden !== undefined) {
        shown = true;
        rx = x;
        ry = y;
        delete box.dataset.hidden;
      }
      kick();
    };

    const onLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        box.dataset.hidden = '';
        release();
      }
    };
    const onDown = () => (box.dataset.press = '');
    const onUp = () => delete box.dataset.press;
    // Scrolling moves content under a still pointer; let the next move re-evaluate.
    const onScroll = () => {
      if (magnet) magnetRect = magnet.getBoundingClientRect();
    };

    root.classList.add('has-cursor');
    box.dataset.hidden = '';
    document.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseout', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      root.classList.remove('has-cursor');
      cancelAnimationFrame(raf);
      release();
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseout', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div ref={el} className="cursor" aria-hidden="true">
      <div ref={ring} className="cursor-ring">
        <span />
      </div>
      <div ref={dot} className="cursor-dot">
        <span />
        <span ref={label} className="cursor-label" />
      </div>
    </div>
  );
}
