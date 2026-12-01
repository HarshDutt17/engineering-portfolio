import { chapterNo } from '@/content/site';
import { about } from '@/content/profile';
import { Lines } from './Lines';
import styles from './About.module.css';

// Gallery only. Regrouped from about.workingSet and about.body; nothing here is
// new information. If the working set changes, update these with it.
const COLLECTION: { name: string; items: string[] }[] = [
  {
    name: 'Backend engineering',
    items: ['Validation at the boundary', 'Rollouts that can be reversed', 'Retries and recovery that are safe to run', 'Self-service tooling'],
  },
  { name: 'Distributed systems', items: ['Kafka', 'Hazelcast', 'Event-driven ingestion'] },
  { name: 'Data & storage', items: ['PostgreSQL', 'Redis', 'Elasticsearch / OpenSearch', 'SQL'] },
  { name: 'Infrastructure & cloud', items: ['AWS', 'GCP', 'Docker', 'Linux'] },
  { name: 'Languages & frameworks', items: ['Java', 'Python', 'C++', 'JavaScript', 'Spring Boot', 'React', 'Vue'] },
];

// Gallery only. The two notes in about.notes, one distinction per entry.
const DISTINCTIONS: { title: string; detail: string; kind: string; year?: string }[] = [
  { title: 'Global Rank 1', detail: 'CodeChef May Long Challenge, of 20,000+', kind: 'Competitive programming' },
  { title: 'LeetCode Knight', detail: 'Peak rating 1969', kind: 'Competitive programming' },
  { title: 'First place', detail: 'J.P. Morgan Chase Code for Good', kind: 'Hackathon', year: '2023' },
  { title: 'Winner', detail: 'Codeblooded 4.0, a 24-hour hackathon', kind: 'Hackathon' },
  { title: 'Finalist', detail: 'Smart India Hackathon', kind: 'Hackathon' },
];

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
          <div data-reveal className={styles.workingSet}>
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

        {/* Gallery only: the working set as a collection, and the notes as distinctions. */}
        <section className={`gallery-only ${styles.collection}`} aria-labelledby="collection-title">
          <p className={`label ${styles.subhead}`} id="collection-title" data-reveal>
            Technical collection
          </p>
          <ol className={styles.disciplines}>
            {COLLECTION.map((g, i) => (
              <li key={g.name} data-reveal style={{ ['--i' as string]: i }}>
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
            Distinctions
          </p>
          <ol className={styles.awards}>
            {DISTINCTIONS.map((d, i) => (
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
