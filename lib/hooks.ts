'use client';

import { useSyncExternalStore } from 'react';
import { motionAllowed, onMotionChange } from './motion';
import { getTheme, onThemeChange, type ThemeId } from './themes';

/*
 * The theme and the motion setting live on <html> (set before first paint by the
 * boot script), not in React. These hooks read them as external stores: the
 * server render and hydration use the fallback, then the real value follows,
 * so there is never a hydration mismatch.
 */

/** The active theme, or null during server render and hydration. */
export function useTheme(): ThemeId | null {
  return useSyncExternalStore(onThemeChange, getTheme, () => null);
}

/** Whether motion is allowed (true during server render and hydration). */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(onMotionChange, motionAllowed, () => true);
}

/** Whether <html> carries a class, kept in step as it changes. */
export function useRootClass(name: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      return () => mo.disconnect();
    },
    () => document.documentElement.classList.contains(name),
    () => false,
  );
}
