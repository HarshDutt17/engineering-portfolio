import { chapterNo, sections, work, type CaseStudy as CaseStudyData } from '@/content/portfolio';
import { CaseStudy } from './CaseStudy';
import { Em } from './Em';
import { Lines } from './Lines';
import { Plate } from './spider/Plate';
import { WORLDS } from './spider/worlds';
import styles from './Work.module.css';

/** A tiny, text-free schematic of a case study's diagram, used as the index hover preview. */
function Schematic({ cs }: { cs: CaseStudyData }) {
  const d = cs.diagram;
  return (
    <svg viewBox={`-10 -10 ${d.width + 20} ${d.height + 20}`} className={styles.schematic} aria-hidden="true">
      {/* Gallery only: the connections, drawn as fine lines between component centres. */}
      <g className={`gallery-only ${styles.schEdges}`}>
        {d.edges.map((e, i) => {
          const a = d.nodes.find((n) => n.id === e.from);
          const b = d.nodes.find((n) => n.id === e.to);
          if (!a || !b) return null;
          const ax = a.x + (a.w ?? 168) / 2;
          const bx = b.x + (b.w ?? 168) / 2;
          return <path key={i} d={`M${ax} ${a.y + 36} L${bx} ${b.y + 36}`} data-kind={e.kind ?? 'data'} />;
        })}
      </g>
      {d.nodes.map((n) => (
        <rect
          key={n.id}
          x={n.x}
          y={n.y}
          width={n.w ?? 168}
          height={72}
          className={n.tone === 'accent' ? styles.schAccent : n.tone === 'muted' ? styles.schMuted : undefined}
        />
      ))}
    </svg>
  );
}

export function Work() {
  return (
    <section id="work" className={styles.section} aria-labelledby="work-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('work')}</span> Selected Work
        </p>
        <Lines
          variant="tilt"
          as="h2"
          id="work-title"
          className={`display ${styles.title}`}
          lines={sections.work.title.map((l) => (
            <Em key={l} text={l} />
          ))}
        />
        <p className={styles.intro} data-reveal style={{ ['--i' as string]: 2 }}>
          {sections.work.note}
        </p>

        <ol className={styles.index} aria-label="Case studies">
          {work.map((cs, i) => (
            <li key={cs.id} data-reveal="row" data-mount="sill" style={{ ['--i' as string]: i }}>
              <a href={`#${cs.id}`} className={styles.row} data-cursor="View ↓">
                {/* Rose Riot / Gotham Noir only: the case label (a pinned tag, or a case-file number). */}
                <span className={`themed-extra ${styles.caseNo}`} aria-hidden="true">
                  Case {cs.no}
                </span>
                <span className={`num ${styles.rowNo}`}>{cs.no}</span>
                <span className={`gallery-only ${styles.plate}`} aria-hidden="true">
                  Plate {cs.no} · {cs.period}
                </span>
                <span className={styles.rowTitle}>
                  <span className={styles.rowTitleText}>
                    {cs.short}
                    <span className={styles.rowArrow} aria-hidden="true">
                      ↓
                    </span>
                  </span>
                </span>
                <span className={styles.rowKicker}>{cs.kicker}</span>
                <span className={`num ${styles.rowPeriod}`}>{cs.period.split(' · ')[0]}</span>
                {/* Spider-Verse only: the case as a panel of the comic page. */}
                <Plate {...WORLDS[cs.layout].cover} className={styles.cover} />
                <span className={styles.preview}>
                  <Schematic cs={cs} />
                </span>
                {/* Gotham Noir only: the brief and the headline result, as on a case file.
                    The same text is in the full case study below, so it's hidden from screen readers here. */}
                <span className={`gotham-only ${styles.brief}`} aria-hidden="true">
                  {cs.thesis}
                </span>
                {cs.outcomes[0] && (
                  <span className={`gotham-only ${styles.outcome}`} aria-hidden="true">
                    <span className={styles.outcomeValue}>{cs.outcomes[0].value}</span> {cs.outcomes[0].label}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ol>
      </div>

      {work.map((cs) => (
        <CaseStudy key={cs.id} cs={cs} />
      ))}
    </section>
  );
}
