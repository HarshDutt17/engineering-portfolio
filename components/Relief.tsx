import { NODE_H, NODE_W } from '@/content/diagrams';
import type { CaseStudy } from '@/content/portfolio';
import styles from './Relief.module.css';

/**
 * Dark only: a case study's architecture as a physical relief. This lays out the
 * labels; the live scene measures them and machines a plate under each one
 * (lib/infrastructure/world.ts). Without the scene they are drawn as outlines.
 * Decorative repeat of the full diagram on the case-study page, so hidden from AT.
 */
export function Relief({ cs }: { cs: CaseStudy }) {
  const d = cs.diagram;
  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;
  return (
    <div
      className={`dark-only ${styles.relief}`}
      style={{ aspectRatio: `${d.width} / ${d.height}` }}
      aria-hidden="true"
      data-mount="relief"
      data-case={cs.id}
    >
      {d.nodes.map((n) => (
        <p
          key={n.id}
          className={styles.node}
          data-tone={n.tone}
          style={{ left: pct(n.x, d.width), top: pct(n.y, d.height), width: pct(n.w ?? NODE_W, d.width), height: pct(NODE_H, d.height) }}
        >
          <span className={styles.label}>{n.label}</span>
          {n.sub && <span className={styles.sub}>{n.sub}</span>}
        </p>
      ))}
    </div>
  );
}
