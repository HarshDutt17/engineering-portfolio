'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import styles from './ThemeSwitcher.module.css';

type Theme = 'light' | 'dark' | 'rose' | 'gotham' | 'spider';

const THEMES: { id: Theme; label: string; note: string }[] = [
  { id: 'light', label: 'Gallery', note: 'Warm ivory, espresso and muted olive' },
  { id: 'dark', label: 'Dark', note: 'Cinematic charcoal, warm typography' },
  { id: 'rose', label: 'Rose Riot', note: 'Punk editorial: hot pink, blush, berry' },
  { id: 'gotham', label: 'Gotham Noir', note: 'Midnight noir: graphite, steel, gold' },
  { id: 'spider', label: 'Spider-Verse', note: 'Comic-book city: navy, red, electric blue' },
];

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark' || v === 'rose' || v === 'gotham' || v === 'spider';

/**
 * The theme switcher in the header: a compact button showing the current theme,
 * opening a small floating menu of the three.
 *
 * The theme itself is html[data-theme], set before first paint by the boot script
 * in layout.tsx. Everything visible here that depends on it (the button's name and
 * swatch, the check mark) is drawn by CSS from that attribute, so it is right
 * before hydration; React state only carries aria-checked and focus.
 *
 * Persistence: every pick is stored (localStorage "theme"); a stored choice is
 * also what tells the boot script this isn't a first visit (see ThemeDiscovery).
 */
export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    const root = document.documentElement;
    setTheme(isTheme(root.dataset.theme) ? root.dataset.theme : 'light');
    // Stay in step with changes made elsewhere (the discovery screen).
    const sync = new MutationObserver(() => setTheme(isTheme(root.dataset.theme) ? root.dataset.theme : 'light'));
    sync.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    // Follow the OS theme live, unless the visitor has picked one (or a ?theme= link set it).
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (e: MediaQueryListEvent) => {
      if (localStorage.getItem('theme') || new URLSearchParams(location.search).has('theme')) return;
      const next = e.matches ? 'dark' : 'light';
      root.dataset.theme = next;
      setTheme(next);
    };
    mq.addEventListener('change', onScheme);
    return () => {
      mq.removeEventListener('change', onScheme);
      sync.disconnect();
    };
  }, []);

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]') ?? []);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  // While open: outside press, Escape, Tab away or scrolling the page closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Don't also close the mobile menu around us.
        e.stopImmediatePropagation();
        close(true);
      }
    };
    const y = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - y) > 80) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open, close]);

  const openMenu = (focus: 'current' | 'first' | 'last' = 'current') => {
    setOpen(true);
    // Focus once the menu is no longer inert.
    requestAnimationFrame(() => {
      const list = items();
      const at = focus === 'first' ? 0 : focus === 'last' ? list.length - 1 : Math.max(0, list.findIndex((b) => b.dataset.opt === theme));
      list[at]?.focus();
    });
  };

  const pick = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage unavailable: the choice still applies to this page */
    }
    close(true);
  };

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu('current');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu('last');
    }
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (e.key === 'ArrowDown') next = (at + 1) % list.length;
    else if (e.key === 'ArrowUp') next = (at - 1 + list.length) % list.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = list.length - 1;
    else if (e.key === 'Tab') return close(false);
    if (next < 0) return;
    e.preventDefault();
    list[next]?.focus();
  };

  return (
    <div ref={box} className={styles.switcher} data-open={open ? '' : undefined}>
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onButtonKey}
      >
        <span className={styles.icon} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="sr-only">Theme: </span>
        <span className={styles.current}>
          {THEMES.map((t) => (
            <span key={t.id} data-name={t.id}>
              {t.label}
            </span>
          ))}
        </span>
        <span className={styles.chevron} aria-hidden="true" />
      </button>

      <div
        ref={menu}
        id={menuId}
        role="menu"
        aria-label="Theme"
        className={styles.menu}
        onKeyDown={onMenuKey}
        // Hidden from assistive tech and the tab order while closed.
        inert={!open}
      >
        <p className={styles.heading} aria-hidden="true">
          Edition
        </p>
        {THEMES.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="menuitemradio"
            aria-checked={theme === t.id}
            tabIndex={-1}
            className={styles.item}
            data-opt={t.id}
            style={{ ['--i' as string]: i }}
            onClick={() => pick(t.id)}
          >
            <span className={styles.preview} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className={styles.text}>
              <span className={styles.name}>{t.label}</span>
              <span className={styles.note}>{t.note}</span>
            </span>
            <svg className={styles.check} viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          </button>
        ))}
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          className={styles.explore}
          onClick={() => {
            close(false);
            window.dispatchEvent(new Event('themediscover'));
          }}
        >
          Explore themes <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
