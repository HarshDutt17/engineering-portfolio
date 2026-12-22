/**
 * The mason's yard: everything the city is cut from. Shapes are written straight into
 * one buffer, so the whole city is a single mesh and a single draw call. Each vertex
 * also carries what the surface is (`Kind`), its building's tone and its wall's number, from which
 * the shader works out stone, windows and lamplight (scene.ts).
 */

import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Shape, Vector3 } from 'three';

export const Kind = { stone: 0, facade: 1, metal: 2, glow: 3 } as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

/** Window grid: one bay column is this wide, one storey twice that. */
const CELL = 0.074;

/** A plan point; `face` marks the wall that starts here as one with windows. */
type Corner = { x: number; z: number; face?: boolean };
export type Plan = Corner[];

export const rect = (w: number, d: number): Plan => [
  { x: -w / 2, z: -d / 2 },
  { x: w / 2, z: -d / 2 },
  { x: w / 2, z: d / 2 },
  { x: -w / 2, z: d / 2 },
];

export const ngon = (r: number, n = 8, face = false): Plan =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, face };
  });

/** A shaft with piers standing proud of recessed window bays: the ribs that make it soar. */
export function ribbed(w: number, d: number, bays: number, relief = 0.028): Plan {
  const out: Plan = [];
  const corners = rect(w, d);
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
    // Inward, for a plan that runs anticlockwise.
    const [ix, iz] = [-uz * relief, ux * relief];
    const n = Math.max(1, Math.round((bays * len) / w));
    const pier = Math.min(0.045, len * 0.09);
    const bay = (len - pier * (n + 1)) / n;
    const at = (s: number, inside: boolean, face = false) =>
      out.push({ x: a.x + ux * s + (inside ? ix : 0), z: a.z + uz * s + (inside ? iz : 0), face });
    at(0, false);
    for (let k = 0; k < n; k++) {
      const s = pier + k * (bay + pier);
      at(s, false);
      at(s, true, true);
      at(s + bay, true);
      at(s + bay, false);
    }
  });
  return out;
}

type LoftOptions = { kind?: Kind; s0?: number; s1?: number; cap?: boolean };

export class Masonry {
  private position: number[] = [];
  private normal: number[] = [];
  private grid: number[] = [];
  private data: number[] = [];
  private m = new Matrix4();
  /** The building being worked on: 0..1, sets its tone and which windows are lit. */
  seed = 0;
  /** Numbers every wall, so no two light the same rooms. */
  private wall = 0;

  /** Work in a place of its own. */
  at(x: number, y: number, z: number, turn: number, work: () => void) {
    const before = this.m.clone();
    this.m.multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
    work();
    this.m.copy(before);
  }

  private tri(a: Vector3, b: Vector3, c: Vector3, kind: Kind, uv: number[]) {
    const [p, q, r] = [a, b, c].map((v) => v.clone().applyMatrix4(this.m));
    const n = q.clone().sub(p).cross(r.clone().sub(p));
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    for (const v of [p, q, r]) {
      this.position.push(v.x, v.y, v.z);
      this.normal.push(n.x, n.y, n.z);
      this.data.push(kind, this.seed, this.wall);
    }
    this.grid.push(...uv);
  }

