'use client';

import { useEffect, useRef, useState } from 'react';
import { NODE_H, type Diagram as DiagramData, type DiagramEdge, type DiagramNode, type EdgeKind } from '@/content/diagrams';
import styles from './Diagram.module.css';

const DEFAULT_W = 196;
const GROUP_PAD_X = 18;
const GROUP_PAD_TOP = 30;
const GROUP_PAD_BOTTOM = 18;

type Pt = { x: number; y: number };
type Side = 'r' | 'l' | 't' | 'b';

function anchor(n: DiagramNode, side: Side): Pt {
  const w = n.w ?? DEFAULT_W;
  switch (side) {
    case 'r':
      return { x: n.x + w, y: n.y + NODE_H / 2 };
    case 'l':
      return { x: n.x, y: n.y + NODE_H / 2 };
    case 't':
      return { x: n.x + w / 2, y: n.y };
    case 'b':
      return { x: n.x + w / 2, y: n.y + NODE_H };
  }
}

type Label = { x: number; y: number; anchor: 'start' | 'middle' | 'end' };

/**
 * Orthogonal route between two node sides with a small gap at each end, plus a
 * label position chosen for the route's shape so labels sit in empty space:
 * straight horizontal → centred above; straight vertical → right of the line;
 * H-V-H → left of the vertical run; V-H-V / H-V → above the horizontal run;
 * V-H → right of the vertical run.
 */
function route(a: DiagramNode, b: DiagramNode, e: DiagramEdge): { d: string; label: Label } {
  const fs = e.fromSide ?? 'r';
  const ts = e.toSide ?? 'l';
  const s = anchor(a, fs);
  const t = anchor(b, ts);
  const gap = 6;
  const head = 10;
  if (fs === 'r') s.x += gap;
  if (fs === 'l') s.x -= gap;
  if (fs === 'b') s.y += gap;
  if (fs === 't') s.y -= gap;
  if (ts === 'l') t.x -= head;
  if (ts === 'r') t.x += head;
  if (ts === 't') t.y -= head;
  if (ts === 'b') t.y += head;

  const fromH = fs === 'r' || fs === 'l';
  const toH = ts === 'r' || ts === 'l';

  if (fromH && toH) {
    if (Math.abs(s.y - t.y) < 1) {
      return { d: `M${s.x} ${s.y} H${t.x}`, label: { x: (s.x + t.x) / 2, y: s.y - 9, anchor: 'middle' } };
    }
    const mx = Math.round((s.x + t.x) / 2);
    return {
      d: `M${s.x} ${s.y} H${mx} V${t.y} H${t.x}`,
      label: { x: mx - 8, y: (s.y + t.y) / 2 + 4, anchor: 'end' },
    };
  }
  if (!fromH && !toH) {
    if (Math.abs(s.x - t.x) < 1) {
      const left = e.labelSide === 'left';
      return {
        d: `M${s.x} ${s.y} V${t.y}`,
        label: { x: s.x + (left ? -10 : 10), y: (s.y + t.y) / 2 + 4, anchor: left ? 'end' : 'start' },
      };
    }
    const my = Math.round((s.y + t.y) / 2);
    return { d: `M${s.x} ${s.y} V${my} H${t.x} V${t.y}`, label: { x: (s.x + t.x) / 2, y: my - 9, anchor: 'middle' } };
  }
  if (fromH) {
    return { d: `M${s.x} ${s.y} H${t.x} V${t.y}`, label: { x: (s.x + t.x) / 2, y: s.y - 9, anchor: 'middle' } };
  }
  return { d: `M${s.x} ${s.y} V${t.y} H${t.x}`, label: { x: s.x + 10, y: (s.y + t.y) / 2, anchor: 'start' } };
}

const KIND_LABEL: Record<EdgeKind, string> = {
  data: 'Data / request flow',
  dependency: 'Dependency or lookup',
  recovery: 'Failure handling / recovery',
};

