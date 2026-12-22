/**
 * Cutting a surface into shards. A plate is split again and again, always across its
 * length and always along one of a few shared directions, so the breaks run in long
 * straight lines through their neighbours, as in cut metal, not in cobbles. Every shard
 * ends up with the same number of corners, so any one can be reshaped into any other
 * (shards.ts).
 */

export type P = [number, number];

export const CORNERS = 8;

const DEG = Math.PI / 180;
const CUTS = [64, 116, 82, 18, -18];

const area = (poly: P[]) =>
  Math.abs(poly.reduce((n, [x, y], i) => n + x * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * y, 0)) / 2;

/** The part of `poly` on the negative side of a line through (px, py) with normal (nx, ny). */
function clip(poly: P[], px: number, py: number, nx: number, ny: number): { poly: P[]; chord: number } {
  const out: P[] = [];
  const cuts: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = nx * (p[0] - px) + ny * (p[1] - py);
    const dq = nx * (q[0] - px) + ny * (q[1] - py);
    if (dp <= 0) out.push(p);
    if (dp < 0 !== dq < 0 && dp !== dq) {
      const t = dp / (dp - dq);
      const c: P = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      out.push(c);
      cuts.push(c);
    }
  }
  return { poly: out, chord: cuts.length === 2 ? Math.hypot(cuts[0][0] - cuts[1][0], cuts[0][1] - cuts[1][1]) : Infinity };
}

/** Divide the rectangle 0..w by 0..h into `count` pieces that tile it exactly. */
export function fracture(w: number, h: number, count: number, random: () => number): P[][] {
  const pieces: { poly: P[]; size: number }[] = [{ poly: [[0, 0], [w, 0], [w, h], [0, h]], size: w * h }];
  while (pieces.length < count) {
    let at = 0;
    pieces.forEach((p, i) => {
      if (p.size > pieces[at].size) at = i;
    });
    const { poly } = pieces[at];
    const c = centroid(poly);
    // The shortest cut keeps pieces well proportioned; a little chance keeps them unalike.
    const best = CUTS.map((angle) => {
      const a = (angle + (random() - 0.5) * 7) * DEG;
      const n: P = [-Math.sin(a), Math.cos(a)];
      return { n, cost: clip(poly, c[0], c[1], n[0], n[1]).chord * (0.8 + random() * 0.5) };
    }).sort((p, q) => p.cost - q.cost)[0].n;
    // Off centre, for a family of sizes.
    const reach = Math.sqrt(area(poly)) * (random() - 0.5) * 0.34;
    const [x, y] = [c[0] + best[0] * reach, c[1] + best[1] * reach];
    const halves = [clip(poly, x, y, best[0], best[1]).poly, clip(poly, x, y, -best[0], -best[1]).poly];
    // Uneven weights leave some plates large.
    pieces.splice(at, 1, ...halves.map((half) => ({ poly: half, size: area(half) * (0.55 + random() * 0.9) })));
  }
  return pieces.map((p) => p.poly);
}

const area2 = (a: P, b: P, c: P) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));

/** One course of blades, parted by parallel skew cuts, along the longer side. */
export function course(w: number, h: number, count: number, random: () => number, shift = 0): P[][] {
  if (h > w) return course(h, w, count, random, shift).map((cell) => cell.map(([x, y]): P => [y, x]));
  const skew = Math.min(h * 0.55, (w / count) * 0.6);
  // The ends stay square; every cut between them leans the same way.
  const at = Array.from({ length: count + 1 }, (_, i) =>
    i === 0 ? 0 : i === count ? w : ((i + shift + (random() - 0.5) * 0.36) / (count + shift)) * w,
  );
  const lean = (i: number) => (i === 0 || i === count ? 0 : skew / 2);
  return Array.from({ length: count }, (_, i): P[] => [
    [at[i] - lean(i), 0],
    [at[i + 1] - lean(i + 1), 0],
    [at[i + 1] + lean(i + 1), h],
    [at[i] + lean(i), h],
  ]);
}

/** Courses stacked like cladding, each offset from the last. Exactly `count` pieces. */
export function cladding(w: number, h: number, count: number, random: () => number): P[][] {
  const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt((count * h * 3.2) / w))));
  const out: P[][] = [];
  for (let r = 0; r < rows; r++) {
    const n = Math.floor(((r + 1) * count) / rows) - Math.floor((r * count) / rows);
    const y = (r / rows) * h;
    out.push(...course(w, h / rows, n, random, r % 2 ? 0.5 : 0).map((cell) => cell.map(([a, b]): P => [a, b + y])));
  }
  return out;
}

export function centroid(poly: P[]): P {
  let a = 0;
  let x = 0;
  let y = 0;
  for (let i = 0; i < poly.length; i++) {
    const [px, py] = poly[i];
    const [qx, qy] = poly[(i + 1) % poly.length];
    const c = px * qy - qx * py;
    a += c;
    x += (px + qx) * c;
    y += (py + qy) * c;
  }
  if (Math.abs(a) < 1e-9) return poly[0];
  return [x / (3 * a), y / (3 * a)];
}

/** The same outline with exactly CORNERS corners, anticlockwise, starting from the left. */
export function resample(input: P[]): P[] {
  const poly = input.map((p) => [...p] as P);
  let signed = 0;
  poly.forEach(([x, y], i) => {
    const q = poly[(i + 1) % poly.length];
    signed += x * q[1] - q[0] * y;
  });
  if (signed < 0) poly.reverse();
  while (poly.length > CORNERS) {
    let at = 0;
    let least = Infinity;
    poly.forEach((p, i) => {
      const a = area2(poly[(i + poly.length - 1) % poly.length], p, poly[(i + 1) % poly.length]);
      if (a < least) [least, at] = [a, i];
    });
    poly.splice(at, 1);
  }
  while (poly.length < CORNERS) {
    let at = 0;
    let most = -1;
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const l = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
      if (l > most) [most, at] = [l, i];
    });
    const q = poly[(at + 1) % poly.length];
    poly.splice(at + 1, 0, [(poly[at][0] + q[0]) / 2, (poly[at][1] + q[1]) / 2]);
  }
  const c = centroid(poly);
  let start = 0;
  let best = Infinity;
  poly.forEach((p, i) => {
    const a = Math.abs(Math.atan2(p[1] - c[1], p[0] - c[0]) + Math.PI);
    const d = Math.min(a, Math.PI * 2 - a);
    if (d < best) [best, start] = [d, i];
  });
  return [...poly.slice(start), ...poly.slice(0, start)];
}
