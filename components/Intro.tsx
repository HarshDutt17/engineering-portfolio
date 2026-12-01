import { links, site } from '@/content/site';
import styles from './Intro.module.css';

/** The practical part of the landing: who, what, and the two things a recruiter wants. */
export function Intro() {
  const social = links.filter((l) => l.label === 'LinkedIn' || l.label === 'GitHub');

  return (
    <section className={`wrap ${styles.band}`} aria-label="Introduction">
      <p className={styles.lede} data-reveal>
        Software engineer at {site.company}. I work across backend engineering, distributed systems and platform
        architecture, turning complex problems into dependable software.
      </p>

      <div className={styles.side} data-reveal style={{ ['--i' as string]: 1 }}>
        <div className={styles.actions}>
          <a href="#work" className={styles.primary} data-magnetic data-web-target>
            Explore selected work <span aria-hidden="true">→</span>
          </a>
          <a href={site.resume} download="Harsh-Dutt-Resume.pdf" className={styles.secondary} data-magnetic>
            Download résumé <span aria-hidden="true">↓</span>
            <span className="sr-only"> (PDF)</span>
          </a>
        </div>

        <p className={styles.available}>
          <span className={styles.dot} aria-hidden="true" />
          {site.availability}
        </p>

        <ul className={styles.reach} aria-label="Contact">
          <li>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </li>
          {social.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
