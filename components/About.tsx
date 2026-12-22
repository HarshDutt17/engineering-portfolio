import { about, achievements, chapterNo, sections, skills } from '@/content/portfolio';
import { Em } from './Em';
import { Lines } from './Lines';
import { Plate } from './spider/Plate';
import styles from './About.module.css';

const copy = sections.about;

export function About() {
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      {/* Spider-Verse only: two cities, closed like teeth, that open on the quotation. */}
      <Plate name="jaws" className={styles.jaws} />
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('about')}</span> About
        </p>

        <Lines
          as="h2"
          id="about-title"
          className={`display ${styles.pull}`}
          lines={copy.title.map((l) => (
            <Em key={l} text={l} />
          ))}
        />

        <div className={styles.essay} data-mount="wall">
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
          <div data-reveal className={styles.workingSet}>
            <p className="label">{copy.workingSet}</p>
            <p className={styles.set}>{about.workingSet}</p>
          </div>
          <div data-reveal>
            <p className="label">Off the clock</p>
            <p className={styles.set}>
              {copy.offTheClock}{' '}
              <a href="/off-the-clock" className="link-line">
                {copy.offTheClockLink}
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

        {/* Gallery and Dark: the skills, grouped. Gallery only: the notes as distinctions. */}
        <section className={`atelier-only ${styles.collection}`} aria-labelledby="collection-title">
          <p className={`label ${styles.subhead}`} id="collection-title" data-reveal>
            {copy.skills}
          </p>
          <ol className={styles.disciplines} data-mount="lattice">
            {skills.map((g, i) => (
              <li key={g.name} data-reveal data-strip="" style={{ ['--i' as string]: i }}>
                <span className={`num ${styles.discNo}`}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className={styles.discName}>{g.name}</h3>
                <p className={styles.discItems}>
                  {g.items.map((it, j) => (
                    <span key={it}>
                      {it}
                      {j < g.items.length - 1 && <span aria-hidden="true"> · </span>}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className={`gallery-only ${styles.distinctions}`} aria-labelledby="distinctions-title">
          <p className={`label ${styles.subhead}`} id="distinctions-title" data-reveal>
            {copy.achievements}
          </p>
          <ol className={styles.awards}>
            {achievements.map((d, i) => (
              <li key={d.detail} className={styles.award} data-reveal style={{ ['--i' as string]: i }}>
                <span className={`num ${styles.awardNo}`}>{['I', 'II', 'III', 'IV', 'V'][i]}</span>
                <span className={styles.awardTitle}>{d.title}</span>
                <span className={styles.awardDetail}>{d.detail}</span>
                <span className={styles.awardMeta}>
                  {d.kind}
                  {d.year && <span> · {d.year}</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}
