'use client';

import { useEffect, useRef, useState } from 'react';
import { navLinks, site } from '@/content/site';
import styles from './Nav.module.css';

export function Nav() {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [motion, setMotion] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // Which chapter is being read: the section crossing a line just above the middle
  // of the viewport. On a case-study page, Work stays marked.
  useEffect(() => {
    if (location.pathname.startsWith('/work/')) {
      setActive('work');
      return;
    }
    if (location.pathname !== '/') return;
    const ids = navLinks.map((l) => l.id);
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id);
          else seen.delete(e.target.id);
        }
        setActive(ids.find((id) => seen.has(id)) ?? null);
      },
      { rootMargin: '-42% 0px -57% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // Slide one hairline under the active link instead of toggling separate underlines.
  useEffect(() => {
    const place = () => {
      const a = active ? list.current?.querySelector<HTMLAnchorElement>(`a[href="/#${active}"]`) : null;
      setMark(a ? { x: a.offsetLeft, w: a.offsetWidth } : null);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  useEffect(() => {
    setMotion(document.documentElement.dataset.motion !== 'off');
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        setHidden(y > 240 && y > last + 2);
        if (y < last - 2) setHidden(false);
        last = y;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Follow the OS theme live, unless the visitor has picked one here.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (e: MediaQueryListEvent) => {
      if (localStorage.getItem('theme')) return;
      document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
    };
    mq.addEventListener('change', onScheme);

    return () => {
      window.removeEventListener('scroll', onScroll);
      mq.removeEventListener('change', onScheme);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const toggleMotion = () => {
    const root = document.documentElement;
    const next = !motion;
    setMotion(next);
    if (next) {
      root.classList.add('motion');
      delete root.dataset.motion;
      localStorage.removeItem('motion');
    } else {
      root.classList.remove('motion');
      root.dataset.motion = 'off';
      localStorage.setItem('motion', 'off');
    }
    window.dispatchEvent(new CustomEvent('motionchange', { detail: next }));
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    const os = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    // Store only a deliberate override; matching the OS again returns control to it.
    if (next === os) localStorage.removeItem('theme');
    else localStorage.setItem('theme', next);
  };

  return (
    <header
      className={styles.bar}
      data-hidden={hidden && !open ? '' : undefined}
      data-scrolled={scrolled ? '' : undefined}
    >
      <nav className={`wrap ${styles.inner}`} aria-label="Primary">
        <a href="/" className={styles.brand}>
          <span className={styles.mark}>H</span>
          <span className={styles.brandName}>{site.name}</span>
        </a>

        <div className={styles.right}>
          <div className={styles.panel} id="primary-menu" data-open={open ? '' : undefined}>
            <ul className={styles.links} ref={list}>
              {navLinks.map((l, i) => (
                <li key={l.id} style={{ ['--i' as string]: i }}>
                  <a
                    href={`/#${l.id}`}
                    onClick={() => setOpen(false)}
                    aria-current={active === l.id ? 'location' : undefined}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li
                className={styles.activeMark}
                aria-hidden="true"
                data-on={mark ? '' : undefined}
                style={mark ? { ['--x' as string]: `${mark.x}px`, ['--w' as string]: mark.w } : undefined}
              />
            </ul>
            <div className={styles.prefs}>
              <button type="button" className={styles.pref} onClick={toggleTheme}>
                <span className={styles.themeIcon} aria-hidden="true" />
                {/* Label is chosen by CSS from html[data-theme], so it is right before hydration. */}
                <span className={styles.toDark}>Dark</span>
                <span className={styles.toLight}>Light</span>
                <span className="sr-only"> theme</span>
              </button>
              <button type="button" className={styles.pref} aria-pressed={!motion} onClick={toggleMotion}>
                <span className={styles.motionDot} aria-hidden="true" data-off={!motion ? '' : undefined} />
                {motion ? 'Pause motion' : 'Motion paused'}
              </button>
            </div>
          </div>
          <button
            ref={menuButton}
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls="primary-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </nav>
    </header>
  );
}
