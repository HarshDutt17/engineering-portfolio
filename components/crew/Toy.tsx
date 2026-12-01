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
 * In Rose Riot each wears a small pink neckerchief; in Gotham Noir a short black
 * cape, a cowl and a utility belt with a gold buckle. Both are hidden in the
 * other themes, and each toy keeps its own colour mark (chest plate, visor, collar).
 * In Spider-Verse each wears a suit: a web-lined red mask with white lenses, and
 * a red chest panel with a small spider (the suit's blue is the ceramic, recoloured).
 *
 * Drawn around the feet at (0, 0), about 46 units tall. Pose and facing are data
 * attributes so scenes can change them without re-rendering.
 */

export type Who = 'claude' | 'gemini' | 'chatgpt';
export type Item = 'block' | 'roll' | 'part';
export type Pose = 'stand' | 'walk' | 'run' | 'push' | 'sit' | 'wave' | 'signal' | 'hammer' | 'hang' | 'climb' | 'slide';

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
          {/* Gotham Noir only: a short cape behind the body, scalloped at the hem. */}
          <g className={styles.gotham}>
            <path
              className={styles.cape}
              d={`M ${-rx * 0.55} ${cy - ry + 2.5} L ${rx * 0.35} ${cy - ry + 2.5} C ${rx * 0.2} ${cy} ${-rx * 0.1} -6 ${-rx * 0.25} -2.5 L ${-rx * 0.55} -4.2 L ${-rx * 0.85} -2.2 L ${-rx - 1.2} -4 L ${-rx - 3.6} -2.4 C ${-rx - 3} ${cy + 2} ${-rx - 1} ${cy - ry + 5} ${-rx * 0.55} ${cy - ry + 2.5} Z`}
            />
          </g>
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
          {/* Rose Riot only: a pink neckerchief with a lime pin. */}
          <g className={styles.riot}>
            <path
              d={`M ${-rx * 0.62} ${cy - ry + 0.6} L ${rx * 0.62} ${cy - ry + 0.6} L 0.6 ${cy - ry + 6.2} Z`}
              className={styles.kerchief}
            />
            <circle cx={rx * 0.3} cy={cy - ry + 2.2} r="0.85" className={styles.pin} />
          </g>

          {/* Spider-Verse only: red chest panel with web lines and a small spider. */}
          <g className={styles.spidey}>
            <ellipse cx="0" cy={cy - ry * 0.28} rx={rx * 0.72} ry={ry * 0.58} className={styles.suitRed} />
            <path
              d={`M0 ${cy - ry * 0.86} L0 ${cy + ry * 0.3} M${-rx * 0.7} ${cy - ry * 0.28} L${rx * 0.7} ${cy - ry * 0.28} M${-rx * 0.5} ${cy - ry * 0.7} L${rx * 0.5} ${cy + ry * 0.14} M${rx * 0.5} ${cy - ry * 0.7} L${-rx * 0.5} ${cy + ry * 0.14}`}
              className={styles.suitWeb}
            />
            <g transform={`translate(0 ${cy - ry * 0.28})`} className={styles.emblem}>
              <ellipse rx="0.8" ry="1.4" />
              <path d="M-0.5 -0.6 L-2.1 -2.1 M0.5 -0.6 L2.1 -2.1 M-0.6 0 L-2.3 0 M0.6 0 L2.3 0 M-0.5 0.7 L-2.1 2.3 M0.5 0.7 L2.1 2.3" />
            </g>
          </g>

          {who === 'claude' && <rect x="-3.6" y={cy - 2} width="7.2" height="5" rx="1.4" className={styles.accent} />}
          {who === 'chatgpt' && (
            <ellipse cx="0" cy={cy - ry + 1.5} rx="6.5" ry="2.1" className={styles.accent} />
          )}
          {who === 'gemini' && <circle cx="2.5" cy={cy + 1} r="1.7" className={styles.accent} />}

          {/* Gotham Noir only: a utility belt with a gold buckle. */}
          <g className={styles.gotham}>
            <rect x={-rx * 0.94} y={cy + ry * 0.32} width={rx * 1.88} height="2.6" rx="0.6" className={styles.belt} />
            <rect x={rx * 0.1} y={cy + ry * 0.32 - 0.5} width="3.4" height="3.6" rx="0.5" className={styles.buckle} />
            <rect x={-rx * 0.62} y={cy + ry * 0.32 + 0.4} width="1.8" height="2.4" rx="0.3" className={styles.pouch} />
          </g>


          <g className={styles.head}>
            {who === 'chatgpt' && <circle cx="-7.2" cy={hy + 0.5} r="2.6" className={styles.accent} />}
            <circle cx="0" cy={hy} r="8" fill={ceramic} className={styles.body} />
            {who === 'claude' && (
              <path
                data-cap=""
                d={`M -8.2 ${hy - 0.8} A 8.2 8.2 0 0 1 8.2 ${hy - 0.8} L 9.4 ${hy - 0.2} L -8.2 ${hy - 0.2} Z`}
                className={styles.accent}
              />
            )}
            {/* Gotham Noir only: a cowl over the crown, two short pointed ears. */}
            <path
              className={`${styles.gotham} ${styles.cowl}`}
              d={`M -8.1 ${hy + 0.9} A 8.1 8.1 0 0 1 -5.6 ${hy - 5.8} L -5.2 ${hy - 10.8} L -2.6 ${hy - 7.6} A 8.1 8.1 0 0 1 2.6 ${hy - 7.6} L 5.2 ${hy - 10.8} L 5.6 ${hy - 5.8} A 8.1 8.1 0 0 1 8.1 ${hy + 0.9} Q 0 ${hy + 3.4} -8.1 ${hy + 0.9} Z`}
            />
            {/* Spider-Verse only: the mask, web-lined, with white lenses. */}
            <g className={styles.spidey}>
              <circle cx="0" cy={hy} r="8.1" className={styles.suitRed} />
              <path
                d={`M0 ${hy - 8} L0 ${hy + 8} M-8 ${hy} L8 ${hy} M-5.7 ${hy - 5.7} L5.7 ${hy + 5.7} M5.7 ${hy - 5.7} L-5.7 ${hy + 5.7}`}
                className={styles.suitWeb}
              />
              <circle cx="0" cy={hy} r="4.2" className={styles.suitWebRing} />
              <circle cx="0" cy={hy} r="6.6" className={styles.suitWebRing} />
              <path d={`M-0.6 ${hy - 1.6} Q 1.2 ${hy - 3.6} 2.6 ${hy - 0.6} Q 1.6 ${hy + 1.4} -0.4 ${hy + 0.8} Z`} className={styles.lens} />
              <path d={`M4 ${hy - 0.8} Q 6 ${hy - 3.2} 7.4 ${hy - 0.4} Q 6.6 ${hy + 1.4} 4.4 ${hy + 1} Z`} className={styles.lens} />
            </g>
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
