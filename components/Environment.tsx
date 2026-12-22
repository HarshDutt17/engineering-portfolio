'use client';

import { useEffect, useRef } from 'react';
import { motionAllowed, onMotionChange } from '@/lib/motion';
import type { InfrastructureScene } from '@/lib/infrastructure/scene';
import { getTheme, onThemeChange } from '@/lib/themes';
import styles from './Environment.module.css';

/** Stills of the structure, for devices without the live scene, and the section each belongs to. */
const STILLS = ['crown', 'terraces', 'bay', 'oncall', 'wall', 'whole'] as const;
const PLACES = ['top', 'ledger', 'work', 'on-call', 'about', 'contact'];

/**
 * Dark's world. The structure is built to the measured layout of the page, so its
 * parts hold the content rather than pass behind it, and is rebuilt if the layout
 * changes. One canvas serves every section: it is part of the page, not fixed behind
 * it, so it scrolls with the text and is moved along as each frame is drawn. Desktops that can afford it get
 * the live scene; others cross-fade stills. With motion paused or reduced the
 * structure simply scrolls with the page, square on.
 */
export function Environment() {
  const box = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = box.current;
    const host = slot.current;
    if (!el || !host) return;
    const capture = process.env.NODE_ENV !== 'production' && new URLSearchParams(location.search).has('capture');

    let dispose: (() => void) | null = null;
    let epoch = 0;

    const run = async () => {
      const mine = ++epoch;
      const { plan, survey } = await import('@/lib/infrastructure/layout');
      if (mine !== epoch) return;

      let s: InfrastructureScene | null = null;
      let cv: HTMLCanvasElement | null = null;
      let layout = survey();
      let route = plan(layout);
      let raf = 0;
      let settle = 0;

      const stills = Array.from(el.querySelectorAll<HTMLElement>('[data-still]'));
      const reliefs = document.querySelectorAll<HTMLElement>('[data-mount="relief"]');
      let square = '';
      let shown = '';
      const apply = () => {
        raf = 0;
        const v = route(window.scrollY, !motionAllowed());
        const light = v.light.toFixed(2);
        if (light !== shown) el.style.setProperty('--light', (shown = light));
        // Labels that sit on the structure show once it has squared up to them.
        const next = Math.min(1, Math.max(0, 1.6 - Math.abs(v.az) * 14)).toFixed(2);
        if (next !== square) {
          square = next;
          reliefs.forEach((n) => n.style.setProperty('--square', next));
        }
        if (!s) {
          // Stills: each belongs to a section, and cross-fades near its boundary.
          const at = window.scrollY + layout.vh * 0.5;
          const tops = PLACES.map((id) => layout.sections.find((x) => x.id === id)?.top ?? 0);
          stills.forEach((n, i) => {
            const enter = i ? (at - tops[i]) / (layout.vh * 0.5) + 0.5 : 1;
            n.style.opacity = String(Math.min(1, Math.max(0, enter)));
          });
        } else if (!motionAllowed()) s.still();
      };
      const schedule = () => {
        if (!raf) raf = requestAnimationFrame(apply);
      };
      const remeasure = () => {
        window.clearTimeout(settle);
        settle = window.setTimeout(() => {
          const next = survey();
          if (JSON.stringify(next) === JSON.stringify(layout)) return;
          layout = next;
          route = plan(layout);
          s?.rebuild(layout);
          schedule();
        }, 180);
      };
      const sync = () => {
        schedule();
        if (!s) return;
        if (motionAllowed() && !document.hidden) s.start();
        else s.still();
      };
      const onPointer = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || !motionAllowed()) return;
        s?.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1, 0);
      };
      const onResize = () => {
        s?.resize();
        remeasure();
      };

      const size = new ResizeObserver(remeasure);
      size.observe(document.body);
      apply();
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', onResize);
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('visibilitychange', sync);
      const offMotion = onMotionChange(sync);

      const unmountLive = () => {
        s?.destroy();
        s = null;
        cv?.remove();
        cv = null;
        delete el.dataset.state;
      };
      dispose = () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(settle);
        size.disconnect();
        offMotion();
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('visibilitychange', sync);
        reliefs.forEach((n) => n.style.removeProperty('--square'));
        unmountLive();
      };

      if (!root.classList.contains('gl')) return;
      const { createInfrastructureScene } = await import('@/lib/infrastructure/scene');
      await document.fonts.ready;
      if (mine !== epoch) return;
      layout = survey();
      route = plan(layout);
      const canvas = document.createElement('canvas');
      cv = canvas;
      cv.className = styles.canvas;
      host.appendChild(cv);
      s = createInfrastructureScene(
        cv,
        {
          preserve: capture,
          onFirstFrame: () => (el.dataset.state = 'ready'),
          // Falls back to the stills, which sit under the canvas.
          onLost: () => {
            root.classList.remove('gl');
            unmountLive();
            schedule();
          },
        },
        {
          layout,
          // Called as each frame is drawn: put the canvas over the window (with a margin
          // above and below) and say which slice of the page it covers. Between frames
          // the browser scrolls it with the text, so the two can never slip apart.
          view: (live) => {
            const y = window.scrollY;
            const height = canvas.clientHeight;
            const top = Math.max(0, Math.min(el.clientHeight - height, y - (height - layout.vh) / 2));
            canvas.style.transform = `translate3d(0, ${top}px, 0)`;
            return { ...route(y, !live && !capture), offset: top - y };
          },
        },
      );
      if (!s) {
        root.classList.remove('gl');
        unmountLive();
        return schedule();
      }
      if (capture) Object.assign(window, { __sculpture: s, __layout: layout });
      s.still();
      sync();
    };

    const stop = () => {
      epoch++;
      dispose?.();
      dispose = null;
    };
    const set = (dark: boolean) => {
      stop();
      if (dark) run();
    };
    const offTheme = onThemeChange((id) => set(id === 'dark'));
    set(getTheme() === 'dark');

    return () => {
      offTheme();
      stop();
    };
  }, []);

  return (
    <div ref={box} className={styles.environment} aria-hidden="true" data-environment>
      <div className={styles.stills}>
        {STILLS.map((name) => (
          <span key={name} className={styles.still} data-still={name} />
        ))}
      </div>
      <div ref={slot} />
    </div>
  );
}
