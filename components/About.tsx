import { chapterNo } from '@/content/site';
import { about } from '@/content/profile';
import { Lines } from './Lines';
import styles from './About.module.css';

export function About() {
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('about')}</span> About
        </p>

        <Lines
          as="h2"
          id="about-title"
          className={`display ${styles.pull}`}
          lines={[
            <>&ldquo;I try to understand how</>,
            <>
              a system can <em>fail</em> before
            </>,
            <>deciding how it should work.&rdquo;</>,
          ]}
        />

        <div className={styles.essay}>
          <p className={styles.lede} data-reveal>
            {about.lede}
          </p>
          {about.body.map((p, i) => (
            <p key={i} data-reveal style={{ ['--i' as string]: i + 1 }}>
              {p}
            </p>
          ))}
        </div>

        <aside className={styles.side}>
          <div data-reveal>
            <p className="label">Working set</p>
            <p className={styles.set}>{about.workingSet}</p>
          </div>
          <div data-reveal>
            <p className="label">Off the clock</p>
            <p className={styles.set}>
              Mountains, beaches, islands, music, running and the gym.{' '}
              <a href="/off-the-clock" className="link-line">
                Photographs and the rest
              </a>
            </p>
          </div>
          <ol className={styles.notes} data-reveal style={{ ['--i' as string]: 1 }}>
            {about.notes.map((n, i) => (
              <li key={i}>
                <sup className="num">{i + 1}</sup>
                <span>{n}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </section>
  );
}
