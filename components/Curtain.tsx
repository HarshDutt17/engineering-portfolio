'use client';

import { useEffect } from 'react';
import { openCurtain } from '@/lib/curtain';
import { useTheme } from '@/lib/hooks';
import { site } from '@/content/portfolio';
import { THEMES } from '@/lib/themes';
import styles from './Curtain.module.css';

/** The loading cover between themes and on first load (see lib/curtain). CSS decides if it shows. */
export function Curtain() {
  const theme = useTheme();
  useEffect(() => {
    openCurtain();
  }, []);

  return (
    <>
      <div className={styles.curtain} aria-hidden="true">
        <div className={styles.mark}>
          <svg viewBox="0 0 120 120" className={styles.ring}>
            <circle cx="60" cy="60" r="54" pathLength="300" />
            <circle cx="60" cy="60" r="46" pathLength="300" />
          </svg>
          <span className={styles.letter}>{site.givenName[0]}</span>
        </div>
        <p className={styles.names}>
          {THEMES.map((t) => (
            <span key={t.id} data-name={t.id}>
              {t.label}
            </span>
          ))}
        </p>
      </div>
      <p className="sr-only" role="status">
        {theme ? `${THEMES.find((t) => t.id === theme)?.label} theme` : ''}
      </p>
    </>
  );
}
