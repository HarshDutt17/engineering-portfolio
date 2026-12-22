'use client';

import { useEffect, useRef } from 'react';
import { clamp, motionAllowed, onMotionChange } from '@/lib/motion';
import styles from './IncidentCycle.module.css';

/**
 * Fig. 02: the incident-response lifecycle, drawn like an instrument dial.
 * A conceptual illustration, not a picture of any production system.
 *
 * As the figure crosses the viewport a small signal travels the ring. Each stage
 * lights when the signal reaches it, then settles to olive once passed, and the
 * travelled arc turns olive behind it. It follows the scroll in both directions.
 * With motion paused or reduced it shows the completed cycle, still.
 */

const STAGES = ['Detect', 'Investigate', 'Triage', 'Mitigate', 'Recover', 'Prevent'];
// Rose Riot: what each stage says while the signal is on it.
const SAYS = ['Detected!', 'Investigating…', 'Triaging…', 'Mitigating…', 'Recovered!', 'Prevented.'];
// Gotham Noir: the case-status stamp while the signal is on each stage.
const STAMPS: { text: string; tone: 'alert' | 'amber' | 'gold' }[] = [
  { text: 'Signal detected', tone: 'alert' },
  { text: 'Under investigation', tone: 'amber' },
  { text: 'Triaged', tone: 'amber' },
  { text: 'Contained', tone: 'amber' },
  { text: 'Recovered', tone: 'gold' },
  { text: 'Case closed', tone: 'gold' },
];

const CX = 260;
const CY = 240;
const R = 132;
const TAU = Math.PI * 2;
// Coordinates are rounded so server and browser print identical markup
// (unrounded trig results can differ in the last digit and break hydration).
const r2 = (n: number) => Math.round(n * 100) / 100;
const at = (i: number, r = R): [number, number] => {
  const a = -Math.PI / 2 + (TAU * i) / STAGES.length;
  return [r2(CX + r * Math.cos(a)), r2(CY + r * Math.sin(a))];
};
const ring = `M ${CX} ${CY - R} A ${R} ${R} 0 1 1 ${CX - 0.01} ${CY - R}`;
const CIRC = r2(TAU * R);

