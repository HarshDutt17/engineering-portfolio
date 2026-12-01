import Image from 'next/image';
import { chapters, site } from '@/content/site';
import portrait from '@/public/images/harsh-dutt-portrait.jpg';
import { LocalClock } from './LocalClock';
import { Sculpture } from './Sculpture';
import { HeroCrew } from './crew/Scenes';
import { GothamSky } from './gotham/GothamSky';
import { HeroStickers } from './rose/HeroStickers';
import styles from './Hero.module.css';

// The headline, set line by line; each word rises from behind its line's mask.
const statement: React.ReactNode[][] = [['Making', 'complex'], ['systems', 'work,'], [<em key="s">seamlessly.</em>]];

export function Hero() {
  let w = 0;
  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-name">
      <GothamSky />
      <div className={`wrap ${styles.meta}`} data-intro style={{ ['--d' as string]: 60 }}>
        <p>
          {site.role}, <span className={styles.metaStrong}>{site.company}</span>
        </p>
        <p className={styles.metaMid} data-meta-mid>
          {site.location}
        </p>
        <p className={styles.metaClock}>
          <span className={styles.dot} aria-hidden="true" />
          <LocalClock />
        </p>
      </div>

      <div className={`wrap grid ${styles.stage}`}>
        <h1 className={`display ${styles.name}`} id="hero-name">
          <span className="ln">
            <span className={styles.nameLine} style={{ ['--d' as string]: 220 }}>
              Harsh
            </span>
          </span>
          <span className="ln">
            <span className={`${styles.nameLine} ${styles.nameIndent}`} style={{ ['--d' as string]: 380 }}>
              Dutt<span className={styles.stop}>.</span>
            </span>
          </span>
        </h1>

        {/* Rose Riot only: a halftone disc behind the surname and a sticker on the headline. */}
        <span className={`riot-only halftone ${styles.riotDisc}`} aria-hidden="true" />
        <span className={`riot-only sticker ${styles.riotSticker}`} aria-hidden="true">
          ✶ Engineering, seriously.
        </span>

        {/* Gallery only: the monograph's edition line, and a drawing note on the sculpture. */}
        <p className={`gallery-only ${styles.edition}`} aria-hidden="true">
          <span>Monograph</span>
          <span>Vol. I</span>
          <span>MMXXVI</span>
        </p>
        <p className={`gallery-only ${styles.sculptNote}`} aria-hidden="true">
          <span className={styles.sculptNo}>Fig. 01</span>
          <span>Interlock: three ribbons, no two linked, none removable.</span>
        </p>

        <Sculpture className={styles.sculpture} />
        <HeroCrew className={styles.crew} />

        <figure className={styles.portrait}>
          <div className={styles.polaroid}>
          <div className={styles.frame}>
            <Image
              src={portrait}
              alt="Portrait of Harsh Dutt on a terrace in Mehrauli, Delhi, at night"
              loading="eager"
              fetchPriority="high"
              placeholder="blur"
              sizes="(max-width: 760px) 70vw, (max-width: 1100px) 38vw, 420px"
              className={styles.photo}
            />
          </div>
          <HeroStickers />
          </div>
          <figcaption className={styles.caption} data-intro style={{ ['--d' as string]: 1300 }}>
            <span>Fig. 00</span> Harsh Dutt.
            <span className={`gallery-only ${styles.plateNote}`}>Mehrauli, Delhi, at night.</span>
          </figcaption>
        </figure>

        <div className={styles.copy}>
          <p className={`display ${styles.statement}`} data-statement>
            {statement.map((words, li) => (
              <span className="ln" key={li}>
                <span>
                  {words.map((word, wi) => (
                    <span key={wi}>
                      <span className={styles.word} style={{ ['--d' as string]: 760 + w++ * 70 + li * 60 }}>
                        {word}
                      </span>
                      {wi < words.length - 1 ? ' ' : null}
                    </span>
                  ))}
                </span>
                {/* Keeps a space between lines in copied and announced text. */}
                {li < statement.length - 1 ? ' ' : null}
              </span>
            ))}
          </p>
        </div>
      </div>

      <nav className={`wrap ${styles.contents}`} aria-label="Chapters" data-intro style={{ ['--d' as string]: 1400 }}>
        <p className="label">Contents</p>
        <ol className={styles.toc}>
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`}>
                <span className={`num ${styles.tocNo}`}>{c.no}</span>
                <span className={styles.tocLabel}>{c.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
