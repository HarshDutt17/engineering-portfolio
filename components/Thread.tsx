'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chapters } from '@/content/portfolio';
import { clamp, motionAllowed, onMotionChange } from '@/lib/motion';
import { CeramicDefs, Toy } from './crew/Toy';
import crew from './crew/Crew.module.css';
import styles from './Thread.module.css';

/**
 * The Kinetic Thread: one continuous satin-metal line through the homepage.
 * It begins under "Gurugram, India" as three strands that gather into one, passes
 * between the sculpture and the portrait, slips between the contents, then runs
 * down the outer right margin past each chapter: a gentle wave through Experience,
 * fine strands that part and rejoin beside the project index, a straight, precise
 * run with a signal node through On Call, a softer curve through About, and a
 * small closing loop that resolves into a metallic point at Contact.
 *
 * The route is measured from the page, never guessed, so the line stays in empty
 * space: it is recomputed on resize and whenever the page height changes. It draws
 * itself as you scroll (static and complete when motion is paused or reduced).
 * Hidden below 900px, where the margin is too narrow to carry it.
 */

type Pt = [number, number];
type Marker = { x: number; y: number; no: string };
type Geometry = {
  w: number;
  h: number;
  top: number;
  main: string;
  strands: string[];
  markers: Marker[];
  node: Pt | null;
  end: Pt;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Catmull-Rom through the points, written as cubic Béziers. */
function smooth(pts: Pt[]): string {
  if (pts.length < 2) return '';
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

function docRect(el: Element) {
  const r = el.getBoundingClientRect();
  return { l: r.left + scrollX, r: r.right + scrollX, t: r.top + scrollY, b: r.bottom + scrollY, w: r.width, h: r.height };
}

function measure(): Geometry | null {
  const W = document.documentElement.clientWidth;
  if (W < 900) return null;
  const q = (s: string) => document.querySelector(s);
  const sculpture = q('[data-sculpture]');
  const toc = q('nav[aria-label="Chapters"]');
  const intro = q('section[aria-label="Introduction"]');
  const wrap = q('#ledger .wrap');
  const mail = q('#contact [data-thread-end]');
  const ids = ['ledger', 'work', 'on-call', 'about', 'contact'] as const;
  const secs = ids.map((id) => document.getElementById(id));
  if (!sculpture || !toc || !intro || !wrap || !mail || secs.some((s) => !s)) return null;

  // The lane: the middle of the outer right margin, kept clear of the content edge.
  const wr = wrap.getBoundingClientRect();
  const contentRight = wr.right - parseFloat(getComputedStyle(wrap).paddingRight);
  const space = W - contentRight;
  if (space < 28) return null;
  const lane = contentRight + Math.min(space * 0.5, 80);
  const A = Math.min(space * 0.3, 24);

  // --- Hero: the thread begins just under the rule below "Gurugram, India", as
  // three fine strands that gather into one line, then passes down the channel
  // between the sculpture and the portrait.
  const S = docRect(sculpture);
  const place = q('#top [data-meta-mid]');
  if (!place || !place.parentElement) return null;
  const ox = (() => {
    const r = docRect(place);
    const range = document.createRange();
    range.selectNodeContents(place);
    const ink = range.getBoundingClientRect();
    return ink.width ? ink.left + scrollX + ink.width / 2 : r.l + r.w / 2;
  })();
  const origin: Pt = [ox, docRect(place.parentElement).b + 3];
  const portrait = q('#top figure');
  const P = portrait ? docRect(portrait) : { l: W, t: S.t, b: S.b };
  const objectRight = S.r - S.w * 0.04;
  const cx = P.l - objectRight > 28 ? (objectRight + P.l) / 2 : P.l - 14;
  const join: Pt = [cx, Math.max(origin[1] + 160, S.t + S.h * 0.22)];
  // An S-curve: leaves the rule heading down, arrives in the channel heading down.
  const dy = join[1] - origin[1];
  const c1: Pt = [origin[0], origin[1] + dy * 0.6];
  const c2: Pt = [join[0], join[1] - dy * 0.6];
  const head: Pt[] = [];
  const cubic = (t: number): Pt => {
    const u = 1 - t;
    return [
      u ** 3 * origin[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * join[0],
      u ** 3 * origin[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * join[1],
    ];
  };
  for (let i = 0; i <= 16; i++) head.push(cubic(i / 16));
  const strandHead = (side: number) =>
    smooth(head.map(([x, y], i) => [x + side * 9 * Math.sin((Math.PI * i) / 16) ** 1.2, y] as Pt));
  const exit: Pt = [cx, Math.min(S.b - S.h * 0.08, P.b - 24)];

  // --- Through the contents row, in the gap nearest the channel.
  const N = docRect(toc);
  const labels = Array.from(toc.querySelectorAll('li a > span:last-child')).map(docRect);
  const row = labels.filter((l) => Math.abs(l.t - labels[0].t) < 4);
  let gx = exit[0];
  let best = Infinity;
  for (let i = 0; i < row.length - 1; i++) {
    const mid = (row[i].r + row[i + 1].l) / 2;
    const gap = row[i + 1].l - row[i].r;
    if (gap > 40 && Math.abs(mid - exit[0]) < best) {
      best = Math.abs(mid - exit[0]);
      gx = mid;
    }
  }
  const I = docRect(intro);
  const introText = parseFloat(getComputedStyle(intro).paddingTop) || 48;
  const sweepY = N.b + (I.t + introText - N.b) * 0.55;

  const T = secs.map((s) => docRect(s!).t);
  const tops = Object.fromEntries(ids.map((id, i) => [id, T[i]])) as Record<(typeof ids)[number], number>;
  const M = docRect(mail);
  const yEnd = M.t + M.h * 0.5;
  const index = q('#work ol');
  const L = index ? docRect(index) : null;
  const cases = Array.from(document.querySelectorAll('#work article')).map((a) => docRect(a).t);

  // Offset from the lane by chapter. Each wave is enveloped to zero at chapter
  // boundaries, so the line passes every chapter mark exactly on the lane.
  const env = (y: number, a: number, b: number) => Math.sin(Math.PI * clamp((y - a) / (b - a), 0, 1));
  const offset = (y: number) => {
    if (y < tops.ledger) return A * 0.7 * env(y, sweepY, tops.ledger) * Math.sin((y - sweepY) / 90);
    if (y < tops.work) return A * env(y, tops.ledger, tops.work) * Math.sin((y - tops.ledger) / 170);
    if (y < tops['on-call']) {
      let o = A * 0.75 * env(y, tops.work, tops['on-call']) * Math.sin((y - tops.work) / 240);
      // A gentle swell outward beside each project.
      for (const c of cases) o += A * 0.55 * Math.exp(-(((y - c) / 110) ** 2));
      return o;
    }
    if (y < tops.about) return 0; // On Call: straight and precise
    if (y < tops.contact) return A * 1.1 * env(y, tops.about, tops.contact) * Math.sin((y - tops.about) / 300);
    return 0;
  };

  const main: Pt[] = [...head, [cx, (join[1] + exit[1]) / 2], exit, [gx + (exit[0] - gx) * 0.25, N.t - 14], [gx, N.t - 2], [gx, N.b + 4]];
  main.push([gx + (lane - gx) * 0.55, sweepY + 6], [lane - 4, sweepY + 46]);
  for (let y = sweepY + 90; y < yEnd - 24; y += 36) main.push([lane + offset(y), y]);
  // The close: one small loop around the line, spiralling into a metallic point.
  const rl = Math.min(10, space * 0.2);
  main.push([lane, yEnd - rl - 26], [lane, yEnd - rl]);
  for (let i = 1; i <= 40; i++) {
    const turn = i / 40; // a full turn, then half a turn more while closing in
    const a = -Math.PI / 2 + Math.PI * 3 * turn;
    const r = turn <= 2 / 3 ? rl : rl * (1 - (turn - 2 / 3) * 3);
    main.push([lane + r * Math.cos(a), yEnd + r * Math.sin(a)]);
  }
  const end: Pt = [lane, yEnd];

  // Selected Work: two fine strands part from the line beside the index and rejoin.
  const strands: string[] = [strandHead(-1), strandHead(1)];
  if (L) {
    for (const side of [-1, 1]) {
      const pts: Pt[] = [];
      for (let y = L.t; y <= L.b; y += 18) {
        const t = (y - L.t) / (L.b - L.t);
        pts.push([lane + offset(y) + side * Math.min(A * 0.55, 10) * Math.sin(Math.PI * t) ** 1.4, y]);
      }
      pts.push([lane + offset(L.b), L.b]);
      strands.push(smooth(pts));
    }
  }

  const markers: Marker[] = chapters
    .filter((c) => ids.includes(c.id as (typeof ids)[number]))
    .map((c) => {
      const label = document.querySelector(`#${c.id} [data-reveal="label"]`);
      const y = label ? docRect(label).t + docRect(label).h / 2 : tops[c.id as (typeof ids)[number]];
      return { x: lane + offset(y), y, no: c.no };
    });
  const oc = markers.find((m) => m.no === chapters.find((c) => c.id === 'on-call')?.no);

  return {
    w: W,
    h: Math.ceil(end[1] + 40),
    top: origin[1],
    main: smooth(main),
    strands,
    markers,
    node: oc ? [oc.x, oc.y + 64] : null,
    end,
  };
}

/**
 * For a path: a fine polyline along it (x, y, length so far) and, for each
 * point, the lowest y reached so far. Used to find how much of the line to draw
 * for a scroll position, and where the climber sits.
 *
 * Built from the path's own cubic Béziers (it is always "M … C … C …", from
 * smooth()), not by sampling the DOM: getPointAtLength() on a page-long path
 * cost seconds of main thread. One getTotalLength() call scales the result to
 * the browser's exact length, so the dash offsets match what it draws.
 */
type Table = { x: Float32Array; y: Float32Array; len: Float32Array; maxY: Float32Array; total: number; el: SVGPathElement };

function tableFor(el: SVGPathElement): Table {
  const nums = (el.getAttribute('d') ?? '').match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
  const STEPS = 16; // per Bézier segment; segments are ~36px, so a point every ~2px
  const segs = Math.max(0, Math.floor((nums.length - 2) / 6));
  const n = segs * STEPS + 1;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const len = new Float32Array(n);
  const maxY = new Float32Array(n);
  let px = nums[0] ?? 0;
  let py = nums[1] ?? 0;
  x[0] = px;
  y[0] = py;
  let k = 1;
  let acc = 0;
  for (let s = 0; s < segs; s++) {
    const o = 2 + s * 6;
    const [x1, y1, x2, y2, x3, y3] = nums.slice(o, o + 6);
    const x0 = px;
    const y0 = py;
    for (let i = 1; i <= STEPS; i++) {
      const t = i / STEPS;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      const qx = a * x0 + b * x1 + c * x2 + d * x3;
      const qy = a * y0 + b * y1 + c * y2 + d * y3;
      acc += Math.hypot(qx - px, qy - py);
      x[k] = qx;
      y[k] = qy;
      len[k] = acc;
      px = qx;
      py = qy;
      k++;
    }
  }
  const total = el.getTotalLength();
  const scale = acc > 0 ? total / acc : 1;
  let m = -Infinity;
  for (let i = 0; i < n; i++) {
    len[i] *= scale;
    m = Math.max(m, y[i]);
    maxY[i] = m;
  }
  el.style.strokeDasharray = `${total} ${total}`;
  return { x, y, len, maxY, total, el };
}

/** The point at a drawn length, interpolated along the table's polyline. */
function pointAt(t: Table, l: number) {
  const last = t.len.length - 1;
  if (l <= 0) return { x: t.x[0], y: t.y[0] };
  if (l >= t.len[last]) return { x: t.x[last], y: t.y[last] };
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.len[mid] <= l) lo = mid;
    else hi = mid;
  }
  const f = (l - t.len[lo]) / Math.max(1e-6, t.len[hi] - t.len[lo]);
  return { x: t.x[lo] + (t.x[hi] - t.x[lo]) * f, y: t.y[lo] + (t.y[hi] - t.y[lo]) * f };
}

function drawnAt(t: Table, y: number) {
  let lo = 0;
  let hi = t.maxY.length - 1;
  if (y < t.maxY[0]) return 0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t.maxY[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return t.len[lo];
}

export function Thread() {
  const [g, setG] = useState<Geometry | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const t0 = useRef(0);
  const tables = useRef<Table[]>([]);
  const raf = useRef(0);
  const climbY = useRef<number | null>(null);

  // update() schedules its own next frame while the line is drawing in or the
  // climber is moving; it does so through a ref, so it always runs the latest version.
  const updateRef = useRef<() => void>(() => {});
  const next = useCallback(() => updateRef.current(), []);
  const update = useCallback(() => {
    raf.current = 0;
    const root = svg.current;
    if (!root) return;
    const live = motionAllowed();
    let tip = scrollY + innerHeight * 0.78;
    // On arrival the thread draws itself down from Gurugram, then follows the scroll.
    if (live && g) {
      const seen = document.documentElement.classList.contains('seen');
      const k = clamp((performance.now() - t0.current - (seen ? 250 : 1100)) / 2400, 0, 1);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      if (k < 1) raf.current = requestAnimationFrame(next);
      tip = g.top + (tip - g.top) * e;
    }
    for (const t of tables.current) {
      t.el.style.strokeDashoffset = live ? String(t.total - drawnAt(t, tip)) : '0';
    }
    root.querySelectorAll<SVGGElement>('[data-at]').forEach((m) => {
      m.toggleAttribute('data-on', !live || Number(m.dataset.at) < tip);
    });

    // The climber: Gemini lets itself down the thread as the page scrolls, a
    // little behind the reader, and climbs back up when the reader goes back.
    const climber = root.querySelector<SVGGElement>('[data-climber]');
    const main = tables.current[0];
    if (climber && main && g) {
      const top = g.top + 70;
      const bottom = g.end[1] - 70;
      const max = document.documentElement.scrollHeight - innerHeight;
      // Stays in view: from a quarter of the way down the screen at the top of
      // the page to three quarters by the end, so it seems to make its way down.
      const p = clamp(scrollY / Math.max(1, max), 0, 1);
      const target = live ? clamp(scrollY + innerHeight * (0.24 + 0.5 * p), top, bottom) : top;
      if (climbY.current === null || !live) climbY.current = target;
      else climbY.current += (target - climbY.current) * 0.11;
      // Never lag far enough to leave the screen.
      climbY.current = clamp(climbY.current, scrollY + 96, scrollY + innerHeight * 0.8);
      if (!live) climbY.current = target;
      const y = climbY.current;
      const len = drawnAt(main, y);
      const a = pointAt(main, len);
      const b = pointAt(main, Math.min(main.total, len + 6));
      const tilt = clamp((-Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI, -12, 12);
      climber.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${tilt.toFixed(1)})`);
      climber.toggleAttribute('data-on', !live || y < tip - 20);
      // Down: it slides, like a fireman's pole. Up: it climbs back, hand over hand.
      const moving = live && Math.abs(target - y) > 0.6;
      const down = target > y;
      const toy = climber.querySelector<SVGGElement>('[data-who]');
      if (toy) toy.dataset.pose = !moving ? 'hang' : down ? 'slide' : 'climb';
      climber.toggleAttribute('data-sliding', moving && down);
      if (moving && !raf.current) raf.current = requestAnimationFrame(next);
    }
  }, [g, next]);

  // A layout effect, declared before the one that first calls update(), so the ref
  // is current before any frame it schedules can run.
  useLayoutEffect(() => {
    updateRef.current = update;
  }, [update]);

  const schedule = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(update);
  }, [update]);

  // Measure now, after fonts, after the intro settles, and whenever layout changes.
  useEffect(() => {
    let t = 0;
    t0.current = performance.now();
    // Keep the previous geometry (and skip the re-render) when nothing moved.
    const run = () => {
      const next = measure();
      setG((prev) => (prev && next && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const later = () => {
      clearTimeout(t);
      t = window.setTimeout(run, 160);
    };
    run();
    document.fonts?.ready.then(run);
    const settle = window.setTimeout(run, 2800);
    window.addEventListener('resize', later);
    const ro = new ResizeObserver(later);
    const main = document.getElementById('main');
    if (main) ro.observe(main);
    return () => {
      clearTimeout(t);
      clearTimeout(settle);
      window.removeEventListener('resize', later);
      ro.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const root = svg.current;
    if (!root || !g) {
      tables.current = [];
      return;
    }
    tables.current = Array.from(root.querySelectorAll<SVGPathElement>('[data-draw]')).map(tableFor);
    update();
  }, [g, update]);

  useEffect(() => {
    window.addEventListener('scroll', schedule, { passive: true });
    const off = onMotionChange(() => schedule());
    return () => {
      window.removeEventListener('scroll', schedule);
      off();
      cancelAnimationFrame(raf.current);
      // Clear the handle too, or the next schedule() would think a frame is pending.
      raf.current = 0;
    };
  }, [schedule]);

  if (!g) return null;

  return (
    <svg
      ref={svg}
      className={styles.thread}
      width={g.w}
      height={g.h}
      viewBox={`0 0 ${g.w} ${g.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* A satin sheen that slides along the line every few hundred pixels. */}
        <linearGradient id="thread-sheen" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="760" spreadMethod="reflect">
          <stop offset="0" className={styles.stopBase} />
          <stop offset="0.5" className={styles.stopLight} />
          <stop offset="1" className={styles.stopBase} />
        </linearGradient>
        <radialGradient id="thread-point" cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" className={styles.stopLight} />
          <stop offset="1" className={styles.stopDeep} />
        </radialGradient>
      </defs>

      <path d={g.main} className={styles.line} data-draw="" />
      {g.strands.map((d, i) => (
        <path key={i} d={d} className={styles.strand} data-draw="" />
      ))}

      {g.markers.map((m) => (
        <g key={m.no} className={styles.marker} data-at={Math.round(m.y)}>
          <line x1={m.x - 5} x2={m.x + 5} y1={m.y} y2={m.y} />
          <text x={m.x - 10} y={m.y + 3.5} textAnchor="end">
            {m.no}
          </text>
        </g>
      ))}

      {g.node && (
        <g className={styles.node} data-at={Math.round(g.node[1])}>
          <circle cx={g.node[0]} cy={g.node[1]} r={9} className={styles.pulse} />
          <circle cx={g.node[0]} cy={g.node[1]} r={3} />
        </g>
      )}

      <g className={`${crew.scene} ${crew.airborne} ${styles.climber}`} data-climber="">
        <CeramicDefs id="thread-climber" />
        <g transform="scale(0.82)">
          <g className={styles.speed} aria-hidden="true">
            <line x1={-4} y1={-12} x2={-4} y2={-26} />
            <line x1={0} y1={-16} x2={0} y2={-34} />
            <line x1={4} y1={-12} x2={4} y2={-24} />
          </g>
          <Toy who="gemini" id="thread-climber" x={0} y={40} face="l" pose="hang" />
        </g>
      </g>

      <g className={styles.end} data-at={Math.round(g.end[1])}>
        <circle cx={g.end[0]} cy={g.end[1]} r={4} fill="url(#thread-point)" />
      </g>
    </svg>
  );
}
