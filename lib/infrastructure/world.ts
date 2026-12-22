/**
 * The structure, built to the page. Its parts are placed at the measured position
 * of the content they hold (layout.ts): decks under roles, plates under labels, a
 * ring around the incident loop, the ground at the footer's rule. The content plane
 * is z = 0; everything stands on it or behind it, tied back to two monoliths that
 * run the full height. Merged per part and material, so what is out of view is culled.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Path,
  Shape,
  type BufferGeometry,
  type Material,
  type Vector3,
} from 'three';
import { work } from '@/content/portfolio';
import { rng } from '../three/textures';
import { SPAN, type Layout, type Mount } from './layout';
import type { Materials } from './materials';
import { at, Batch, blade, block, channel, sector, strut, v3 } from './parts';

const PYLON_X = 4.25;
const PYLON_Z = -2.1;
const TOP = 1.4;

export function buildWorld(m: Materials, l: Layout) {
  const root = new Group();
  const geometries: BufferGeometry[] = [];
  const turning: { group: Group; speed: number }[] = [];
  const random = rng(19);

  // Page pixels to world units.
  const k = SPAN / l.w;
  const X = (px: number) => (px - l.w / 2) * k;
  const Y = (px: number) => -px * k;

  const part = (build: (b: Batch) => void) => {
    const group = new Group();
    const batch = new Batch();
    build(batch);
    geometries.push(...batch.build(group));
    root.add(group);
    return group;
  };
  /** A block given by its page-pixel left/top/width and world height, front face at z. */
  const slab = (b: Batch, mat: Material, x: number, y: number, w: number, h: number, depth: number, z = 0, r = 0.012) =>
    b.add(block(w, h, depth, r), mat, at(v3(x + w / 2, y - h / 2, z - depth / 2)));

  const groundPx = l.mounts.find((n) => n.kind === 'ground')?.y ?? l.h;
  const ground = Y(groundPx);

  // --- Two monoliths, cast in courses, with openings ---
  const COURSE = 2.9;
  const courses = Math.ceil((TOP - ground) / COURSE);
  const course = (TOP - ground) / courses;
  for (let i = 0; i < courses; i++) {
    const y = TOP - i * course - course / 2;
    part((b) => {
      for (const s of [-1, 1]) {
        const x = s * PYLON_X;
        if ((i + (s > 0 ? 2 : 0)) % 4 === 1) {
          for (const z of [-0.62, 0.62]) b.add(block(1.1, course - 0.14, 0.42, 0.02), m.concrete, at(v3(x, y, PYLON_Z + z)));
          for (let j = -4; j <= 4; j++) b.add(block(0.62, 0.05, 0.74), m.gunmetal, at(v3(x, y + j * 0.26, PYLON_Z)));
        } else {
          b.add(block(1.1, course - 0.14, 1.66, 0.025), m.concrete, at(v3(x, y, PYLON_Z)));
          b.add(block(0.5, course - 0.6, 0.05), m.graphite, at(v3(x + s * 0.18, y, PYLON_Z + 0.85)));
        }
        b.add(block(1.2, 0.07, 1.76), m.titanium, at(v3(x, y - course / 2 + 0.035, PYLON_Z)));
        const cx = x - s * 0.563;
        b.add(channel([v3(cx, y + course / 2, PYLON_Z + 0.2), v3(cx, y - course / 2, PYLON_Z + 0.2)], 0.022, s * 0.31), m.flow);
      }
    });
  }
  part((b) => {
    for (const [s, h] of [[-1, 2.4], [1, 1.4]] as const) {
      const g = blade([[-0.55, 0], [0.55, 0], [0.55, h * 0.45], [s * 0.1, h], [-0.55, h * 0.7]], [[-0.3, 0.2, 0.14, h * 0.45]], 1.5, 0.02);
      b.add(g, m.graphite, at(v3(s * PYLON_X, TOP, PYLON_Z)));
      rod(b, v3(s * PYLON_X, TOP + h * 0.7, PYLON_Z), v3(s * PYLON_X, TOP + h + 1.3, PYLON_Z), 0.035, m.titanium, true);
    }
  });

  // --- The spine, deep behind the content ---
  const spine = -4.2;
  const segments = Math.ceil((TOP + 1 - ground) / 5.8);
  const seg = (TOP + 1 - ground) / segments;
  for (let i = 0; i < segments; i++) {
    const y0 = ground + i * seg;
    part((b) => {
      b.add(new CylinderGeometry(0.22, 0.22, seg, 20), m.chrome, at(v3(0, y0 + seg / 2, spine)));
      for (let j = 0; j < 4; j++) {
        const fin = blade([[0.18, 0.1], [0.86, 0.5], [0.86, seg - 0.9], [0.18, seg - 0.2]], [[0.36, 1, 0.24, seg - 2.6]], 0.07);
        b.add(fin, j % 2 ? m.gunmetal : m.graphite, at(v3(0, y0, spine), (j * Math.PI) / 2 + 0.55));
      }
      for (const dy of [0, seg / 2]) b.add(sector(0.22, 0.56, 0, 360, 0.14), m.titanium, at(v3(0, y0 + dy, spine)));
    });
  }

  /** A trussed bridge between the monoliths, marking the way into a section. */
  const bridge = (y: number) =>
    part((b) => {
      const z = PYLON_Z - 0.1;
      const half = PYLON_X - 0.55;
      b.add(block(half * 2, 0.14, 0.9, 0.02), m.graphite, at(v3(0, y, z)));
      b.add(block(half * 2, 0.05, 0.05), m.titanium, at(v3(0, y + 0.1, z + 0.45)));
      const n = 11;
      const step = (half * 2) / n;
      for (const dz of [-0.4, 0.4]) {
        b.add(block(half * 2, 0.06, 0.06), m.gunmetal, at(v3(0, y - 0.55, z + dz)));
        for (let i = 0; i < n; i++) {
          const x = -half + i * step;
          rod(b, v3(x, y - 0.55, z + dz), v3(x + step / 2, y - 0.07, z + dz), 0.035, m.gunmetal);
          rod(b, v3(x + step / 2, y - 0.07, z + dz), v3(x + step, y - 0.55, z + dz), 0.035, m.gunmetal);
        }
      }
      b.add(channel([v3(-half, y - 0.02, z + 0.462), v3(half, y - 0.02, z + 0.462)], 0.02, random()), m.flow);
    });
  for (const s of l.sections) if (s.id !== 'top') bridge(Y(s.top + (s.label - s.top) * 0.42));

  /** A shelf whose front edge is a rule on the page: x and w in px, top at y px. */
  const shelf = (b: Batch, x: number, y: number, w: number, depth: number, thick = 0.09) => {
    slab(b, m.concrete, X(x), Y(y) - 0.02, w * k, thick, depth, -0.02);
    slab(b, m.titanium, X(x) - 0.01, Y(y), w * k + 0.02, 0.022, depth + 0.02, 0, 0.004);
  };

  // --- Hero: the aperture, centred in the composition ---
  const aperture = (n: Mount) => {
    const r = (n.w * k * 1.12) / 2;
    const s = r / 2.72;
    const annulus = (b: Batch, rIn: number, rOut: number, a0: number, a1: number, depth: number, mat: Material) => {
      const g = sector(rIn * s, rOut * s, a0, a1, depth, 0.014);
      g.rotateX(Math.PI / 2);
      b.add(g, mat);
    };
    const centre = v3(X(n.x + n.w / 2), Y(n.y + n.h / 2), -0.5);
    part((b) => {
      for (const [a0, a1] of [[4, 116], [124, 236], [244, 356]]) annulus(b, 2.34, 2.72, a0, a1, 0.3, m.titanium);
      for (let a = 0; a < 360; a += 6) {
        const t = (a * Math.PI) / 180;
        b.add(block(0.14 * s, 0.016, 0.02), m.chrome, new Matrix4().makeRotationZ(t).setPosition(Math.cos(t) * 2.53 * s, Math.sin(t) * 2.53 * s, 0.16));
      }
    }).position.copy(centre);
    const inner = part((b) => {
      annulus(b, 1.86, 2.08, 20, 200, 0.16, m.graphite);
      annulus(b, 1.86, 2.08, 214, 342, 0.16, m.gunmetal);
      annulus(b, 2.14, 2.17, 0, 360, 0.04, m.copper);
    });
    inner.position.copy(centre);
    turning.push({ group: inner, speed: 0.018 });
    part((b) => {
      for (const s1 of [-1, 1]) {
        for (const s2 of [-1, 0, 1]) {
          rod(b, v3(centre.x + s1 * r * (s2 ? 0.72 : 0.98), centre.y + s2 * r * 0.68, -0.5), v3(s1 * (PYLON_X - 0.5), centre.y + s2 * r * 1.05, PYLON_Z), s2 ? 0.05 : 0.12, m.gunmetal);
        }
      }
    });
  };

  // --- The portrait hangs on the structure, in a shallow machined tray ---
  const plaque = (n: Mount) =>
    part((b) => {
      const e = 9;
      slab(b, m.graphite, X(n.x - e), Y(n.y - e), (n.w + e * 2) * k, (n.h + e * 2) * k, 0.3, -0.02, 0.02);
      for (const y of [n.y - e, n.y + n.h + e - 2]) slab(b, m.titanium, X(n.x - e), Y(y), (n.w + e * 2) * k, 0.016, 0.34, 0, 0.004);
      for (const f of [0.2, 0.8]) rod(b, v3(X(n.x + n.w * 0.8), Y(n.y + n.h * f), -0.3), v3(PYLON_X - 0.2, Y(n.y + n.h * f), PYLON_Z + 0.6), 0.09, m.gunmetal);
    });

  // --- Experience: the dates are cut into a pier; each employer is a deck off it ---
  const pier = (n: Mount, decks: Mount[], roles: Mount[]) => {
    const inset = 22;
    const edge = (roles[0]?.x ?? n.x + n.w * 0.24) - 30;
    const x0 = X(n.x - inset);
    const w = (edge - n.x + inset) * k;
    const stops = [n.y - 26, ...decks.slice(1).map((d) => d.y), n.y + n.h + 40];
    for (let i = 0; i < stops.length - 1; i++) {
      // One casting per employer, with an open joint at each deck.
      part((b) => slab(b, m.basalt, x0, Y(stops[i]) - 0.03, w, (stops[i + 1] - stops[i]) * k - 0.06, 0.9, -0.05, 0.02));
    }
    part((b) => {
      const cx = X(edge) + 0.05;
      const path = [v3(cx, Y(n.y - 26), -0.12)];
      for (const r of roles) {
        path.push(v3(cx, Y(r.y + 14), -0.12));
        // A coupling on the line at every role: progression, read downwards.
        b.add(new CylinderGeometry(0.055, 0.055, 0.1, 20).rotateX(Math.PI / 2), m.copper, at(v3(cx, Y(r.y + 14), -0.1)));
      }
      path.push(v3(cx, Y(n.y + n.h + 40), -0.12));
      b.add(channel(path, 0.018, 0.2), m.flow);
    });
    decks.forEach((d, i) =>
      part((b) => {
        const right = d.x + d.w + inset;
        shelf(b, edge, d.y, right - edge, 1.5);
        for (let j = 0; j < 3; j++) {
          const x = X(edge + ((right - edge) * (j + 0.6)) / 3);
          rod(b, v3(x, Y(d.y) - 0.1, -0.5), v3(x + 0.5, Y(d.y) - 0.9, PYLON_Z), 0.05, m.gunmetal);
        }
        // The back of each bay: a plain wall, with a few deep ribs.
        const next = decks[i + 1]?.y ?? n.y + n.h + 40;
        const h = (next - d.y) * k - 0.14;
        slab(b, m.graphite, X(edge), Y(d.y) - 0.1, (right - edge) * k, h, 0.1, -1.45);
        for (let j = 1; j < 4; j++) slab(b, m.basalt, X(edge + ((right - edge) * j) / 4), Y(d.y) - 0.1, 0.07, h, 0.35, -1.12);
      }),
    );
  };

  // --- Selected work: the diagram, machined; one plate under every label ---
  const relief = (n: Mount) =>
    part((b) => {
      const e = 34;
      const diagram = work.find((c) => c.id === n.id)?.diagram;
      slab(b, m.graphite, X(n.x - 10), Y(n.y - e), (n.w + 20) * k, (n.h + e) * k, 0.22, -0.3, 0.03);
      for (const y of [n.y - e - 8, n.y + n.h + 4]) slab(b, m.titanium, X(n.x - 20), Y(y), (n.w + 40) * k, 0.07, 0.42, -0.14);
      for (const s of [-1, 1]) {
        for (const f of [0.05, 0.9]) rod(b, v3(s * n.w * k * 0.46, Y(n.y + n.h * f), -0.5), v3(s * PYLON_X, Y(n.y + n.h * f) + 0.3, PYLON_Z), 0.09, m.gunmetal);
      }
      for (const p of n.parts) {
        const [x, y, w, h] = [X(p.x), Y(p.y), p.w * k, p.h * k];
        slab(b, p.tone === 'muted' ? m.concrete : m.gunmetal, x, y, w, h, 0.28, -0.03, 0.02);
        slab(b, m.graphite, x + 0.05, y - 0.05, w - 0.1, h - 0.1, 0.05, 0, 0.012);
        if (p.tone === 'accent') slab(b, m.copper, x, y - h + 0.03, w, 0.022, 0.06, 0.012, 0.004);
      }
      diagram?.edges.forEach((edge, j) => {
        const p = n.parts[diagram.nodes.findIndex((o) => o.id === edge.from)];
        const q = n.parts[diagram.nodes.findIndex((o) => o.id === edge.to)];
        if (!p || !q) return;
        const z = -0.28 + (j % 3) * 0.01;
        const side = (r: typeof p, d?: string) =>
          d === 't' ? [r.x + r.w / 2, r.y] : d === 'b' ? [r.x + r.w / 2, r.y + r.h] : d === 'l' ? [r.x, r.y + r.h / 2] : [r.x + r.w, r.y + r.h / 2];
        const [ax, ay] = side(p, edge.fromSide ?? 'r');
        const [bx, by] = side(q, edge.toSide ?? 'l');
        const upright = (d?: string) => d === 't' || d === 'b';
        const from = upright(edge.fromSide);
        const to = upright(edge.toSide);
        const mid = from && to ? [[ax, (ay + by) / 2], [bx, (ay + by) / 2]] : !from && !to ? [[(ax + bx) / 2, ay], [(ax + bx) / 2, by]] : from ? [[ax, by]] : [[bx, ay]];
        const points = [[ax, ay], ...mid, [bx, by]].map(([x, y]) => v3(X(x), Y(y), z)).filter((o, i, all) => !i || o.distanceTo(all[i - 1]) > 0.01);
        if (points.length > 1) b.add(channel(points, 0.03, j * 0.17), m.flow);
      });
    });

  // --- Outcomes: a row of open cells, one figure standing in each ---
  const niches = (n: Mount) =>
    part((b) => {
      shelf(b, n.x - 10, n.parts[0].y, n.w + 20, 0.9, 0.05);
      shelf(b, n.x - 10, n.y + n.h + 8, n.w + 20, 1.2);
      const columns = n.parts.filter((p) => Math.abs(p.y - n.parts[0].y) < 4);
      for (const x of [...columns.map((c) => c.x - 10), n.x + n.w + 6]) {
        slab(b, m.concrete, X(x) - 0.03, Y(n.parts[0].y), 0.045, (n.y + n.h + 8 - n.parts[0].y) * k, 0.9, -0.04);
      }
      slab(b, m.graphite, X(n.x - 10), Y(n.parts[0].y), (n.w + 20) * k, (n.y + n.h + 8 - n.parts[0].y) * k, 0.08, -0.9);
    });

  // --- On call: the incident loop turns inside a machined ring, braced four ways ---
  const loop = (n: Mount) => {
    const c = n.circle!;
    const r = c.r * k;
    const centre = v3(X(c.x), Y(c.y), -0.1);
    const ring = (b: Batch, rIn: number, rOut: number, a0: number, a1: number, depth: number, z: number, mat: Material) => {
      const g = sector(rIn, rOut, a0, a1, depth, 0.012);
      g.rotateX(Math.PI / 2);
      g.translate(0, 0, z);
      b.add(g, mat);
    };
    part((b) => {
      ring(b, r * 0.9, r * 1.1, 0, 360, 0.24, -0.22, m.graphite);
      ring(b, r * 1.1, r * 1.125, 0, 360, 0.3, -0.16, m.titanium);
      ring(b, r * 0.875, r * 0.9, 0, 360, 0.3, -0.16, m.titanium);
      b.add(new CylinderGeometry(r * 0.52, r * 0.52, 0.5, 48).rotateX(Math.PI / 2), m.chrome, at(v3(0, 0, -0.55)));
      // Primary and standby: every brace has its twin.
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) {
          for (const o of [-0.09, 0.09]) rod(b, v3(s * r * 0.8 + o, t * r * 0.8, -0.35), v3(s * r * 2.1 + o, t * r * 2.1, -1.7), 0.07, m.gunmetal);
        }
      }
    }).position.copy(centre);
    const rotor = part((b) => {
      for (let i = 0; i < 6; i++) ring(b, r * 0.6, r * 0.78, i * 60 + 6, i * 60 + 54, 0.12, -0.4, i % 3 ? m.gunmetal : m.concrete);
    });
    rotor.position.copy(centre);
    turning.push({ group: rotor, speed: -0.03 });
  };

  // --- Incidents: three standing slabs, a gap between each ---
  const standing = (n: Mount) =>
    part((b) => {
      slab(b, m.basalt, X(n.x - 18), Y(n.y - 14), (n.w + 24) * k, (n.h + 44) * k, 0.5, -0.06, 0.02);
      slab(b, m.titanium, X(n.x - 18), Y(n.y - 14) + 0.02, (n.w + 24) * k, 0.02, 0.52, -0.05, 0.004);
    });

  // --- About: a concrete wall carries the essay, with one opening cut above it ---
  const wall = (n: Mount) =>
    part((b) => {
      const section = l.sections.find((s) => s.id === 'about');
      const top = section ? section.top + 40 : n.y - 500;
      const right = l.w - n.x * 0.12;
      const left = n.x - 60;
      const bottom = n.y + n.h + 70;
      const s = new Shape();
      s.moveTo(X(left), Y(bottom));
      s.lineTo(X(right), Y(bottom));
      s.lineTo(X(right), Y(top));
      s.lineTo(X(left), Y(top));
      s.closePath();
      const space = ((section?.label ?? n.y - 300) - top) * k;
      const r = Math.min(space * 0.46, 1.7);
      const [cx, cy] = [X(l.w * 0.74), Y(top) - space * 0.52];
      const hole = new Path();
      hole.absarc(cx, cy, r, 0, Math.PI * 2, true);
      s.holes.push(hole);
      const g = new ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 72 });
      b.add(g, m.basalt, at(v3(0, 0, -0.7)));
      const rim = sector(r - 0.09, r, 0, 360, 0.7, 0.012);
      rim.rotateX(Math.PI / 2);
      b.add(rim, m.titanium, at(v3(cx, cy, -0.38)));
    });

  // --- Skills: a frame with one bay per discipline ---
  const lattice = (n: Mount) =>
    part((b) => {
      const top = Y(n.y);
      const drop = (n.h + l.vh * 0.42) * k;
      const lines = [...n.parts.filter((p) => Math.abs(p.y - n.parts[0].y) < 4).map((p) => p.x), n.x + n.w];
      for (const x of lines) {
        for (const z of [0, -1.2]) slab(b, m.gunmetal, X(x) - 0.03, top, 0.05, drop, 0.07, z, 0.008);
      }
      const text = n.h * k + 0.12;
      for (const y of [0, text, (text + drop) / 2, drop]) {
        for (const z of [0, -1.2]) slab(b, m.titanium, X(n.x) - 0.03, top - y, n.w * k + 0.06, 0.045, 0.07, z, 0.008);
      }
      for (let i = 0; i < lines.length - 1; i++) {
        const [x0, x1] = [X(lines[i]) + 0.08, X(lines[i + 1]) - 0.08];
        for (let row = 0; row < 2; row++) {
          if ((i + row) % 3 === 2) continue;
          const h = (drop - text) / 2 - 0.16;
          slab(b, (i + row) % 2 ? m.concrete : m.graphite, x0, top - text - 0.1 - row * (h + 0.16), x1 - x0, h, 0.14, -0.2 - ((i * 2 + row) % 3) * 0.32);
        }
        b.add(channel([v3((x0 + x1) / 2, top - text, -0.12), v3((x0 + x1) / 2, top - drop, -0.12)], 0.018, i * 0.21), m.flow);
      }
    });

  const of = (kind: string) => l.mounts.filter((n) => n.kind === kind);
  of('aperture').forEach(aperture);
  of('plaque').forEach(plaque);
  of('pier').forEach((n) => pier(n, of('deck'), of('role')));
  of('sill').forEach((n) => part((b) => shelf(b, n.x - 10, n.y + (n.h > 60 && n.parts.length < 2 ? n.h : 0), n.w + 20, 0.7, 0.05)));
  of('relief').forEach(relief);
  of('niches').forEach(niches);
  of('loop').forEach(loop);
  of('slab').forEach(standing);
  of('wall').forEach(wall);
  of('lattice').forEach(lattice);

  // --- The ground is the footer's rule ---
  part((b) => {
    [[12.5, 0.5, 5], [15, 0.5, 6.5], [18, 0.8, 8.5]].forEach(([w, h, d], i) => {
      b.add(block(w, h, d, 0.05), i === 1 ? m.graphite : m.concrete, at(v3(0, ground - 0.25 - i * 0.6, PYLON_Z)));
      b.add(block(w + 0.06, 0.04, d + 0.06), m.titanium, at(v3(0, ground - i * 0.6, PYLON_Z)));
    });
  });

  // --- Far monoliths on the same ground: a colonnade up close, a skyline from afar ---
  const unit = new BoxGeometry(1, 1, 1);
  const far = new InstancedMesh(unit, m.distant, 26);
  const matrix = new Matrix4();
  const foot = ground - 1.6;
  for (let i = 0; i < far.count; i++) {
    const row = Math.floor(i / 2);
    const x = (i % 2 ? 1 : -1) * (6.4 + row * 2.6 + random() * 1.6);
    const height = row < 4 ? TOP - foot - row * 9 - random() * 12 : 46 - row * 2.6 + random() * 12;
    matrix.makeScale(1 + random() * 1.8, height, 1 + random() * 1.6).setPosition(x, foot + height / 2, -8 - random() * 12);
    far.setMatrixAt(i, matrix);
  }
  root.add(far);
  part((b) => b.add(block(190, 0.2, 90, 0.02), m.distant, at(v3(0, foot - 0.1, -34))));
  geometries.push(unit);

  return {
    root,
    update(time: number) {
      for (const t of turning) t.group.rotation.z = time * t.speed;
    },
    dispose() {
      root.removeFromParent();
      geometries.forEach((g) => g.dispose());
      far.dispose();
    },
  };
}

function rod(b: Batch, from: Vector3, to: Vector3, thick: number, material: Material, round = false) {
  const [g, matrix] = strut(from, to, thick, round);
  b.add(g, material, matrix);
}