export function IncidentCycle({ className }: { className?: string }) {
  const fig = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = fig.current;
    if (!el) return;
    const arc = el.querySelector<SVGPathElement>('[data-arc]');
    const signal = el.querySelector<SVGGElement>('[data-signal]');
    const nodes = Array.from(el.querySelectorAll<SVGGElement>('[data-stage]'));
    const feedback = el.querySelector<SVGPathElement>('[data-feedback]');
    let raf = 0;
    let visible = false;

    const paint = (p: number, live: boolean) => {
      if (arc) arc.style.strokeDashoffset = String(CIRC * (1 - p));
      if (signal) {
        const a = -Math.PI / 2 + TAU * p;
        signal.setAttribute('transform', `translate(${CX + R * Math.cos(a)} ${CY + R * Math.sin(a)})`);
        signal.toggleAttribute('data-on', live && p > 0.001 && p < 0.999);
      }
      const step = 1 / STAGES.length;
      nodes.forEach((n, i) => {
        // A stage is "reached" as the signal arrives, and "done" once it moves on.
        const reached = p >= i * step - 0.004;
        const done = p >= i * step + step * 0.45 || p >= 0.999;
        n.dataset.state = done ? 'done' : reached ? 'active' : 'idle';
      });
      feedback?.toggleAttribute('data-on', p >= 0.999);
    };

    const update = () => {
      raf = 0;
      if (!motionAllowed()) return paint(1, false);
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      // Start as the figure's top passes 85% of the viewport; complete as its
      // bottom passes 45%.
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.4), 0, 1);
      paint(p, true);
    };
    const schedule = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) schedule();
      },
      { rootMargin: '20% 0px' },
    );
    io.observe(el);
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    const off = onMotionChange(() => {
      visible = true;
      schedule();
    });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      off();
    };
  }, []);

  return (
    <figure ref={fig} className={`${styles.figure} ${className ?? ''}`} data-reveal>
      <svg
        viewBox="0 0 520 480"
        className={styles.svg}
        data-mount="loop"
        data-circle={`${CX / 520},${CY / 480},${R / 520}`}
        role="img"
        aria-labelledby="cycle-title cycle-desc"
      >
        <title id="cycle-title">Incident response lifecycle</title>
        <desc id="cycle-desc">
          Six stages on a loop: detect, investigate, triage, mitigate, recover and prevent. Prevention feeds back into
          detection.
        </desc>

        {/* Construction: dial ticks, guide rings and the stage spokes. */}
        <g className={styles.construct} aria-hidden="true">
          {Array.from({ length: 72 }, (_, i) => {
            const a = (TAU * i) / 72;
            const ri = R + 26;
            const ro = R + (i % 6 === 0 ? 34 : 30);
            return (
              <line
                key={i}
                x1={r2(CX + ri * Math.cos(a))}
                y1={r2(CY + ri * Math.sin(a))}
                x2={r2(CX + ro * Math.cos(a))}
                y2={r2(CY + ro * Math.sin(a))}
              />
            );
          })}
          <circle cx={CX} cy={CY} r={R - 46} className={styles.guide} />
          <circle cx={CX} cy={CY} r={6} className={styles.hub} />
          {STAGES.map((_, i) => {
            const [x, y] = at(i, R - 46);
            const [x2, y2] = at(i, R - 10);
            return <line key={i} x1={x} y1={y} x2={x2} y2={y2} className={styles.spoke} />;
          })}
          <text x={CX} y={CY - 16} className={styles.centre}>
            On call
          </text>
          <text x={CX} y={CY + 28} className={styles.centre}>
            Lifecycle
          </text>
        </g>

        {/* The loop, and the travelled part of it. */}
        <path d={ring} className={styles.ring} data-cycle="" />
        <path
          d={ring}
          className={styles.arc}
          data-arc=""
          style={{ strokeDasharray: `${CIRC} ${CIRC}`, strokeDashoffset: 0 }}
        />

        {/* Prevention feeds detection: an inner return path, shown when the loop completes. */}
        <path
          d={`M ${at(5, R - 46)[0]} ${at(5, R - 46)[1]} A ${R - 46} ${R - 46} 0 0 1 ${at(0, R - 46)[0]} ${at(0, R - 46)[1]}`}
          className={styles.feedback}
          data-feedback=""
          data-on=""
        />

        {/* Gotham Noir only: a radar sweep inside the dial. */}
        <g className={`gotham-only ${styles.radar}`} aria-hidden="true">
          <path
            d={`M ${CX} ${CY} L ${CX} ${CY - (R - 46)} A ${R - 46} ${R - 46} 0 0 1 ${r2(CX + (R - 46) * Math.sin(0.6))} ${r2(CY - (R - 46) * Math.cos(0.6))} Z`}
            className={styles.sweep}
          />
        </g>

        {STAGES.map((name, i) => {
          const [x, y] = at(i);
          const [lx, ly] = at(i, R + 50);
          const side = Math.abs(lx - CX) < 4 ? 'middle' : lx > CX ? 'start' : 'end';
          const top = ly < CY - R;
          const say = SAYS[i];
          const bw = Math.round(say.length * 7.6 + 26);
          const bx = side === 'middle' ? lx - bw / 2 : side === 'start' ? lx - 6 : lx - bw + 6;
          const by = (top ? ly - 14 : ly - 6) - 52;
          const stamp = STAMPS[i];
          const sw = Math.round(stamp.text.length * 7.4 + 28);
          return (
            <g
              key={name}
              data-stage=""
              data-state="done"
              data-last={i === STAGES.length - 1 ? '' : undefined}
              className={styles.stage}
            >
              <g className={`riot-only ${styles.bubble}`} aria-hidden="true" style={{ transformOrigin: `${lx}px ${by + 40}px` }}>
                <path
                  d={`M ${bx + 14} ${by} H ${bx + bw - 14} Q ${bx + bw} ${by} ${bx + bw} ${by + 14} V ${by + 18} Q ${bx + bw} ${by + 32} ${bx + bw - 14} ${by + 32} H ${lx + 6} L ${lx - 2} ${by + 42} L ${lx - 4} ${by + 32} H ${bx + 14} Q ${bx} ${by + 32} ${bx} ${by + 18} V ${by + 14} Q ${bx} ${by} ${bx + 14} ${by} Z`}
                />
                <text x={bx + bw / 2} y={by + 21} textAnchor="middle">
                  {say}
                </text>
              </g>
              <g
                className={`gotham-only ${styles.stamp}`}
                data-tone={stamp.tone}
                aria-hidden="true"
                transform={`rotate(-7 ${CX} ${CY + 60})`}
              >
                <rect x={CX - sw / 2} y={CY + 46} width={sw} height={26} />
                <text x={CX} y={CY + 63} textAnchor="middle">
                  {stamp.text}
                </text>
              </g>
              <circle cx={x} cy={y} r={12} className={styles.halo} />
              <circle cx={x} cy={y} r={5} className={styles.node} />
              <text x={lx} y={top ? ly - 14 : ly - 6} textAnchor={side} className={styles.no}>
                {String(i + 1).padStart(2, '0')}
              </text>
              <text x={lx} y={top ? ly + 6 : ly + 14} textAnchor={side} className={styles.name}>
                {name}
              </text>
            </g>
          );
        })}

        {/* Gotham Noir only: the stamp once the loop is complete. */}
        <g className={`gotham-only ${styles.stamp} ${styles.restored}`} data-tone="gold" aria-hidden="true" transform={`rotate(-7 ${CX} ${CY + 60})`}>
          <rect x={CX - 62} y={CY + 46} width={124} height={26} />
          <text x={CX} y={CY + 63} textAnchor="middle">
            Restored
          </text>
        </g>

        <g data-signal="" className={styles.signal} transform={`translate(${CX} ${CY - R})`}>
          <circle r={9} className={styles.signalHalo} />
          <circle r={3.5} className={styles.signalDot} />
        </g>
      </svg>
      <figcaption className={styles.caption}>
        <span>Fig. 02</span> The incident lifecycle, as a loop: what prevention learns feeds the next detection.
        Conceptual.
      </figcaption>
    </figure>
  );
}
