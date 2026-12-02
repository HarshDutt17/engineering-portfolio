'use client';

import { useEffect, useRef } from 'react';
import { motionAllowed } from '@/lib/motion';
import { getTheme } from '@/lib/themes';
import styles from './HeroStickers.module.css';

/**
 * Rose Riot only: the scrapbook dressing around the hero portrait. Washi tape,
 * a paper layer behind, a handwritten note and three small stickers that drift
 * a few pixels against the pointer (each at its own depth). Decorative, kept to
 * the portrait's margins so it never covers the name or the headline.
 * Still when motion is paused or reduced, and does nothing in other themes.
 */
export function HeroStickers() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const live = () => getTheme() === 'rose' && motionAllowed();
    const paint = () => {
      raf = 0;
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !live()) return;
      x = e.clientX / window.innerWidth - 0.5;
      y = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={box} className={`riot-only ${styles.layer}`} aria-hidden="true">
      <span className={styles.paper} />
      <span className={`${styles.tape} ${styles.tapeA}`} />
      <span className={`${styles.tape} ${styles.tapeB}`} />
      <span className={styles.note}>
        Mehrauli, after dark
        <svg viewBox="0 0 60 30" className={styles.arrow}>
          <path d="M4 4 C 22 4, 36 12, 42 26 M 42 26 L 34 22 M 42 26 L 45 17" />
        </svg>
      </span>
      <span className={`${styles.sticker} ${styles.star}`} style={{ ['--d' as string]: 18 }}>
        <svg viewBox="0 0 40 40">
          <path d="M20 2 L25 14 L38 15 L28 24 L31 37 L20 30 L9 37 L12 24 L2 15 L15 14 Z" />
        </svg>
      </span>
      <span className={`${styles.sticker} ${styles.smile}`} style={{ ['--d' as string]: -26 }}>
        <svg viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="17" />
          <circle cx="14" cy="16" r="2.2" className={styles.ink} />
          <circle cx="26" cy="16" r="2.2" className={styles.ink} />
          <path d="M12 23 Q 20 31 28 23" className={styles.inkLine} />
        </svg>
      </span>
      <span className={`${styles.sticker} ${styles.hi}`} style={{ ['--d' as string]: 12 }}>
        hi!
      </span>
    </div>
  );
}
