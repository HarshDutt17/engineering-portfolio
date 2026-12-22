import { chapterNo, education, experience, sections } from '@/content/portfolio';
import { ExperienceBuilder } from './crew/Scenes';
import { Lines } from './Lines';
import { Plate } from './spider/Plate';
import styles from './Ledger.module.css';

export function Ledger() {
  return (
    <section id="ledger" className={styles.section} aria-labelledby="ledger-title">
      {/* Spider-Verse only: the tower the reader comes down, from its crown to its foundations. */}
      <div className={`spider-only ${styles.shaft}`} aria-hidden="true">
        <Plate name="climb" track="section" className={styles.tower} />
      </div>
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
              {sections.ledger.title[0]}
              <span className={styles.stop}>.</span>
              <ExperienceBuilder />
            </>,
          ]}
        />
        <p className={styles.note} data-reveal>
          <span className={styles.noteLead}>{sections.ledger.lead}</span> {sections.ledger.note}
        </p>

        {/* Rose Riot only: a scribbled margin note. Gotham Noir only: the file header. */}
        <p className={`riot-only ${styles.scribble}`} aria-hidden="true">
          newest first
          <svg viewBox="0 0 40 50">
            <path d="M8 4 C 22 12, 26 26, 18 44 M 18 44 L 11 36 M 18 44 L 26 38" />
          </svg>
        </p>
        <p className={`gotham-only ${styles.dossier}`} aria-hidden="true">
          <span>Personnel file</span>
          <span>Subject: H. Dutt · Software engineer</span>
          <span className={styles.redact} />
          <span>Status: active</span>
        </p>

        <div className={styles.table} data-mount="pier">
          <div className={styles.headRow} aria-hidden="true">
            <span>Period</span>
            <span>Role</span>
            <span>Scope</span>
            <span>Place</span>
          </div>

          {experience.map((emp, ei) => (
            <div key={`${emp.company}-${ei}`} className={styles.employer} data-reveal data-mount="deck">
              <span className={`themed-extra ${styles.fileRef}`} aria-hidden="true">
                <span className="gotham-only">File {String(ei + 1).padStart(3, '0')} · </span>
                {emp.roles.length > 1 ? `${emp.roles.length} roles` : '1 role'}
              </span>
              <h3 className={styles.company}>
                <span className="display">{emp.company}</span>
                {emp.note && <span className={styles.companyNote}>{emp.note}</span>}
              </h3>
              {emp.roles.map((r) => (
                <div key={r.title + r.start} className={styles.entry}>
                  <span className={`gallery-only ${styles.year}`} aria-hidden="true">
                    {(r.startISO ?? '').slice(0, 4)}
                  </span>
                  <div className={styles.summary}>
                    <span className={`num ${styles.period}`}>
                      <time dateTime={r.startISO}>{r.start}</time>
                      {' – '}
                      {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : <span>{r.end}</span>}
                    </span>
                    <span className={styles.role} data-mount="role">{r.title}</span>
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

          <div className={styles.employer} data-reveal data-mount="deck">
            <h3 className={styles.company}>
              <span className="display">Education</span>
            </h3>
            <span className={`gallery-only ${styles.year}`} aria-hidden="true">
              {education.startISO.slice(0, 4)}
            </span>
            <div className={`${styles.summary} ${styles.static}`}>
              <span className={`num ${styles.period}`}>
                <time dateTime={education.startISO}>{education.start}</time>
                {' – '}
                <time dateTime={education.endISO}>{education.end}</time>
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
