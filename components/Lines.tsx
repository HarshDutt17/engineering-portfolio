import type { ElementType, ReactNode } from 'react';

type Props = {
  as?: ElementType;
  lines: ReactNode[];
  className?: string;
  id?: string;
  /** Delay offset (in steps) added to each line's stagger index. */
  offset?: number;
  /** Use the scroll reveal (default) or leave animation to the parent. */
  reveal?: boolean;
  /** Inflection of the reveal: rise (default), tilt, or wipe. */
  variant?: 'rise' | 'tilt' | 'wipe';
};

/** Headline set line by line; each line rises from behind its own mask. */
export function Lines({ as: Tag = 'h2', lines, className, id, offset = 0, reveal = true, variant }: Props) {
  return (
    <Tag
      className={className}
      id={id}
      data-reveal={reveal ? 'lines' : undefined}
      data-variant={variant && variant !== 'rise' ? variant : undefined}
    >
      {lines.map((line, i) => (
        <span className="ln" key={i}>
          <span style={{ ['--i' as string]: i + offset }}>{line}</span>
        </span>
      ))}
    </Tag>
  );
}
