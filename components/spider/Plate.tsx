import type { SetName } from '@/lib/spider/sets';

type Props = {
  /** The set drawn here (lib/spider/sets.ts). */
  name: SetName;
  className?: string;
  /** Use a still of its own name, where the framing differs from the set's usual one. */
  still?: string;
  ink?: number;
  zoom?: number;
  x?: number;
  y?: number;
  /** Follow the reader through this ancestor, rather than through the plate itself. */
  track?: string;
  /** Hang the drawing on this element: its axis on the centre, scaled to its width. */
  anchor?: string;
  /** Put what stands nearest into this element, in front of the type. */
  over?: string;
};

/**
 * Spider-Verse only: a drawing set into the page. The live one is painted by
 * lib/spider/multiverse.ts; without WebGL the still is shown (and only then downloaded).
 */
export function Plate({ name, className = '', still = name, ink, zoom, x, y, track, anchor, over }: Props) {
  return (
    <div
      className={`spider-only sv-plate ${className}`}
      aria-hidden="true"
      data-plate={name}
      data-still={still}
      data-ink={ink}
      data-zoom={zoom}
      data-x={x}
      data-y={y}
      data-track={track}
      data-anchor={anchor}
      data-over={over}
    >
      <picture>
        <source media="(max-width: 1100px)" srcSet={`/images/multiverse/${still}-m.webp`} />
        <img src={`/images/multiverse/${still}.webp`} alt="" loading="lazy" decoding="async" />
      </picture>
    </div>
  );
}