  /** Raise a plan from y0 to y1, scaling it on the way. */
  loft(plan: Plan, y0: number, y1: number, { kind = Kind.stone, s0 = 1, s1 = 1, cap = true }: LoftOptions = {}) {
    const v = (p: Corner, s: number, y: number) => new Vector3(p.x * s, y, p.z * s);
    plan.forEach((p, i) => {
      const q = plan[(i + 1) % plan.length];
      const [a, b, c, d] = [v(p, s0, y0), v(q, s0, y0), v(q, s1, y1), v(p, s1, y1)];
      const face = kind === Kind.facade ? !!p.face : false;
      const columns = Math.max(1, Math.round(a.distanceTo(b) / CELL));
      this.wall = (this.wall + 1) % 997;
      const k = kind === Kind.facade && !face ? Kind.stone : kind;
      // Rows are measured from the top, so a storey is never cut by the cornice.
      const [low, high] = [(y0 - y1) / (CELL * 2), 0];
      this.tri(a, d, c, k, [0, low, 0, high, columns, high]);
      this.tri(a, c, b, k, [0, low, columns, high, columns, low]);
    });
    if (!cap || s1 < 0.01) return;
    const top = new Vector3(0, y1, 0);
    plan.forEach((p, i) => {
      const q = plan[(i + 1) % plan.length];
      this.tri(top, v(q, s1, y1), v(p, s1, y1), kind === Kind.metal ? Kind.metal : Kind.stone, [0, 0, 0, 0, 0, 0]);
    });
  }

  /** Any other geometry, set in place. */
  add(g: BufferGeometry, m: Matrix4, kind: Kind) {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.getAttribute('position');
    const v = (i: number) => new Vector3().fromBufferAttribute(p, i).applyMatrix4(m);
    for (let i = 0; i < p.count; i += 3) this.tri(v(i), v(i + 1), v(i + 2), kind, [0, 0, 0, 0, 0, 0]);
    flat.dispose();
    g.dispose();
  }

  // --- The vocabulary ----------------------------------------------------------

  /** A projecting course where one stage of a tower ends. */
  cornice(w: number, d: number, y: number, out = 0.03) {
    this.loft(rect(w, d), y - 0.03, y, { s1: 1 + (out * 2) / Math.max(w, d) });
    this.loft(rect(w + out * 2, d + out * 2), y, y + 0.022);
  }

  /** A steeple: concave, eight sided, with crockets up its edges and a finial. */
  spire(r: number, y: number, h: number, n = 8) {
    const steps = 7;
    const at = (t: number) => Math.pow(1 - t, 1.28);
    const plan = ngon(r, n);
    for (let i = 0; i < steps; i++) {
      this.loft(plan, y + (i / steps) * h, y + ((i + 1) / steps) * h, { kind: Kind.metal, s0: at(i / steps), s1: at((i + 1) / steps), cap: false });
    }
    if (r > 0.09) {
      for (let i = 1; i < 6; i++) {
        const t = i / 6.4;
        for (const p of plan) {
          this.at(p.x * at(t), y + t * h, p.z * at(t), Math.atan2(p.x, p.z), () => this.loft(rect(0.014, 0.034), -0.012, 0.034, { kind: Kind.stone, s1: 0.1 }));
        }
      }
    }
    this.loft(ngon(0.008, 4), y + h * 0.95, y + h + r * 0.9 + 0.05, { kind: Kind.metal, s1: 0.3 });
    this.loft(ngon(0.02, 4), y + h - 0.01, y + h + 0.018, { kind: Kind.metal, s0: 0.2, s1: 1, cap: false });
    this.loft(ngon(0.02, 4), y + h + 0.018, y + h + 0.046, { kind: Kind.metal, s1: 0.2 });
  }

  /** A small square shaft with gablets and its own little steeple. */
  pinnacle(x: number, y: number, z: number, w: number, h: number) {
    this.at(x, y, z, 0, () => {
      this.loft(rect(w, w), 0, h * 0.42);
      this.loft(rect(w * 1.35, w * 1.35), h * 0.42, h * 0.46);
      this.loft(rect(w, w), h * 0.46, h, { kind: Kind.metal, s1: 0.02 });
    });
  }

