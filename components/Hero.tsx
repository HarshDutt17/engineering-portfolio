import Image from 'next/image';
import { chapters, site } from '@/content/site';
import portrait from '@/public/images/harsh-dutt-portrait.jpg';
import { LocalClock } from './LocalClock';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-name">
      <div className={`wrap ${styles.meta}`} data-intro style={{ ['--d' as string]: 900 }}>
        <p>
          {site.role}, <span className={styles.metaStrong}>{site.company}</span>
        </p>
        <p className={styles.metaMid}>
          {site.location}
        </p>
        <p className={styles.metaClock}>
          <span className={styles.dot} aria-hidden="true" />
          <LocalClock />
        </p>
      </div>

      <div className={`wrap grid ${styles.stage}`}>
        <h1 className={`display ${styles.name}`} id="hero-name">
          <span className="ln">
            <span className={styles.nameLine} style={{ ['--d' as string]: 150 }}>
              Harsh
            </span>
          </span>
          <span className="ln">
            <span className={`${styles.nameLine} ${styles.nameIndent}`} style={{ ['--d' as string]: 300 }}>
              Dutt<span className={styles.stop}>.</span>
            </span>
          </span>
        </h1>

        <figure className={styles.portrait}>
          <div className={styles.frame}>
            <Image
              src={portrait}
              alt="Portrait of Harsh Dutt on a terrace in Mehrauli, Delhi, at night"
              loading="eager"
              fetchPriority="high"
              placeholder="blur"
              sizes="(max-width: 760px) 70vw, (max-width: 1100px) 38vw, 420px"
              className={styles.photo}
            />
          </div>
          <figcaption className={styles.caption} data-intro style={{ ['--d' as string]: 1200 }}>
            <span>Fig. 00</span> Mehrauli, Delhi. After close.
          </figcaption>
        </figure>

        <div className={styles.copy} data-intro style={{ ['--d' as string]: 650 }}>
          <p className={`display ${styles.statement}`}>
            Making complex systems work, <em>seamlessly.</em>
          </p>
        </div>
      </div>

      <nav className={`wrap ${styles.contents}`} aria-label="Chapters" data-intro style={{ ['--d' as string]: 1100 }}>
        <p className="label">Contents</p>
        <ol className={styles.toc}>
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`}>
                <span className={`num ${styles.tocNo}`}>{c.no}</span>
                <span className={styles.tocLabel}>{c.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
