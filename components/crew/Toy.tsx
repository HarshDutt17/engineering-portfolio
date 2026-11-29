import styles from './Crew.module.css';

/**
 * One of the crew: a small ceramic art toy. Three of them, each with its own
 * silhouette and accent, standing in for the AI tools Harsh works with. They
 * carry no third-party logos: identity comes from colour and shape, and the names
 * appear as plain text where the scene credits them.
 *
 *   claude  : slim, terracotta cap and chest plate
 *   gemini  : round, slate visor
 *   chatgpt : medium, sage collar and ear disc
 *
 * Drawn around the feet at (0, 0), about 46 units tall. Pose and facing are data
 * attributes so scenes can change them without re-rendering.
 */

export type Who = 'claude' | 'gemini' | 'chatgpt';
export type Item = 'block' | 'roll' | 'part';
export type Pose = 'stand' | 'walk' | 'run' | 'push' | 'sit' | 'wave' | 'signal' | 'hammer' | 'hang' | 'climb';

export const CREW_NAMES: Record<Who, string> = { claude: 'Claude', gemini: 'Gemini', chatgpt: 'ChatGPT' };

const SHAPE: Record<Who, { rx: number; ry: number }> = {
  claude: { rx: 9.5, ry: 13 },
  gemini: { rx: 11.5, ry: 12 },
  chatgpt: { rx: 10.5, ry: 12.5 },
};

export function CeramicDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-ceramic`} cx="0.34" cy="0.28" r="0.85">
        <stop offset="0" className={styles.c0} />
        <stop offset="0.55" className={styles.c1} />
        <stop offset="1" className={styles.c2} />
      </radialGradient>
      <radialGradient id={`${id}-limb`} cx="0.3" cy="0.2" r="1">
        <stop offset="0" className={styles.c1} />
        <stop offset="1" className={styles.c2} />
      </radialGradient>
    </defs>
  );
}

export function ItemShape({ item }: { item: Item }) {
  if (item === 'block')
    return (
      <g className={styles.block}>
        <path d="M0 -4 L6 -7 L12 -4 L6 -1 Z" className={styles.faceTop} />
        <path d="M0 -4 L6 -1 L6 6 L0 3 Z" className={styles.faceLeft} />
        <path d="M12 -4 L6 -1 L6 6 L12 3 Z" className={styles.faceRight} />
      </g>
    );
  if (item === 'roll')
    return (
      <g className={styles.roll}>
        <rect x="-1" y="-2" width="15" height="4.4" rx="2.2" />
        <line x1="2" x2="11" y1="0.2" y2="0.2" />
      </g>
    );
  return (
    <g className={styles.part}>
      <ellipse cx="5" cy="3" rx="5" ry="2.2" className={styles.partBase} />
      <rect x="0" y="-3" width="10" height="6" className={styles.partSide} />
      <ellipse cx="5" cy="-3" rx="5" ry="2.2" className={styles.partTop} />
    </g>
  );
}

type Props = {
  who: Who;
  id: string;
  x: number;
  y: number;
  face?: 'r' | 'l';
  pose?: Pose;
  item?: Item;
  carrying?: boolean;
  /** A tool held in the front hand. */
  tool?: 'hammer';
  /** Scene-specific handle, e.g. data-actor="a". */
  actor?: string;
};

export function Toy({ who, id, x, y, face = 'r', pose = 'stand', item, carrying = false, tool, actor }: Props) {
  const { rx, ry } = SHAPE[who];
  const cy = -9 - ry;
  const hy = cy - ry - 6.5;
  const sy = cy - ry * 0.45;
  const ceramic = `url(#${id}-ceramic)`;
  const limb = `url(#${id}-limb)`;

  return (
    <g
      className={styles.toy}
      data-who={who}
      data-pose={pose}
      data-face={face}
      data-carry={carrying ? '' : undefined}
      data-actor={actor}
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <ellipse cx="0" cy="0" rx="10" ry="2.2" className={styles.shadow} />
      <g className={styles.flip}>
        <g className={styles.bob}>
          <g className={`${styles.leg} ${styles.legB}`}>
            <rect x="1.5" y="-11" width="4.2" height="11" rx="2.1" fill={limb} />
          </g>
          <g className={`${styles.arm} ${styles.armB}`}>
            <rect x={-rx - 0.6} y={sy} width="3.6" height="10" rx="1.8" fill={limb} />
          </g>
          <g className={`${styles.leg} ${styles.legA}`}>
            <rect x="-5.7" y="-11" width="4.2" height="11" rx="2.1" fill={limb} />
          </g>
          <ellipse cx="0" cy={cy} rx={rx} ry={ry} fill={ceramic} className={styles.body} />
          {who === 'claude' && <rect x="-3.6" y={cy - 2} width="7.2" height="5" rx="1.4" className={styles.accent} />}
          {who === 'chatgpt' && (
            <ellipse cx="0" cy={cy - ry + 1.5} rx="6.5" ry="2.1" className={styles.accent} />
          )}
          {who === 'gemini' && <circle cx="2.5" cy={cy + 1} r="1.7" className={styles.accent} />}

          <g className={styles.head}>
            {who === 'chatgpt' && <circle cx="-7.2" cy={hy + 0.5} r="2.6" className={styles.accent} />}
            <circle cx="0" cy={hy} r="8" fill={ceramic} className={styles.body} />
            {who === 'claude' && (
              <path
                d={`M -8.2 ${hy - 0.8} A 8.2 8.2 0 0 1 8.2 ${hy - 0.8} L 9.4 ${hy - 0.2} L -8.2 ${hy - 0.2} Z`}
                className={styles.accent}
              />
            )}
            {who === 'gemini' && (
              <rect x="-6.4" y={hy - 2.6} width="14" height="5.4" rx="2.7" className={styles.accent} />
            )}
            <g className={styles.eyes}>
              <circle cx="1.2" cy={hy + 0.3} r="0.95" className={who === 'gemini' ? styles.eyeLight : styles.eye} />
              <circle cx="5" cy={hy + 0.3} r="0.95" className={who === 'gemini' ? styles.eyeLight : styles.eye} />
            </g>
          </g>

          <g className={styles.held} style={{ transform: `translate(${rx + 1.5}px, ${sy + 7}px)` }}>
            {item && <ItemShape item={item} />}
          </g>
          <g className={`${styles.arm} ${styles.armA}`}>
            {tool === 'hammer' && (
              <g className={styles.hammer}>
                <rect x={rx - 1.85} y={sy + 7} width="1.3" height="10.5" rx="0.6" className={styles.handle} />
                <rect x={rx - 4.6} y={sy + 15.2} width="6.8" height="3.4" rx="0.7" className={styles.hammerHead} />
              </g>
            )}
            <rect x={rx - 3} y={sy} width="3.6" height="10" rx="1.8" fill={limb} />
          </g>
        </g>
      </g>
    </g>
  );
}
