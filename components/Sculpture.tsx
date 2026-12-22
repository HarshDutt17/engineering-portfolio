'use client';

import { useEffect, useRef } from 'react';
import { motionAllowed, onMotionChange } from '@/lib/motion';
import type { createSculpture, Sculpture as SculptureApi } from '@/lib/sculpture';
import { getTheme, onThemeChange, type ThemeId } from '@/lib/themes';
import styles from './Sculpture.module.css';

type SceneFactory = (canvas: HTMLCanvasElement, options: Parameters<typeof createSculpture>[1]) => SculptureApi | null;

/**
 * The hero sculpture. Everyone first gets a still image (the poster). On desktops
 * that can afford it (html.gl, decided before paint) the WebGL scene is loaded
 * once the page is idle and fades in over it. Gallery (the hanging kinetic
 * sculpture), Gotham Noir (the city) and Spider-Verse (a comic New York that fills the
 * whole hero) have three.js scenes of their own; Dark shows none here (see Environment);
 * Rose keeps the original "Interlock" (plain WebGL2). Each is loaded only when its theme is active, and switching disposes one before the next.
 *
 *  - renders only while on screen and the tab is visible
 *  - with motion paused or reduced it draws one resting frame and stops
 *  - falls back to the poster if WebGL fails or the context is lost
 */
export function Sculpture({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = box.current;
    const inner = body.current;
    const host = slot.current;
    if (!el || !inner || !host) return;
    const hero = el.closest('section') ?? el;

    let s: SculptureApi | null = null;
    let cv: HTMLCanvasElement | null = null;
    let kind: ThemeId | 'interlock' | null = null;
    let epoch = 0;
    let visible = false;
    let disposed = false;
    let raf = 0;
    let rect = el.getBoundingClientRect();
    const capture = process.env.NODE_ENV !== 'production' && new URLSearchParams(location.search).has('capture');

    // Scroll: the object turns and drifts up out of the composition as the hero leaves.
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        rect = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.clientHeight)));
        inner.style.setProperty('--sp', p.toFixed(4));
        s?.scroll(p);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!root.classList.contains('gl')) {
      return () => {
        window.removeEventListener('scroll', onScroll);
        cancelAnimationFrame(raf);
      };
    }

    const unmount = () => {
      epoch++;
      s?.destroy();
      s = null;
      kind = null;
      cv?.remove();
      cv = null;
      delete el.dataset.state;
    };

    const fallback = () => {
      unmount();
      root.classList.remove('gl');
    };

    const sync = () => {
      if (!s) return;
      if (visible && motionAllowed() && !document.hidden) s.start();
      else if (!motionAllowed()) s.still();
      else s.stop();
    };

    const onPointer = (e: PointerEvent) => {
      if (!s || e.pointerType !== 'mouse' || !motionAllowed()) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const near = 1 - Math.min(1, Math.hypot(dx, dy) / (rect.width * 1.1));
      s.pointer(dx / (window.innerWidth / 2), dy / (window.innerHeight / 2), near);
      // Position within the canvas itself (y up), for scenes whose parts respond to the cursor.
      const nx = (dx / rect.width) * 2;
      const ny = (-dy / rect.height) * 2;
      s.aim?.(Math.abs(nx) <= 1.15 && Math.abs(ny) <= 1.15 ? nx : null, Math.abs(nx) <= 1.15 && Math.abs(ny) <= 1.15 ? ny : null);
    };

    // Themes with a three.js scene of their own; the rest share "Interlock". Each
    // import() is its own chunk, fetched only when that theme is active.
    const scenes: Partial<Record<ThemeId, () => Promise<SceneFactory>>> = {
      light: () => import('@/lib/gallery/scene').then((m) => m.createGallerySculpture),
      gotham: () => import('@/lib/gotham/scene').then((m) => m.createGothamSculpture),
      spider: () => import('@/lib/spider/scene').then((m) => m.createSpiderSculpture),
    };
    const interlock = () => import('@/lib/sculpture').then((m) => m.createSculpture);
    const kindFor = (id: ThemeId) => (scenes[id] ? id : 'interlock');

    const resize = new ResizeObserver(() => {
      rect = el.getBoundingClientRect();
      s?.resize();
    });

    let started = false;
    const mount = async (id: ThemeId) => {
      // Dark has no hero object: its environment (components/Environment) is the page.
      if (id === 'dark') return unmount();
      const want = kindFor(id);
      // Same scene, another theme: only its colours change.
      if (kind === want) return s?.theme(id);
      unmount();
      const mine = epoch;
      kind = want;
      const create = await (scenes[id] ?? interlock)();
      if (disposed || mine !== epoch) return;
      cv = document.createElement('canvas');
      cv.className = styles.canvas;
      host.appendChild(cv);
      const options = {
        theme: id,
        preserve: capture,
        onFirstFrame: () => (el.dataset.state = 'ready'),
        onLost: fallback,
      };
      s = create(cv, options);
      if (!s) return fallback();
      resize.observe(cv);
      if (capture) (window as unknown as { __sculpture: SculptureApi }).__sculpture = s;
      s.still();
      sync();
    };

    const offTheme = onThemeChange((id) => {
      if (started) mount(id);
    });

    const load = () => {
      if (started) return;
      started = true;
      mount(getTheme());
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: '80px' },
    );
    io.observe(el);

    // Load after the page has finished loading and gone idle, so it never competes
    // with the hero text or the portrait.
    let idle = 0;
    const schedule = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idle = ric(() => load(), { timeout: 1500 });
    };
    // Behind the curtain there is nothing to compete with: load straight away.
    if (capture || root.dataset.curtain) load();
    else if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    window.addEventListener('pointermove', onPointer, { passive: true });
    const offMotion = onMotionChange(sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      disposed = true;
      io.disconnect();
      resize.disconnect();
      offTheme();
      window.cancelIdleCallback?.(idle);
      window.removeEventListener('load', schedule);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
      offMotion();
      document.removeEventListener('visibilitychange', sync);
      cancelAnimationFrame(raf);
      unmount();
    };
  }, []);

  return (
    <div ref={box} className={`${styles.sculpture} ${className ?? ''}`} aria-hidden="true" data-sculpture>
      <div ref={body} className={styles.body}>
        <span className={styles.shadow} />
        <span className={styles.poster} />
        <div ref={slot} className={styles.slot} />
      </div>
    </div>
  );
}
