/**
 * The themes: one list, used by the boot script, the header switcher, the
 * discovery screen, the sculpture and the theme-specific scenes.
 *
 * The active theme is html[data-theme], set before first paint by the boot
 * script (lib/boot.ts). A visitor's choice is saved in localStorage under
 * THEME_KEY; a ?theme= link applies a theme for that page view only.
 */

export const THEMES = [
  {
    id: 'light',
    label: 'Gallery',
    note: 'Warm ivory, espresso and muted olive',
    tagline: 'Warm ivory and espresso. The original editorial edition.',
  },
  {
    id: 'dark',
    label: 'Dark',
    note: 'Cinematic charcoal, warm typography',
    tagline: 'Cinematic charcoal and warm type, for after hours.',
  },
  {
    id: 'rose',
    label: 'Rose Riot',
    note: 'Punk editorial: hot pink, blush, berry',
    tagline: 'Punk editorial scrapbook: hot pink, tape and stickers.',
  },
  {
    id: 'gotham',
    label: 'Gotham Noir',
    note: 'Midnight noir: graphite, steel, gold',
    tagline: 'Midnight noir: case files, blueprints and bats.',
  },
  {
    id: 'spider',
    label: 'Spider-Verse',
    note: 'Comic-book city: navy, red, electric blue',
    tagline: 'A comic-book city with a web-slinger overhead.',
  },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);
export const DEFAULT_THEME: ThemeId = 'light';
export const THEME_KEY = 'theme';

export const isThemeId = (v: unknown): v is ThemeId => THEME_IDS.includes(v as ThemeId);

/** The active theme (falls back to Gallery if the attribute is ever missing). */
export function getTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return isThemeId(t) ? t : DEFAULT_THEME;
}

/** Apply a theme now and remember it for future visits. */
export function setTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(THEME_KEY, id);
  } catch {
    /* storage unavailable: the choice still applies to this page */
  }
}

/** Call `cb` whenever the active theme changes. Returns an unsubscribe function. */
export function onThemeChange(cb: (id: ThemeId) => void) {
  const mo = new MutationObserver(() => cb(getTheme()));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
