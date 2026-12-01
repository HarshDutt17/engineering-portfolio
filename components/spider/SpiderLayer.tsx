'use client';

import { lazy, Suspense, useEffect, useState } from 'react';

// The scene (characters, swing engine, GSAP) is a separate chunk, fetched only
// when Spider-Verse is the active theme.
const SpiderScene = lazy(() => import('./SpiderScene'));

/**
 * Mounts the Spider-Verse scene while html[data-theme='spider'] is set, and
 * unmounts it (killing its triggers and listeners) as soon as it isn't.
 * Remounts on a change of motion preference so the swings start or stop cleanly.
 */
export function SpiderLayer() {
  const [on, setOn] = useState(false);
  const [gen, setGen] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    const check = () => setOn(root.dataset.theme === 'spider');
    check();
    const mo = new MutationObserver(check);
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const onMotion = () => setGen((g) => g + 1);
    window.addEventListener('motionchange', onMotion);
    return () => {
      mo.disconnect();
      window.removeEventListener('motionchange', onMotion);
    };
  }, []);

  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <SpiderScene key={gen} />
    </Suspense>
  );
}
