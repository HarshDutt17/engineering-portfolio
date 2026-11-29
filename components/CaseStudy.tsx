import type { CaseStudy as CaseStudyData } from '@/content/work';
import { Diagram } from './Diagram';
import { Rich } from './Rich';
import styles from './CaseStudy.module.css';

const showPending = process.env.NODE_ENV !== 'production';

export function CaseStudy({ cs }: { cs: CaseStudyData }) {
  const titleId = `${cs.id}-title`;

  return (
    <article id={cs.id} className={`wrap ${styles.case}`} data-layout={cs.layout} aria-labelledby={titleId}>
      <span className={styles.rule} data-reveal="rule" aria-hidden="true" />

      <header className={styles.opener}>
        <p className={`display num ${styles.no}`} aria-hidden="true" data-reveal>
          {cs.no}
        </p>
        <div className={styles.head}>
          <p className="label" data-reveal>
            {cs.kicker}
          </p>
          <h3 id={titleId} className={`display ${styles.title}`} data-reveal style={{ ['--i' as string]: 1 }}>
            {cs.title}
          </h3>
          <p className={styles.thesis} data-reveal style={{ ['--i' as string]: 2 }}>
            <Rich text={cs.thesis} />
          </p>
          <p className={styles.period} data-reveal style={{ ['--i' as string]: 3 }}>
            {cs.period}
          </p>
        </div>
      </header>

      <div className={styles.body}>
        <dl className={styles.brief}>
          {[
            ['The problem', cs.problem],
            ['Why it mattered', cs.stakes],
            ['My role', cs.role],
          ].map(([k, v], i) => (
            <div key={k} data-reveal style={{ ['--i' as string]: i }}>
              <dt className="label">{k}</dt>
              <dd>
                <Rich text={v} />
              </dd>
            </div>
          ))}
        </dl>

        <div className={styles.approach}>
          <p className="label" data-reveal>
            The approach
          </p>
          <div className={styles.approachText}>
            {cs.approach.map((p, i) => (
              <p key={i} data-reveal style={{ ['--i' as string]: i + 1 }}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        </div>

        <div className={styles.diagram}>
          <Diagram data={cs.diagram} id={cs.id} />
        </div>

        <div className={styles.decisions}>
          <p className="label" data-reveal>
            Decisions
          </p>
          <ol>
            {cs.decisions.map((d, i) => (
              <li key={d.title} data-reveal style={{ ['--i' as string]: i }}>
                <span className={styles.letter} aria-hidden="true">
                  {String.fromCharCode(97 + i)}.
                </span>
                <h4>{d.title}</h4>
                <p>
                  <Rich text={d.body} />
                </p>
              </li>
            ))}
          </ol>
        </div>

        {cs.hardest && (
          <div className={styles.hardest}>
            <p className="label" data-reveal>
              The hardest part
            </p>
            <h4 className={`display ${styles.hardTitle}`} data-reveal>
              {cs.hardest.title}
            </h4>
            <div className={styles.hardBody}>
              {cs.hardest.body.map((p, i) => (
                <p key={i} data-reveal style={{ ['--i' as string]: i }}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </div>
        )}

        <div className={styles.outcomes}>
          <p className="label" data-reveal>
            Outcome
          </p>
          <dl>
            {cs.outcomes.map((o, i) => (
              <div key={o.label} data-reveal style={{ ['--i' as string]: i }}>
                <dt className={`display num ${styles.value}`}>{o.value}</dt>
                <dd>{o.label}</dd>
              </div>
            ))}
          </dl>
          {cs.outcomeNote && (
            <p className={styles.outcomeNote} data-reveal>
              <Rich text={cs.outcomeNote} />
            </p>
          )}
          <p className={styles.stack}>
            <span className="label">Built with</span> {cs.stack.join(', ')}
          </p>
        </div>

        {showPending && cs.pending.length > 0 && (
          <aside className={styles.pending} aria-label="Draft notes (development only)">
            <p className="label">Draft notes · dev only</p>
            <ul>
              {cs.pending.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </article>
  );
}
