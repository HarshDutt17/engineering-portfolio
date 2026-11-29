import { chapterNo } from '@/content/site';
import { education, experience } from '@/content/profile';
import { ExperienceBuilder } from './crew/Scenes';
import { Lines } from './Lines';
import styles from './Ledger.module.css';

export function Ledger() {
  return (
    <section id="ledger" className={styles.section} aria-labelledby="ledger-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('ledger')}</span> Experience
        </p>
        <Lines
          as="h2"
          id="ledger-title"
          className={`display ${styles.title}`}
          lines={[
            <>
              Experience<span className={styles.stop}>.</span>
              <ExperienceBuilder />
            </>,
          ]}
        />
        <p className={styles.note} data-reveal>
          <span className={styles.noteLead}>Where I’ve worked, and what I’ve built.</span> A progression through
          backend engineering, platform development, and increasingly complex engineering challenges.
        </p>

        <div className={styles.table}>
          <div className={styles.headRow} aria-hidden="true">
            <span>Period</span>
            <span>Role</span>
            <span>Scope</span>
            <span>Place</span>
          </div>

          {experience.map((emp, ei) => (
            <div key={`${emp.company}-${ei}`} className={styles.employer} data-reveal>
              <h3 className={styles.company}>
                <span className="display">{emp.company}</span>
                {emp.note && <span className={styles.companyNote}>{emp.note}</span>}
              </h3>
              {emp.roles.map((r, ri) => (
                <div key={r.title + r.start} className={styles.entry}>
                  <div className={styles.summary}>
                    <span className={`num ${styles.period}`}>
                      <time dateTime={r.startISO}>{r.start}</time>
                      {' – '}
                      {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : <span>{r.end}</span>}
                    </span>
                    <span className={styles.role}>{r.title}</span>
                    <span className={styles.scope}>{r.scope}</span>
                    <span className={styles.place}>{emp.location}</span>
                  </div>
                  <div className={styles.pointsRow}>
                    <ul className={styles.points}>
                      {r.points.map((p) => (
                        <li key={p.text}>
                          {p.text}
                          {p.href && (
                            <>
                              {' '}
                              <a href={p.href} className={styles.pointLink}>
                                {p.href.startsWith('/work/') ? 'Case study' : 'On call'}
                                <span aria-hidden="true"> →</span>
                              </a>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          ))}

          <div className={styles.employer} data-reveal>
            <h3 className={styles.company}>
              <span className="display">Education</span>
            </h3>
            <div className={`${styles.summary} ${styles.static}`}>
              <span className={`num ${styles.period}`}>
                <time dateTime="2020-12">{education.start}</time>
                {' – '}
                <time dateTime="2024-05">{education.end}</time>
              </span>
              <span className={styles.role}>{education.degree}</span>
              <span className={styles.scope}>
                {education.school}. {education.detail}.
              </span>
              <span className={styles.place}>{education.location}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
