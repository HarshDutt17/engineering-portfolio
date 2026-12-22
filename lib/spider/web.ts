/**
 * Webs: ribbons a constant few pixels wide, hung as catenaries between points of the
 * architecture. A strand gives in the middle and not at its ends; threads woven between
 * two strands carry how loose each end is, so a whole web moves as one thing.
 */

import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { place } from './city';

type End = { p: Vector3; loose: number };
type Strand = { a: Vector3; b: Vector3; sag: number };

const STEPS = 14;
const along = (s: Strand, t: number): End => {
  const p = s.a.clone().lerp(s.b, t);
  p.y -= s.sag * 4 * t * (1 - t);
  return { p, loose: 4 * t * (1 - t) };
};

export function buildWebs(): BufferGeometry {
  const from: number[] = [];
  const to: number[] = [];
  const run: number[] = [];
  const hang: number[] = [];
  const index: number[] = [];

  const strand = (a: End, b: End, sag: number, own: number, width: number, phase: number) => {
    const base = run.length / 4;
    for (let i = 0; i <= STEPS; i++) {
      for (const side of [-1, 1]) {
        from.push(a.p.x, a.p.y, a.p.z, a.loose);
        to.push(b.p.x, b.p.y, b.p.z, b.loose);
        run.push(i / STEPS, side, width, phase);
        hang.push(sag, own);
      }
      if (i < STEPS) {
        const k = base + i * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  };
  const line = (s: Strand, width: number, phase: number) => strand({ p: s.a, loose: 0 }, { p: s.b, loose: 0 }, s.sag, 1, width, phase);

  /** A web spun on spokes round a hub, threads bowing inwards. */
  const orb = (hub: Vector3, ends: Vector3[], rings: number[], phase: number) => {
    const at = (i: number, t: number): End => {
      const p = hub.clone().lerp(ends[i], t);
      return { p, loose: 1 - t };
    };
    ends.forEach((_, i) => strand({ p: hub, loose: 1 }, at(i, 1), 0, 0, 1.5, phase));
    rings.forEach((t) => {
      for (let i = 0; i < ends.length; i++) {
        const j = (i + 1) % ends.length;
        const [a, b] = [at(i, t), at(j, t)];
        const mid = a.p.clone().add(b.p).multiplyScalar(0.5);
        // Bow towards the hub: written as two halves meeting at a pulled-in middle.
        mid.lerp(hub, 0.13);
        const m = { p: mid, loose: (a.loose + b.loose) / 2 };
        strand(a, m, 0, 0, 1, phase);
        strand(m, b, 0, 0, 1, phase);
      }
    });
  };

  // Between the red building and the tower, across the disc.
  const d = 20;
  orb(
    place(-126, 418, d),
    [place(-44, 330, d), place(-54, 396, d), place(-66, 462, d), place(-86, 540, d), place(-146, 566, d), place(-192, 500, d), place(-198, 420, d), place(-226, 336, d), place(-138, 336, d)],
    [0.2, 0.38, 0.56, 0.74, 0.9],
    0.4,
  );
  // The thread the web hangs from.
  line({ a: place(-226, 336, d), b: place(-44, 330, d), sag: 0 }, 1.6, 0.4);
  // Long lines: water tower to deco tower and across to the right-hand block.
  const cap = place(143, 551, 7.2);
  const lines: [Strand, number, number][] = [
    [{ a: cap, b: place(28, 388, 25), sag: 0.5 }, 2, 1.1],
    [{ a: cap, b: place(330, 300, 13), sag: 0.45 }, 1.8, 2.3],
    [{ a: place(40, 350, 25), b: place(232, 296, 20.5), sag: 0.8 }, 1.4, 3.2],
  ];
  lines.forEach(([s, w, phase]) => line(s, w, phase));
  // A few threads let fall between the first two.
  for (const t of [0.22, 0.4, 0.58]) {
    const [a, b] = [along(lines[0][0], t), along(lines[1][0], t * 0.8)];
    strand(a, b, 0.12, 0.6, 1.1, 1.7);
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(run.map(() => 0).slice(0, (run.length / 4) * 3), 3));
  g.setAttribute('aFrom', new Float32BufferAttribute(from, 4));
  g.setAttribute('aTo', new Float32BufferAttribute(to, 4));
  g.setAttribute('aRun', new Float32BufferAttribute(run, 4));
  g.setAttribute('aHang', new Float32BufferAttribute(hang, 2));
  g.setIndex(index);
  return g;
}
