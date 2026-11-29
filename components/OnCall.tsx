import { chapterNo } from '@/content/site';
import Image from 'next/image';
import { reliability } from '@/content/profile';
import minar from '@/public/images/minar-night.jpg';
import { Lines } from './Lines';
import { Rich } from './Rich';
import styles from './OnCall.module.css';

export function OnCall() {
  return (
    <section id="on-call" className={`tone-night ${styles.section}`} data-tone="night" aria-labelledby="oncall-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal>
          <span className="num">{chapterNo('on-call')}</span> On Call
        </p>

        <Lines
          as="h2"
          id="oncall-title"
          className={`display ${styles.title}`}
          lines={[
            'Software that',
            'holds up at',
            <em key="t" className={styles.time}>
              3 a.m.
            </em>,
          ]}
        />

        <figure className={styles.plate} data-reveal="image">
          <div className={styles.plateFrame}>
            <Image
              src={minar}
              alt="The Qutub Minar lit up at night above dark trees"
              placeholder="blur"
              sizes="(max-width: 760px) 60vw, 30vw"
              className={styles.plateImg}
            />
          </div>
          <figcaption className={styles.caption}>
            <span>Fig. 02</span> Qutub Minar, after dark. Still standing after eight centuries.
          </figcaption>
        </figure>

        <div className={styles.copy}>
          <p className={styles.lede} data-reveal>
            <Rich text={reliability.lede} />
          </p>

          <dl className={styles.figures}>
            {reliability.figures.map((f, i) => (
              <div key={f.label} data-reveal style={{ ['--i' as string]: i }}>
                <dt className={`display num ${styles.value}`}>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.sequence}>
          <p className="label" data-reveal>
            Three incidents, recovered and prevented
          </p>
          <div className={styles.track}>
            <span className={styles.trackLine} data-reveal="rule" aria-hidden="true" />
            <ol>
              {reliability.incidents.map((inc, i) => (
                <li key={inc.title} data-reveal style={{ ['--i' as string]: i + 1 }}>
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
            Safeguards built into the services I work on
          </p>
          <ul data-reveal style={{ ['--i' as string]: 1 }}>
            {reliability.safeguards.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>

        <p className={`display ${styles.migration}`} data-reveal>
          {reliability.migration}
        </p>
      </div>
    </section>
  );
}
