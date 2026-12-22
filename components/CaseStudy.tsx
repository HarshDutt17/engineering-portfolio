import type { CaseStudy as CaseStudyData } from '@/content/portfolio';
import { workPath } from '@/lib/seo';
import { Diagram } from './Diagram';
import { Relief } from './Relief';
import { Rich } from './Rich';
import { Plate } from './spider/Plate';
import { WORLDS } from './spider/worlds';
import styles from './CaseStudy.module.css';

const showPending = process.env.NODE_ENV !== 'production';

type Props = {
  cs: CaseStudyData;
  /**
   * summary: the homepage version (overview, diagram, outcome, link to the full page).
   * full: the case-study page, with the approach, decisions and hardest problem.
   */
  variant?: 'summary' | 'full';
};

export function CaseStudy({ cs, variant = 'summary' }: Props) {
  const full = variant === 'full';
  const titleId = `${cs.id}-title`;
  // Heading levels: on the homepage the title sits under the "Selected Work" h2;
  // on its own page the title is the h1 and each part is an h2.
  const Title = full ? 'h1' : 'h3';
  const Part = full ? 'h2' : 'h4';
  const Item = full ? 'h3' : 'h5';
  const href = workPath(cs.id);

  // Results lead on the homepage; on the case-study page they close the story.
  const outcomes = (
    <section className={styles.outcomes} aria-labelledby={`${cs.id}-outcome`}>
      <Part id={`${cs.id}-outcome`} className="label" data-reveal>
        Outcome
      </Part>
      <dl data-mount="niches">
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
      {full && (
        <p className={styles.stack}>
          <span className="label">Built with</span> {cs.stack.join(', ')}
        </p>
      )}
    </section>
  );

  return (
    <article
      id={full ? undefined : cs.id}
      className={`wrap ${styles.case}`}
      data-layout={cs.layout}
      data-variant={variant}
      aria-labelledby={titleId}
    >
      <span className={styles.rule} data-reveal="rule" aria-hidden="true" />

      {!full && <Relief cs={cs} />}
      {/* Spider-Verse only: the case's own dimension, with what stands nearest in front of the title. */}
      <Plate {...WORLDS[cs.layout].splash} className={styles.splash} over={`#${cs.id}-over`} />
      <span id={`${cs.id}-over`} className={`spider-only sv-over ${styles.over}`} aria-hidden="true" />

      <header className={styles.opener}>
        <p className={`display num ${styles.no}`} aria-hidden="true" data-reveal>
          {cs.no}
        </p>
        <div className={styles.head}>
          <p className="label" data-reveal>
            {full ? `Case study ${cs.no} · ${cs.kicker}` : cs.kicker}
          </p>
          <Title id={titleId} className={`display ${styles.title}`} data-reveal="title" style={{ ['--i' as string]: 1 }}>
            <span>
              {full ? (
                cs.title
              ) : (
                <a href={href} className={styles.titleLink} data-cursor="View ↗">
                  {cs.title}
                </a>
              )}
            </span>
          </Title>
          <p className={styles.thesis} data-reveal style={{ ['--i' as string]: 2 }}>
            <Rich text={cs.thesis} />
          </p>
          <p className={styles.period} data-reveal style={{ ['--i' as string]: 3 }}>
            {cs.period}
          </p>
        </div>
      </header>

      <div className={styles.body}>
        {!full && outcomes}

        <dl className={styles.brief} data-count={full ? 3 : 2}>
          {(full
            ? [
                ['The problem', cs.problem],
                ['Why it mattered', cs.stakes],
                ['My role', cs.role],
              ]
            : [
                ['The problem', cs.problem],
                ['My role', cs.role],
              ]
          ).map(([k, v], i) => (
            <div key={k} data-reveal style={{ ['--i' as string]: i }}>
              <dt className="label">{k}</dt>
              <dd>
                <Rich text={v} />
              </dd>
            </div>
          ))}
        </dl>

        {full && (
          <section className={styles.approach} aria-labelledby={`${cs.id}-approach`}>
            <Part id={`${cs.id}-approach`} className="label" data-reveal>
              The approach
            </Part>
            <div className={styles.approachText}>
              {cs.approach.map((p, i) => (
                <p key={i} data-reveal style={{ ['--i' as string]: i + 1 }}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </section>
        )}

        {full && (
          <section className={styles.diagram} aria-labelledby={`${cs.id}-architecture`}>
            <Part id={`${cs.id}-architecture`} className="label" data-reveal>
              Architecture
            </Part>
            <Diagram data={cs.diagram} id={cs.id} stack={cs.stack} />
          </section>
        )}

        {full && (
          <section className={styles.decisions} aria-labelledby={`${cs.id}-decisions`}>
            <Part id={`${cs.id}-decisions`} className="label" data-reveal>
              Decisions
            </Part>
            <ol>
              {cs.decisions.map((d, i) => (
                <li key={d.title} data-reveal style={{ ['--i' as string]: i }}>
                  <span className={styles.letter} aria-hidden="true">
                    {String.fromCharCode(97 + i)}.
                  </span>
                  <Item className={styles.decisionTitle}>{d.title}</Item>
                  <p>
                    <Rich text={d.body} />
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {full && cs.hardest && (
          <section className={styles.hardest} aria-labelledby={`${cs.id}-hardest`}>
            <Part id={`${cs.id}-hardest`} className="label" data-reveal>
              The hardest part
            </Part>
            <Item className={`display ${styles.hardTitle}`} data-reveal>
              {cs.hardest.title}
            </Item>
            <div className={styles.hardBody}>
              {cs.hardest.body.map((p, i) => (
                <p key={i} data-reveal style={{ ['--i' as string]: i }}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </section>
        )}

        {full && outcomes}

        {!full && (
          <p className={styles.more} data-reveal>
            <a href={href} data-cursor="Read ↗">
              <span className="label">Full case study</span>
              <span className={styles.moreText}>
                Architecture, decisions and the hardest problem: <em>{cs.short}</em>
              </span>
              <span className={styles.moreArrow} aria-hidden="true">
                →
              </span>
            </a>
          </p>
        )}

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