  /** Four pinnacles at the corners of a stage. */
  corners(w: number, d: number, y: number, size: number, h: number) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.pinnacle((sx * w) / 2, y, (sz * d) / 2, size, h);
  }

  /** An open stage: piers and pointed arches, with lamplight behind them. */
  belfry(w: number, y: number, h: number) {
    this.loft(rect(w * 0.52, w * 0.52), y, y + h, { kind: Kind.glow });
    const t = 0.05;
    const arch = new Shape();
    const half = w / 2;
    arch.moveTo(-half, 0);
    arch.lineTo(half, 0);
    arch.lineTo(half, h);
    arch.lineTo(-half, h);
    arch.closePath();
    const bay = w / 3;
    for (let i = 0; i < 3; i++) arch.holes.push(lancet(-half + bay * (i + 0.5), 0.03, bay * 0.3, h * 0.86));
    for (let i = 0; i < 4; i++) {
      const g = new ExtrudeGeometry(arch, { depth: t, bevelEnabled: false, curveSegments: 5 });
      this.add(g, new Matrix4().makeRotationY((i * Math.PI) / 2).multiply(new Matrix4().makeTranslation(0, y, half - t)), Kind.stone);
    }
  }

  /** A flying buttress in the x direction: from a foot at x0,y0 leaping up to x1,y1. */
  flyer(x0: number, y0: number, x1: number, y1: number, turn: number, depth = 0.035) {
    const s = new Shape();
    s.moveTo(x0, y0);
    s.lineTo(x0, y0 + 0.06);
    s.lineTo(x1, y1);
    s.lineTo(x1, y1 - 0.1);
    s.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 0.03, x0 + (x1 - x0) * 0.16, y0 - 0.12);
    s.lineTo(x0, y0 - 0.12);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
    this.add(g, new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeTranslation(0, 0, -depth / 2)), Kind.stone);
  }

  /** A narrow high bridge on pointed arches between two places. */
  bridge(ax: number, az: number, bx: number, bz: number, y: number, arches: number, width = 0.075) {
    const len = Math.hypot(bx - ax, bz - az);
    const s = new Shape();
    s.moveTo(0, 0.035);
    s.lineTo(len, 0.035);
    s.lineTo(len, -0.2);
    const step = len / arches;
    const pier = 0.024;
    for (let i = arches - 1; i >= 0; i--) {
      const [l, r] = [i * step + pier / 2, (i + 1) * step - pier / 2];
      s.lineTo(r, -0.2);
      s.quadraticCurveTo(r - 0.004, -0.09, (l + r) / 2, -0.035);
      s.quadraticCurveTo(l + 0.004, -0.09, l, -0.2);
    }
    s.lineTo(0, -0.2);
    s.closePath();
    const place = (y0: number, z: number) =>
      new Matrix4().makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition(ax, y0, az).multiply(new Matrix4().makeTranslation(0, 0, z));
    this.add(new ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 6 }), place(y, -width / 2), Kind.stone);
    // Parapets, with a finial over every pier.
    for (const z of [-width / 2 - 0.008, width / 2 - 0.008]) {
      const rail = new Shape();
      rail.moveTo(0, 0);
      rail.lineTo(len, 0);
      rail.lineTo(len, 0.03);
      for (let i = arches; i >= 0; i--) {
        const x = Math.min(len - 0.012, Math.max(0.012, i * step));
        rail.lineTo(x + 0.012, 0.03);
        rail.lineTo(x, 0.085);
        rail.lineTo(x - 0.012, 0.03);
      }
      rail.closePath();
      this.add(new ExtrudeGeometry(rail, { depth: 0.016, bevelEnabled: false }), place(y + 0.035, z), Kind.metal);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.normal, 3));
    g.setAttribute('aGrid', new Float32BufferAttribute(this.grid, 2));
    g.setAttribute('aData', new Float32BufferAttribute(this.data, 3));
    return g;
  }
}

/** A pointed-arch opening. */
export function lancet(x: number, y: number, half: number, top: number): Shape {
  const s = new Shape();
  const spring = top - half * 1.9;
  s.moveTo(x - half, y);
  s.lineTo(x - half, spring);
  s.quadraticCurveTo(x - half, top - half * 0.7, x, top);
  s.quadraticCurveTo(x + half, top - half * 0.7, x + half, spring);
  s.lineTo(x + half, y);
  s.closePath();
  return s;
}
