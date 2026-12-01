'use client';

import { useEffect, useRef } from 'react';
import type { Sculpture as SculptureApi, SculptureTheme } from '@/lib/sculpture';
import styles from './Sculpture.module.css';

/**
 * The hero sculpture. Everyone first gets a still image (the poster). On desktops
 * that can afford it (html.gl, decided before paint) the WebGL scene is loaded
 * once the page is idle and fades in over it:
 *  - renders only while on screen and the tab is visible
 *  - with motion paused or reduced it draws one resting frame and stops
 *  - falls back to the poster if WebGL fails or the context is lost
 */
export function Sculpture({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = box.current;
    const inner = body.current;
    const cv = canvas.current;
    if (!el || !inner || !cv) return;
    const hero = el.closest('section') ?? el;

    let s: SculptureApi | null = null;
    let visible = false;
    let disposed = false;
    let raf = 0;
    let rect = el.getBoundingClientRect();
    const motionOn = () => root.classList.contains('motion');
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

    const fallback = () => {
      s?.destroy();
      s = null;
      root.classList.remove('gl');
      delete el.dataset.state;
    };

    const sync = () => {
      if (!s) return;
      if (visible && motionOn() && !document.hidden) s.start();
      else if (!motionOn()) s.still();
      else s.stop();
    };

    const onPointer = (e: PointerEvent) => {
      if (!s || e.pointerType !== 'mouse' || !motionOn()) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const near = 1 - Math.min(1, Math.hypot(dx, dy) / (rect.width * 1.1));
      s.pointer(dx / (window.innerWidth / 2), dy / (window.innerHeight / 2), near);
    };

    const mode = (): SculptureTheme => {
      const t = root.dataset.theme;
      return t === 'dark' || t === 'rose' || t === 'gotham' || t === 'spider' ? t : 'light';
    };
    const onTheme = new MutationObserver(() => s?.theme(mode()));
    onTheme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    const resize = new ResizeObserver(() => {
      rect = el.getBoundingClientRect();
      s?.resize();
    });

    let loading = false;
    const load = async () => {
      if (loading) return;
      loading = true;
      const { createSculpture } = await import('@/lib/sculpture');
      if (disposed) return;
      s = createSculpture(cv, {
        theme: mode(),
        preserve: capture,
        onFirstFrame: () => (el.dataset.state = 'ready'),
        onLost: fallback,
      });
      if (!s) return fallback();
      resize.observe(cv);
      if (capture) (window as unknown as { __sculpture: SculptureApi }).__sculpture = s;
      s.still();
      sync();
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
    if (capture) load();
    else if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('motionchange', sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      disposed = true;
      io.disconnect();
      resize.disconnect();
      onTheme.disconnect();
      window.cancelIdleCallback?.(idle);
      window.removeEventListener('load', schedule);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('motionchange', sync);
      document.removeEventListener('visibilitychange', sync);
      cancelAnimationFrame(raf);
      s?.destroy();
    };
  }, []);

  return (
    <div ref={box} className={`${styles.sculpture} ${className ?? ''}`} aria-hidden="true" data-sculpture>
      <div ref={body} className={styles.body}>
        <span className={styles.shadow} />
        <span className={styles.poster} />
        <canvas ref={canvas} className={styles.canvas} />
      </div>
    </div>
  );
}
