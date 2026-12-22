import { chapterNo, links, sections, site, vscodeEdition } from '@/content/portfolio';
import { CopyEmail } from './CopyEmail';
import { FinaleScene } from './crew/Scenes';
import { Em } from './Em';
import { Lines } from './Lines';
import { LocalClock } from './LocalClock';
import { Plate } from './spider/Plate';
import styles from './Contact.module.css';

export function Contact() {
  const year = new Date().getFullYear();
  return (
    <section id="contact" className={`tone-night ${styles.section}`} data-tone="night" aria-labelledby="contact-title">
      {/* Spider-Verse only: every dimension drawn back into the first. */}
      <Plate name="union" className={styles.union} over="#contact-over" />
      <span id="contact-over" className={`spider-only sv-over ${styles.over}`} aria-hidden="true" />
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('contact')}</span> Contact
        </p>

        <Lines
          variant="wipe"
          as="h2"
          id="contact-title"
          className={`display ${styles.title}`}
          lines={sections.contact.title.map((l) => (
            <Em key={l} text={l} />
          ))}
        />

        <div className={styles.mail} data-reveal data-thread-end>
          <a href={`mailto:${site.email}`} className={`display ${styles.address}`}>
            {site.email}
          </a>
          <CopyEmail email={site.email} className={styles.copy} />
        </div>

        <p className={styles.available} data-reveal>
          <span className={styles.dot} aria-hidden="true" />
          {site.availability}
        </p>

        <FinaleScene className={styles.finale} />

        <ul className={styles.links} data-reveal>
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <span className={styles.linkLabel}>{l.label}</span>
                <span className={styles.linkHandle}>{l.handle}</span>
                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
                {l.href.startsWith('http') && <span className="sr-only">(opens in a new tab)</span>}
              </a>
            </li>
          ))}
        </ul>

        <p className={styles.alt} data-reveal>
          Prefer an IDE?{' '}
          <a href={vscodeEdition.href} target="_blank" rel="noopener noreferrer" className="link-line">
            Open the {vscodeEdition.label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>{' '}
          <span aria-hidden="true">↗</span>
          <span className={styles.altNote}>{vscodeEdition.note}</span>
        </p>

        <footer className={styles.footer} data-mount="ground">
          <p>© {year} {site.name}</p>
          <p className={styles.footMid}>
            <a href="/off-the-clock" className="link-line">
              Off the clock
            </a>
            <span aria-hidden="true"> · </span>
            Set in Newsreader &amp; Instrument Sans
          </p>
          <p className={styles.footRight}>
            {site.address.city} <LocalClock />
            <a href="#top" className="link-line">
              Back to top
            </a>
          </p>
        </footer>
      </div>
    </section>
  );
}
