'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * One observer for the whole page:
 *  - [data-reveal] elements get .is-in once they enter the viewport.
 *  - [data-tone="night"] sections switch the root tone when they cross the
 *    middle of the viewport, so the background shifts like a film cut, not a slide.
 */
export function MotionController() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            reveal.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
    );
    document.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el));

    const active = new Set<Element>();
    const tone = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) active.add(e.target);
          else active.delete(e.target);
        }
        root.dataset.tone = active.size > 0 ? 'night' : 'day';
      },
      { rootMargin: '-48% 0px -48% 0px', threshold: 0 },
    );
    document.querySelectorAll('[data-tone="night"]').forEach((el) => tone.observe(el));

    return () => {
      reveal.disconnect();
      tone.disconnect();
      delete root.dataset.tone;
    };
  }, [pathname]);

  return null;
}
