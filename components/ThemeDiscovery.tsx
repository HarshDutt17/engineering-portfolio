'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CornerWeb } from './spider/Figures';
import { SKY_NEAR } from './gotham/skyline';
import styles from './ThemeDiscovery.module.css';

type Theme = 'light' | 'dark' | 'rose' | 'gotham' | 'spider';

const THEMES: { id: Theme; label: string; tagline: string }[] = [
  { id: 'light', label: 'Gallery', tagline: 'Warm ivory and espresso. The original editorial edition.' },
  { id: 'dark', label: 'Dark', tagline: 'Cinematic charcoal and warm type, for after hours.' },
  { id: 'rose', label: 'Rose Riot', tagline: 'Punk editorial scrapbook: hot pink, tape and stickers.' },
  { id: 'gotham', label: 'Gotham Noir', tagline: 'Midnight noir: case files, blueprints and bats.' },
  { id: 'spider', label: 'Spider-Verse', tagline: 'A comic-book city with a web-slinger overhead.' },
];

/**
 * First-visit theme discovery: "Choose your universe."
 *
 * Whether it opens is decided before first paint by the boot script in
 * layout.tsx (html.discover is set when no theme has been chosen yet), so the
 * markup is always server-rendered and simply shown or hidden by CSS: no flash,
 * no hydration mismatch. Choosing a theme saves it (localStorage "theme", the
 * same key the header switcher uses), applies it at once, and fades into the
 * page. The header switcher's "Explore themes" reopens it.
 *
 * Previews are drawn from each theme's own tokens and type, with the
 * sculpture's real poster images (small WebPs, loaded only when this opens).
 */
export function ThemeDiscovery() {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<Theme | null>(null);
  const reopened = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('discover')) setOpen(true);
    const onOpen = () => {
      reopened.current = true;
      root.classList.add('discover');
      setOpen(true);
    };
    window.addEventListener('themediscover', onOpen);
    return () => window.removeEventListener('themediscover', onOpen);
  }, []);

  const finish = useCallback((id: Theme | null) => {
    const root = document.documentElement;
    if (id) {
      root.dataset.theme = id;
      try {
        localStorage.setItem('theme', id);
      } catch {
        /* storage unavailable: the choice still applies to this page */
      }
    }
    const done = () => {
      // Give the page back at once (the effect's cleanup also does this, a frame later).
      [document.querySelector('header'), document.getElementById('main')].forEach((el) => el?.removeAttribute('inert'));
      root.classList.remove('discover');
      setOpen(false);
      setLeaving(null);
      document.getElementById('main')?.focus({ preventScroll: true });
    };
    if (root.classList.contains('motion')) {
      setLeaving(id ?? (root.dataset.theme as Theme));
      window.setTimeout(done, 750);
    } else done();
  }, []);

  // While open: the page behind is inert, focus starts on the current theme,
  // Escape leaves (keeping the current theme, Gallery on a first visit).
  useEffect(() => {
    if (!open) return;
    const behind = [document.querySelector('header'), document.getElementById('main')].filter(Boolean) as HTMLElement[];
    behind.forEach((el) => el.setAttribute('inert', ''));
    const current = document.documentElement.dataset.theme;
    const t = window.setTimeout(() => {
      box.current?.querySelector<HTMLButtonElement>(`button[data-t="${current}"]`)?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish((document.documentElement.dataset.theme as Theme) ?? 'light');
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      behind.forEach((el) => el.removeAttribute('inert'));
      document.removeEventListener('keydown', onKey);
    };
  }, [open, finish]);

  // Arrow keys move between cards (Tab works too).
  const onCardsKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const cards = Array.from(box.current?.querySelectorAll<HTMLButtonElement>('button[data-t]') ?? []);
    const i = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    cards[(i + step + cards.length) % cards.length]?.focus();
  };

  return (
    <div
      ref={box}
      className={styles.discovery}
      role="dialog"
      aria-modal="true"
      aria-labelledby="td-title"
      aria-describedby="td-desc"
      data-open={open ? '' : undefined}
      data-leaving={leaving ?? undefined}
    >
      <div className={styles.inner}>
        <header className={styles.head}>
          <p className={styles.kicker}>Harsh Dutt · Software engineer</p>
          <h2 id="td-title" className={styles.title}>
            Choose your <em>universe.</em>
          </h2>
          <p id="td-desc" className={styles.sub}>
            One engineer. Five ways to explore.
          </p>
        </header>

        <ul className={styles.cards} onKeyDown={onCardsKey}>
          {THEMES.map((t, i) => (
            <li key={t.id} style={{ ['--i' as string]: i }}>
              <button
                type="button"
                className={styles.card}
                data-t={t.id}
                data-chosen={leaving === t.id ? '' : undefined}
                onClick={() => finish(t.id)}
                aria-describedby={`td-tag-${t.id}`}
              >
                <span className={styles.preview} aria-hidden="true">
                  <Preview id={t.id} load={open} />
                </span>
                <span className={styles.meta}>
                  <span className={styles.no}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.name}>{t.label}</span>
                  <span className={styles.tag} id={`td-tag-${t.id}`}>
                    {t.tagline}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <footer className={styles.foot}>
          <button type="button" className={styles.skip} onClick={() => finish(reopened.current ? null : 'light')}>
            {reopened.current ? 'Back to the portfolio' : 'Enter in Gallery'} <span aria-hidden="true">→</span>
          </button>
          <p className={styles.note}>You can change it any time from the theme menu in the header.</p>
        </footer>
      </div>
    </div>
  );
}

/** A small cover for each theme: its paper, its type, its sculpture, one motif. */
function Preview({ id, load }: { id: Theme; load: boolean }) {
  return (
    <span className={styles.cover} data-t={id}>
      {id === 'rose' && <span className={styles.halftone} />}
      {id === 'gotham' && (
        <>
          <span className={styles.moon} />
          <svg className={styles.sky} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
            <path d={SKY_NEAR} />
          </svg>
        </>
      )}
      {id === 'spider' && (
        <span className={styles.web}>
          <CornerWeb size={160} spokes={6} rings={5} />
        </span>
      )}
      {load && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.sculpture}
          src={`/images/sculpture/interlock-${id}-520.webp`}
          alt=""
          width={260}
          height={260}
          loading="lazy"
          decoding="async"
        />
      )}
      <span className={styles.mini}>
        <span>Harsh</span>
        <span className={styles.miniIndent}>
          Dutt<span className={styles.miniStop}>.</span>
        </span>
      </span>
      {id === 'rose' && <span className={styles.sticker}>✶ hi!</span>}
    </span>
  );
}
