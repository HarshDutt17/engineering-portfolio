import Image from 'next/image';
import { chapters, site } from '@/content/site';
import portrait from '@/public/images/harsh-portrait.jpg';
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
          {site.location} <span aria-hidden="true">·</span> {site.coordinates}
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
              alt="Harsh Dutt on a terrace in Mehrauli, Delhi, at night"
              priority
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
            I build the <em>quiet</em> infrastructure markets run on.
          </p>
          <p className={styles.sub}>
            Backend and distributed systems at {site.company}: asynchronous data pipelines,
            multi-tenant platforms, and the tooling that keeps them reliable when nobody is watching.
          </p>
          <p className={styles.available}>
            <span className={styles.dot} aria-hidden="true" />
            {site.availability}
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
