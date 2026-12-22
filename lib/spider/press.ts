/**
 * Geometry for the comic city. Every shape goes into one buffer (one mesh, one draw
 * call). Besides its position each vertex carries what the print pass needs: its flat
 * colour, its window pattern, and an identity. Wherever two identities meet, the print
 * pass (print.ts) draws an ink line, so outlines come from the drawing, not from filters.
 */

import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

/** Window patterns, worked out in the shader. */
export const Skin = { plain: 0, punched: 1, piers: 2, bands: 3, brick: 4, lit: 5 } as const;
export type Skin = (typeof Skin)[keyof typeof Skin];

type Point = [x: number, z: number];

export class Press {
  private position: number[] = [];
  private normal: number[] = [];
  private wall: number[] = [];
  private color: number[] = [];
  private info: number[] = [];
  private ident: number[] = [];
  private m = new Matrix4();
  private ink = new Color();
  private skin: Skin = Skin.plain;
  private seed = 0;
  private count = 0;
  /** Sideways lean per unit of height: the lens that throws the city open. */
  private lean = 0;

  paint(hex: string, skin: Skin = Skin.plain, seed = this.seed) {
    // Kept as the literal screen values: the print pass works in them directly.
    this.ink.setStyle(hex, 'srgb-linear');
    this.skin = skin;
    this.seed = seed;
    return this;
  }

  at(x: number, y: number, z: number, turn: number, work: () => void, lean = this.lean) {
    const [m, l] = [this.m.clone(), this.lean];
    this.m.multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
    this.lean = lean;
    work();
    this.m.copy(m);
    this.lean = l;
  }

  /** Work in a place turned any way at all. */
  turned(m: Matrix4, work: () => void) {
    const [before, lean] = [this.m.clone(), this.lean];
    this.m.multiply(m);
    this.lean = 0;
    work();
    this.m.copy(before);
    this.lean = lean;
  }

  /** A new identity: two bytes, well spread. */
  private id(): [number, number] {
    this.count++;
    return [0.1 + 0.9 * ((this.count * 0.61803) % 1), 0.1 + 0.9 * ((this.count * 0.75488) % 1)];
  }

  private tri(pts: Vector3[], uv: number[], id: [number, number]) {
    const [p, q, r] = pts.map((v) => {
      const w = v.clone().applyMatrix4(this.m);
      w.x += w.y * this.lean;
      return w;
    });
    const n = q.clone().sub(p).cross(r.clone().sub(p));
    if (n.lengthSq() < 1e-16) return;
    n.normalize();
    for (const v of [p, q, r]) {
      this.position.push(v.x, v.y, v.z);
      this.normal.push(n.x, n.y, n.z);
      this.color.push(this.ink.r, this.ink.g, this.ink.b);
      this.info.push(this.skin, this.seed);
      this.ident.push(...id);
    }
    this.wall.push(...uv);
  }

  /** Raise a plan (anticlockwise from above) from y0 to y1; `facets` sides share one identity. */
  loft(plan: Point[], y0: number, y1: number, s0 = 1, s1 = 1, facets = 1) {
    let id = this.id();
    plan.forEach(([x, z], i) => {
      const [x2, z2] = plan[(i + 1) % plan.length];
      if (i % facets === 0) id = this.id();
      const [a, b, c, d] = [new Vector3(x * s0, y0, z * s0), new Vector3(x2 * s0, y0, z2 * s0), new Vector3(x2 * s1, y1, z2 * s1), new Vector3(x * s1, y1, z * s1)];
      const half = Math.hypot(x2 - x, z2 - z) / 2;
      // Measured from the middle of the wall and down from its top, so windows centre.
      this.tri([a, c, b], [-half, y0 - y1, half, 0, half, y0 - y1], id);
      this.tri([a, d, c], [-half, y0 - y1, -half, 0, half, 0], id);
    });
    const top = this.id();
    for (const [y, s, up] of [[y1, s1, 1], [y0, s0, 0]]) {
      if (s < 0.02) continue;
      const mid = new Vector3(0, y, 0);
      plan.forEach(([x, z], i) => {
        const [x2, z2] = plan[(i + 1) % plan.length];
        const [p, q] = [new Vector3(x * s, y, z * s), new Vector3(x2 * s, y, z2 * s)];
        const skin = this.skin;
        this.skin = Skin.plain;
        this.tri(up ? [mid, q, p] : [mid, p, q], [0, 0, 0, 0, 0, 0], top);
        this.skin = skin;
      });
    }
  }

