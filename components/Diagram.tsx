'use client';

import { useEffect, useRef } from 'react';
import type { Diagram as DiagramData, DiagramEdge, DiagramNode } from '@/content/work';
import styles from './Diagram.module.css';

const H = 72; // node height
const DEFAULT_W = 168;

type Pt = { x: number; y: number };

function anchor(n: DiagramNode, side: 'r' | 'l' | 't' | 'b'): Pt {
  const w = n.w ?? DEFAULT_W;
  switch (side) {
    case 'r':
      return { x: n.x + w, y: n.y + H / 2 };
    case 'l':
      return { x: n.x, y: n.y + H / 2 };
    case 't':
      return { x: n.x + w / 2, y: n.y };
    case 'b':
      return { x: n.x + w / 2, y: n.y + H };
  }
}

/** Orthogonal path between two node sides, with a small gap at each end. */
function route(a: DiagramNode, b: DiagramNode, e: DiagramEdge) {
  const fs = e.fromSide ?? 'r';
  const ts = e.toSide ?? 'l';
  const s = anchor(a, fs);
  const t = anchor(b, ts);
  const gap = 6;
  if (fs === 'r') s.x += gap;
  if (fs === 'l') s.x -= gap;
  if (fs === 'b') s.y += gap;
  if (fs === 't') s.y -= gap;
  if (ts === 'l') t.x -= gap + 4;
  if (ts === 'r') t.x += gap + 4;
  if (ts === 't') t.y -= gap + 4;
  if (ts === 'b') t.y += gap + 4;

  const horizontal = fs === 'r' || fs === 'l';
  let d: string;
  let mid: Pt;
  if (horizontal && (ts === 'l' || ts === 'r')) {
    if (Math.abs(s.y - t.y) < 1) {
      d = `M${s.x} ${s.y} H${t.x}`;
      mid = { x: (s.x + t.x) / 2, y: s.y };
    } else {
      const mx = Math.round((s.x + t.x) / 2);
      d = `M${s.x} ${s.y} H${mx} V${t.y} H${t.x}`;
      mid = { x: mx, y: (s.y + t.y) / 2 };
    }
  } else if (!horizontal && (ts === 't' || ts === 'b')) {
    if (Math.abs(s.x - t.x) < 1) {
      d = `M${s.x} ${s.y} V${t.y}`;
      mid = { x: s.x, y: (s.y + t.y) / 2 };
    } else {
      const my = Math.round((s.y + t.y) / 2);
      d = `M${s.x} ${s.y} V${my} H${t.x} V${t.y}`;
      mid = { x: (s.x + t.x) / 2, y: my };
    }
  } else if (horizontal) {
    d = `M${s.x} ${s.y} H${t.x} V${t.y}`;
    mid = { x: t.x, y: (s.y + t.y) / 2 };
  } else {
    d = `M${s.x} ${s.y} V${t.y} H${t.x}`;
    mid = { x: (s.x + t.x) / 2, y: t.y };
  }
  return { d, mid, vertical: !horizontal && (ts === 't' || ts === 'b') };
}

export function Diagram({ data, id }: { data: DiagramData; id: string }) {
  const ref = useRef<HTMLElement>(null);
  const byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const start = async () => {
      if (!document.documentElement.classList.contains('motion')) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 55%', scrub: 0.6 },
        });
        const shown = new Set<string>();
        const showNode = (nid: string) => {
          if (shown.has(nid)) return;
          shown.add(nid);
          tl.fromTo(
            el.querySelector(`[data-node="${nid}"]`),
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.5 },
          );
        };
        data.edges.forEach((e, i) => {
          showNode(e.from);
          const path = el.querySelector<SVGPathElement>(`[data-edge="${i}"] path`);
          const label = el.querySelector(`[data-edge="${i}"] text`);
          if (path) {
            // Arrowheads appear only once their line has finished drawing.
            const marker = path.getAttribute('marker-end');
            gsap.set(path, { attr: { 'marker-end': 'none' } });
            if (e.dashed) {
              tl.fromTo(path, { opacity: 0 }, { opacity: 1, duration: 0.5 });
            } else {
              const len = path.getTotalLength();
              tl.fromTo(
                path,
                { strokeDasharray: len, strokeDashoffset: len },
                { strokeDashoffset: 0, duration: 0.7 },
              );
            }
            if (marker) tl.set(path, { attr: { 'marker-end': marker } });
          }
          if (label) tl.fromTo(label, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '<0.3');
          showNode(e.to);
        });
        data.nodes.forEach((n) => showNode(n.id));
      }, el);

      cleanup = () => ctx.revert();
    };

    start();
    const onMotion = (ev: Event) => {
      if ((ev as CustomEvent<boolean>).detail) start();
      else {
        cleanup?.();
        cleanup = undefined;
      }
    };
    window.addEventListener('motionchange', onMotion);
    return () => {
      cancelled = true;
      window.removeEventListener('motionchange', onMotion);
      cleanup?.();
    };
  }, [data]);

  const markerId = `arrow-${id}`;

  return (
    <figure className={styles.figure} ref={ref}>
      <div className={styles.canvas}>
        <svg
          viewBox={`-8 -8 ${data.width + 16} ${data.height + 16}`}
          className={styles.svg}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 1 L9 5 L0 9" className={styles.arrow} />
            </marker>
          </defs>

          {data.edges.map((e, i) => {
            const a = byId[e.from];
            const b = byId[e.to];
            if (!a || !b) return null;
            const r = route(a, b, e);
            return (
              <g key={i} data-edge={i} className={e.dashed ? styles.edgeMuted : styles.edge}>
                <path d={r.d} markerEnd={`url(#${markerId})`} />
                {e.label && (
                  <text
                    x={r.vertical ? r.mid.x + 12 : r.mid.x}
                    y={r.vertical ? r.mid.y + 4 : r.mid.y - 10}
                    textAnchor={r.vertical ? 'start' : 'middle'}
                    className={styles.edgeLabel}
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {data.nodes.map((n) => {
            const w = n.w ?? DEFAULT_W;
            return (
              <g
                key={n.id}
                data-node={n.id}
                className={`${styles.node} ${n.tone === 'accent' ? styles.accent : ''} ${n.tone === 'muted' ? styles.muted : ''}`}
              >
                <rect x={n.x} y={n.y} width={w} height={H} />
                {n.tone === 'accent' && <rect x={n.x} y={n.y} width={4} height={H} className={styles.tick} />}
                <text x={n.x + 16} y={n.y + (n.sub ? 30 : 41)} className={styles.nodeLabel}>
                  {n.label}
                </text>
                {n.sub && (
                  <text x={n.x + 16} y={n.y + 52} className={styles.nodeSub}>
                    {n.sub}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <ol className={styles.steps}>
        {data.steps.map((s, i) => (
          <li key={i}>
            <span className={styles.stepNo}>{String(i + 1).padStart(2, '0')}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <figcaption className={styles.caption}>{data.caption}</figcaption>
    </figure>
  );
}
