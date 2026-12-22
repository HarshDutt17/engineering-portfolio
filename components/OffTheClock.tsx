import Image from 'next/image';
import { plates } from '@/content/photos';
import { offTheClock, sections } from '@/content/portfolio';
import { Em } from './Em';
import { Lines } from './Lines';
import { Rich } from './Rich';
import styles from './OffTheClock.module.css';

/** The personal page (/off-the-clock): interests and photographs, kept off the homepage. */
export function OffTheClock() {
  return (
    <section className={styles.section} aria-labelledby="otc-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          Off the Clock
        </p>
        <Lines
          variant="tilt"
          as="h1"
          id="otc-title"
          className={`display ${styles.title}`}
          lines={sections.offTheClock.title.map((l) => (
            <Em key={l} text={l} />
          ))}
        />
        <p className={styles.intro} data-reveal>
          <Rich text={offTheClock.intro} />
        </p>

        <ul className={styles.words}>
          {offTheClock.items.map((it, i) => (
            <li key={it.word} data-align={it.align} data-reveal style={{ ['--i' as string]: i % 2 }}>
              <span className={`display ${styles.word}`}>{it.word}</span>
              {it.meta && (
                <span className={styles.meta}>
                  <Rich text={it.meta} />
                </span>
              )}
            </li>
          ))}
        </ul>

        {/* Open on this page, but still foldable. */}
        <details className={styles.album} data-reveal open>
          <summary className={styles.albumBar}>
            <span className={styles.albumTitle}>
              <span className="display">Photographs</span>
              <span className={`num ${styles.albumCount}`}>{String(plates.length).padStart(2, '0')} plates</span>
            </span>
            <span className={styles.strip} aria-hidden="true">
              {plates.map((p) => (
                <Image key={p.caption} src={p.src} alt="" sizes="64px" className={styles.thumb} />
              ))}
            </span>
            <span className={styles.albumAction}>
              <span className={styles.open}>View</span>
              <span className={styles.close}>Close</span>
              <span className={styles.toggle} aria-hidden="true" />
            </span>
          </summary>

          <div className={styles.plates}>
            {plates.map((p, i) => (
              <figure key={p.caption} className={styles.plate}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  placeholder="blur"
                  sizes="(max-width: 760px) 46vw, 30vw"
                  className={styles.photo}
                />
                <figcaption>
                  <span className={`num ${styles.plateNo}`}>Pl. {String(i + 1).padStart(2, '0')}</span>
                  {p.caption}
                  {p.place && <span className={styles.place}>{p.place}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}