export function Diagram({ data, id, stack }: { data: DiagramData; id: string; stack?: string[] }) {
  const ref = useRef<HTMLElement>(null);
  const byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
  const kinds = Array.from(new Set(data.edges.map((e) => e.kind ?? 'data')));
  const hasExternal = data.nodes.some((n) => n.tone === 'external');

  // Hovering a component traces its connections: its edges and neighbours stay,
  // everything else steps back.
  const [focus, setFocus] = useState<string | null>(null);
  const near = new Set<string>();
  if (focus) {
    near.add(focus);
    for (const e of data.edges) {
      if (e.from === focus) near.add(e.to);
      if (e.to === focus) near.add(e.from);
    }
  }
  const onOver = (ev: React.PointerEvent) => {
    if (ev.pointerType !== 'mouse') return;
    const n = (ev.target as Element).closest('[data-node]');
    setFocus(n ? n.getAttribute('data-node') : null);
  };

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
          scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 60%', scrub: 0.6 },
        });
        tl.fromTo(el.querySelectorAll('[data-group]'), { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.1 });
        const shown = new Set<string>();
        const showNode = (nid: string) => {
          if (shown.has(nid)) return;
          shown.add(nid);
          tl.fromTo(el.querySelector(`[data-node="${nid}"]`), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45 });
        };
        data.edges.forEach((e, i) => {
          showNode(e.from);
          const path = el.querySelector<SVGPathElement>(`[data-edge="${i}"] path`);
          const label = el.querySelector(`[data-edge="${i}"] text`);
          if (path) {
            // Arrowheads appear only once their line has finished drawing.
            const marker = path.getAttribute('marker-end');
            gsap.set(path, { attr: { 'marker-end': 'none' } });
            if ((e.kind ?? 'data') !== 'data') {
              tl.fromTo(path, { opacity: 0 }, { opacity: 1, duration: 0.45 });
            } else {
              const len = path.getTotalLength();
              tl.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.6 });
            }
            if (marker) tl.set(path, { attr: { 'marker-end': marker } });
          }
          if (label) tl.fromTo(label, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '<0.2');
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

  // Rose Riot / Gotham Noir: the hovered component's note, written from the diagram's
  // own data (its label, sub-label and connections), so it can't drift from the drawing.
  const VB = { x: -30, y: -6, w: data.width + 60, h: data.height + 26 };
  const note = (() => {
    const n = focus ? byId[focus] : null;
    if (!n) return null;
    const lower = (t?: string) => (t ? ` (${t.toLowerCase()})` : '');
    const out = data.edges.filter((e) => e.from === n.id && byId[e.to]).map((e) => `→ ${byId[e.to].label}${lower(e.label)}`);
    const inn = data.edges.filter((e) => e.to === n.id && byId[e.from]).map((e) => `← ${byId[e.from].label}${lower(e.label)}`);
    const w = n.w ?? DEFAULT_W;
    // Nodes near the top open their note below, so it isn't clipped by the frame.
    const below = n.y - VB.y < VB.h * 0.3;
    return {
      n,
      below,
      lines: [...inn, ...out].slice(0, 4),
      left: ((n.x + w / 2 - VB.x) / VB.w) * 100,
      top: ((below ? n.y + NODE_H : n.y) - VB.y) / VB.h * 100,
    };
  })();

  const marker = (k: EdgeKind) => `arrow-${id}-${k}`;
  const titleId = `${id}-diagram-title`;
  const descId = `${id}-diagram-steps`;

  return (
    <figure className={styles.figure} ref={ref} aria-labelledby={titleId}>
      <div
        className={styles.scroller}
        tabIndex={0}
        role="region"
        aria-label={`${data.caption}. Scrollable diagram`}
        data-cursor="Explore"
      >
        <div className={styles.canvas}>
          {/* Rose Riot / Gotham Noir only: the stack, as stickers (rose) or a spec line (gotham). */}
          {stack && stack.length > 0 && (
            <ul className={`themed-extra ${styles.stack}`} aria-hidden="true">
              {stack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <div className={styles.plot}>
          {note && (
            <div
              className={`themed-extra ${styles.note}`}
              data-below={note.below ? '' : undefined}
              aria-hidden="true"
              style={{ left: `${note.left}%`, top: `${note.top}%` }}
            >
              <strong>{note.n.label}</strong>
              {note.n.sub && <span className={styles.noteSub}>{note.n.sub}</span>}
              {note.lines.map((l) => (
                <span key={l} className={styles.noteLine}>
                  {l}
                </span>
              ))}
            </div>
          )}
          <svg
            viewBox={`-30 -6 ${data.width + 60} ${data.height + 26}`}
            className={styles.svg}
            role="img"
            aria-labelledby={titleId}
            aria-describedby={descId}
            data-focus={focus ? '' : undefined}
            onPointerOver={onOver}
            onPointerLeave={() => setFocus(null)}
          >
            <defs>
              {(['data', 'dependency', 'recovery'] as EdgeKind[]).map((k) => (
                <marker
                  key={k}
                  id={marker(k)}
                  viewBox="0 0 10 10"
                  refX="1"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path d="M0 1 L9 5 L0 9" className={`${styles.arrow} ${styles[`arrow_${k}`]}`} />
                </marker>
              ))}
            </defs>

            {data.groups?.map((g) => {
              const members = g.nodes.map((nid) => byId[nid]).filter(Boolean);
              const x1 = Math.min(...members.map((n) => n.x)) - GROUP_PAD_X;
              const y1 = Math.min(...members.map((n) => n.y)) - GROUP_PAD_TOP;
              const x2 = Math.max(...members.map((n) => n.x + (n.w ?? DEFAULT_W))) + GROUP_PAD_X;
              const y2 = Math.max(...members.map((n) => n.y + NODE_H)) + GROUP_PAD_BOTTOM;
              return (
                <g key={g.label} data-group className={styles.group}>
                  <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} rx={3} />
                  <text
                    x={g.labelAlign === 'end' ? x2 - 12 : x1 + 12}
                    y={y1 + 18}
                    textAnchor={g.labelAlign === 'end' ? 'end' : 'start'}
                  >
                    {g.label}
                  </text>
                </g>
              );
            })}

            {data.edges.map((e, i) => {
              const a = byId[e.from];
              const b = byId[e.to];
              if (!a || !b) return null;
              const kind = e.kind ?? 'data';
              const r = route(a, b, e);
              return (
                <g
                  key={i}
                  data-edge={i}
                  className={`${styles.edge} ${styles[`edge_${kind}`]} ${
                    focus ? (e.from === focus || e.to === focus ? styles.hot : styles.dim) : ''
                  }`}
                >
                  <path d={r.d} markerEnd={`url(#${marker(kind)})`} />
                  {kind === 'data' && (
                    <circle
                      r={3}
                      className={`gotham-only ${styles.pulse}`}
                      style={{ offsetPath: `path('${r.d}')`, animationDelay: `${(i * 0.7) % 4}s` }}
                    />
                  )}
                  {e.label && (
                    <text x={r.label.x} y={r.label.y} textAnchor={r.label.anchor} className={styles.edgeLabel}>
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
                  data-cursor=""
                  className={`${styles.node} ${n.tone ? styles[n.tone] : ''} ${
                    focus ? (n.id === focus ? styles.hot : near.has(n.id) ? '' : styles.dim) : ''
                  }`}
                >
                  <rect x={n.x} y={n.y} width={w} height={NODE_H} />
                  {n.tone === 'accent' && <rect x={n.x} y={n.y} width={4} height={NODE_H} className={styles.tick} />}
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
        </div>
      </div>

      <ul className={styles.legend} aria-label="Legend">
        {kinds.map((k) => (
          <li key={k}>
            <svg width="34" height="10" aria-hidden="true" className={`${styles.edge} ${styles[`edge_${k}`]}`}>
              <path d="M1 5 H33" />
            </svg>
            {KIND_LABEL[k]}
          </li>
        ))}
        {hasExternal && (
          <li>
            <span className={styles.swatchExternal} aria-hidden="true" />
            Outside the system
          </li>
        )}
        <li>
          <span className={styles.swatchGroup} aria-hidden="true" />
          System boundary
        </li>
      </ul>

      <ol className={styles.steps} id={descId}>
        {data.steps.map((s, i) => (
          <li key={i}>
            <span className={styles.stepNo}>{String(i + 1).padStart(2, '0')}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <figcaption className={styles.caption} id={titleId}>
        {data.caption}
        {data.illustrative && (
          <span className={styles.illustrative}>
            Illustrative: simplified and generalised, not the production design.
          </span>
        )}
      </figcaption>
    </figure>
  );
}
