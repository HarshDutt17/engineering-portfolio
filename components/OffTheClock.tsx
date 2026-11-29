import { chapterNo } from '@/content/site';
import Image from 'next/image';
import { plates } from '@/content/photos';
import { offTheClock } from '@/content/profile';
import { Lines } from './Lines';
import { Rich } from './Rich';
import styles from './OffTheClock.module.css';

export function OffTheClock() {
  return (
    <section id="off-the-clock" className={styles.section} aria-labelledby="otc-title">
      <div className="wrap grid">
        <p className={`label ${styles.chapter}`} data-reveal>
          <span className="num">{chapterNo('off-the-clock')}</span> Off the Clock
        </p>
        <Lines
          as="h2"
          id="otc-title"
          className={`display ${styles.title}`}
          lines={[
            <>
              Away from <em>the</em>
            </>,
            'terminal.',
          ]}
        />
        <p className={styles.intro} data-reveal>
          <Rich text={offTheClock.intro} />
        </p>

        <ul className={styles.words}>
          {offTheClock.items.map((it, i) => (
            <li key={it.word} data-align={it.align} data-reveal style={{ ['--i' as string]: i % 2 }}>
              <span className={`display ${styles.word}`}>{it.word}</span>
              {it.meta && (
                <span className={styles.meta}>
                  <Rich text={it.meta} />
                </span>
              )}
            </li>
          ))}
        </ul>

        <div className={styles.plates}>
          {plates.map((p, i) => (
            <figure
              key={p.caption}
              className={styles.plate}
              data-frame={p.frame}
              data-reveal="image"
              style={{ ['--i' as string]: i % 2 }}
            >
              <div className={styles.frame}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  placeholder="blur"
                  sizes={p.frame === 'landscape' ? '(max-width: 760px) 92vw, 60vw' : '(max-width: 760px) 66vw, 36vw'}
                  className={styles.photo}
                  style={p.focus ? { objectPosition: p.focus } : undefined}
                />
              </div>
              <figcaption>
                <span className={`num ${styles.plateNo}`}>Pl. {String(i + 1).padStart(2, '0')}</span>
                {p.caption}
                {p.place && <span className={styles.place}>{p.place}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