  box(w: number, d: number, y0: number, y1: number, s1 = 1) {
    this.loft([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], y0, y1, 1, s1);
  }

  drum(r: number, y0: number, y1: number, s1 = 1, sides = 12, facets = sides) {
    this.loft(Array.from({ length: sides }, (_, i): Point => {
      const a = ((i + 0.5) / sides) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }), y0, y1, 1, s1, facets);
  }

  /** A straight member between two points. */
  beam(a: Vector3, b: Vector3, w: number) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const turn = new Matrix4().lookAt(new Vector3(), dir, Math.abs(dir.y) > len * 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0));
    const before = this.m.clone();
    this.m.multiply(turn.setPosition(a)).multiply(new Matrix4().makeRotationX(-Math.PI / 2));
    this.box(w, w, 0, len);
    this.m.copy(before);
  }

  /** Two barrel vaults crossing: an arch on each of the four faces, with a rim. */
  vault(w: number, y: number, h: number, windows: number) {
    const N = 18;
    const arch = Array.from({ length: N + 1 }, (_, i) => {
      const t = -1 + (2 * i) / N;
      return new Vector3((t * w) / 2, y + h * Math.pow(Math.max(0, 1 - t * t), 0.62), 0);
    });
    const z = w / 2;
    const { r, g, b } = this.ink;
    for (let q = 0; q < 4; q++) {
      this.at(0, 0, 0, (q * Math.PI) / 2, () => {
        const face = this.id();
        const back = this.id();
        for (let i = 0; i < N; i++) {
          const [p, p2] = [arch[i], arch[i + 1]];
          this.tri([new Vector3(0, y, z), p2.clone().setZ(z), p.clone().setZ(z)], [0, 0, 0, 0, 0, 0], face);
          this.tri([p.clone().setZ(z), p2.clone().setZ(z), p2.clone().setZ(0)], [0, 0, 0, 0, 0, 0], back);
          this.tri([p.clone().setZ(z), p2.clone().setZ(0), p.clone().setZ(0)], [0, 0, 0, 0, 0, 0], back);
        }
        // Pointed lights fanned round the arch.
        this.ink.setRGB(0.96, 0.94, 0.89);
        this.skin = Skin.lit;
        for (let i = 0; i < windows; i++) {
          const a = Math.PI * ((i + 0.5) / windows);
          const at = (u: number, k: number) => new Vector3(Math.cos(a + u) * (w / 2) * k, y + Math.sin(a + u) * h * k, z + 0.012);
          const spread = 0.8 / windows;
          this.tri([at(-spread, 0.66), at(spread, 0.66), at(0, 0.93)], [0, 0, 0, 0, 0, 0], this.id());
        }
        this.ink.setRGB(r, g, b);
        this.skin = Skin.plain;
      });
    }
  }

  /** A disc facing the viewer: a drum lying on its side, from z0 forward to z1. */
  dial(r: number, z0: number, z1: number, s1 = 1, sides = 40) {
    this.turned(new Matrix4().makeRotationX(Math.PI / 2), () => this.drum(r, z0, z1, s1, sides));
  }

  /** A flight of steps climbing away from the viewer. */
  steps(w0: number, w1: number, y0: number, y1: number, z0: number, z1: number, n: number) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      const w = w0 + (w1 - w0) * a;
      this.at(0, 0, z0 + (z1 - z0) * ((a + b) / 2), 0, () => this.box(w, Math.abs(z1 - z0) / n, y0 - 0.4, y0 + (y1 - y0) * b));
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, data: number[], size: number) => g.setAttribute(name, new Float32BufferAttribute(data, size));
    set('position', this.position, 3);
    set('normal', this.normal, 3);
    set('aWall', this.wall, 2);
    set('aColor', this.color, 3);
    set('aInfo', this.info, 2);
    set('aId', this.ident, 2);
    return g;
  }
}
