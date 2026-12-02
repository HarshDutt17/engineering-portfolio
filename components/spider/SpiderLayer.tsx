'use client';

import { lazy, Suspense } from 'react';
import { useMotionAllowed, useTheme } from '@/lib/hooks';

// The scene (characters, swing engine, GSAP) is a separate chunk, fetched only
// when Spider-Verse is the active theme.
const SpiderScene = lazy(() => import('./SpiderScene'));

/**
 * Mounts the Spider-Verse scene while html[data-theme='spider'] is set, and
 * unmounts it (killing its triggers and listeners) as soon as it isn't.
 * Remounts on a change of motion preference so the swings start or stop cleanly.
 */
export function SpiderLayer() {
  const on = useTheme() === 'spider';
  const motion = useMotionAllowed();

  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <SpiderScene key={motion ? 'motion' : 'still'} />
    </Suspense>
  );
}
