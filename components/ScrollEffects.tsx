'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { clamp, motionAllowed, onMotionChange } from '@/lib/motion';

/**
 * Scroll-linked details. Nothing hijacks scrolling; each value follows the
 * scroll position directly, so the page moves at the reader's speed.
 *  - a hairline progress indicator across the top of the page (always on)
 *  - night chapters open like a screen: an inset dark panel widens to full bleed
 *    as the chapter arrives, and closes again as it leaves (--open, 0..1)
 *  - [data-parallax] frames: the image inside drifts a few percent (--plx, -1..1)
 * Decorative values are cleared while motion is paused.
 */
export function ScrollEffects() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nights = Array.from(document.querySelectorAll<HTMLElement>('[data-tone="night"]'));
    const frames = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      if (!motionAllowed()) {
        bar.current?.style.setProperty('--progress', progress.toFixed(4));
        return;
      }
      // Read everything first, then write, so the browser lays out once.
      const nightRects = nights.map((s) => s.getBoundingClientRect());
      const frameRects = frames.map((f) => f.getBoundingClientRect());
      bar.current?.style.setProperty('--progress', progress.toFixed(4));
      nights.forEach((s, i) => {
        const r = nightRects[i];
        if (r.bottom < -vh || r.top > vh * 2) return;
        const enter = clamp((vh - r.top) / (vh * 0.9), 0, 1);
        const exit = clamp(r.bottom / (vh * 0.9), 0, 1);
        s.style.setProperty('--open', Math.min(enter, exit).toFixed(4));
      });
      frames.forEach((f, i) => {
        const r = frameRects[i];
        if (r.bottom < 0 || r.top > vh) return;
        const c = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        f.style.setProperty('--plx', clamp(c, -1, 1).toFixed(4));
      });
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const clear = () => {
      nights.forEach((s) => s.style.removeProperty('--open'));
      frames.forEach((f) => f.style.removeProperty('--plx'));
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
  }, [pathname]);

  return <div ref={bar} className="progress" aria-hidden="true" />;
}
