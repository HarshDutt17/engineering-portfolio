import { chapterNo, reliability, sections } from '@/content/portfolio';
import { Em } from './Em';
import { IncidentCycle } from './IncidentCycle';
import { RepairScene } from './crew/Scenes';
import { Lines } from './Lines';
import { Rich } from './Rich';
import { Plate } from './spider/Plate';
import styles from './OnCall.module.css';

export function OnCall() {
  return (
    <section id="on-call" className={`tone-night ${styles.section}`} data-tone="night" aria-labelledby="oncall-title">
      {/* Spider-Verse only: the street, straight down, through a web hung on the incident cycle. */}
      <Plate name="abyss" anchor="[data-cycle]" className={styles.abyss} />
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal="label">
          <span className="num">{chapterNo('on-call')}</span> On Call
        </p>

        <Lines
          variant="wipe"
          as="h2"
          id="oncall-title"
          className={`display ${styles.title}`}
          lines={sections['on-call'].title.map((l) => (
            <Em key={l} text={l} className={styles.time} />
          ))}
        />

        <IncidentCycle className={styles.plate} />

        <div className={styles.copy}>
          <p className={styles.lede} data-reveal>
            <Rich text={reliability.lede} />
          </p>

          <dl className={styles.figures}>
            {reliability.figures.map((f, i) => (
              <div key={f.label} data-reveal data-mount="sill" style={{ ['--i' as string]: i }}>
                <dt className={`display num ${styles.value}`}>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <RepairScene className={styles.repair} />

        <div className={styles.sequence}>
          <p className="label" data-reveal>
            {sections['on-call'].incidents}
          </p>
          <div className={styles.track}>
            <span className={styles.trackLine} data-reveal="rule" aria-hidden="true" />
            <ol>
              {reliability.incidents.map((inc, i) => (
                <li key={inc.title} data-reveal data-mount="slab" style={{ ['--i' as string]: i + 1 }}>
                  <span className={`num ${styles.stepNo}`}>Incident {String(i + 1).padStart(2, '0')}</span>
                  <h3 className={styles.stepTitle}>{inc.title}</h3>
                  <dl className={styles.incident}>
                    <div>
                      <dt>What happened</dt>
                      <dd>{inc.symptom}</dd>
                    </div>
                    <div>
                      <dt>Recovery</dt>
                      <dd>{inc.recovery}</dd>
                    </div>
                    <div>
                      <dt>Prevention</dt>
                      <dd>{inc.prevention}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className={styles.safeguards}>
          <p className="label" data-reveal>
            {sections['on-call'].safeguards}
          </p>
          <ul data-reveal style={{ ['--i' as string]: 1 }}>
            {reliability.safeguards.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>

      </div>
    </section>
  );
}
