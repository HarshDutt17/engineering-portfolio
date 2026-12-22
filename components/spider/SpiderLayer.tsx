'use client';

import { usePathname } from 'next/navigation';
import { lazy, Suspense } from 'react';
import { useTheme } from '@/lib/hooks';

// The drawings and their renderer are a separate chunk, fetched only when
// Spider-Verse is the active theme.
const SpiderScene = lazy(() => import('./SpiderScene'));

/** Mounts Spider-Verse's scene while that theme is set, and takes it down as soon as it isn't. */
export function SpiderLayer() {
  const on = useTheme() === 'spider';
  const pathname = usePathname();

  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <SpiderScene key={pathname} />
    </Suspense>
  );
}
