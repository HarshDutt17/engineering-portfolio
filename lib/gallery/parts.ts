/**
 * The parts of the sculpture: procedural geometry, every edge bevelled so it
 * catches light the way machined metal and cut glass do. Units are metres-ish;
 * the whole piece is about four tall.
 */

import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Shape,
  SphereGeometry,
  Vector2,
} from 'three';

const TAU = Math.PI * 2;

/**
 * Dish a plate: push it out of its plane by kx*x² + ky*y² (+ kxy*x*y), then smooth
 * its normals. Flat plates reflect one flat colour; a shallow curve sweeps the
 * studio's softboxes across the surface, which is what makes sheet metal look worked.
 */
export function dish(src: BufferGeometry, kx: number, ky = kx, kxy = 0, edge = 0.07) {
  // Extruded caps are a few huge triangles; split them so the curve has something to bend.
  const g = new TessellateModifier(edge, 8).modify(src.index ? src.toNonIndexed() : src);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) + kx * x * x + ky * y * y + kxy * x * y);
  }
  g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
}

/** Scale a geometry's UVs: sets how large the brushing grain is on that part. */
export function grain<T extends BufferGeometry>(g: T, su = 1, sv = su): T {
  const uv = g.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    uv.needsUpdate = true;
  }
  return g;
}

function plate(shape: Shape, depth: number, bevel: number, curve = 96) {
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 5,
    curveSegments: curve,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/**
 * A crescent: a disc with a larger, offset disc taken out of it. R outer radius,
 * r inner radius, d how far the inner centre is moved (towards +x), so the thick
 * body sits at -x and the tips point at +x. The inner circle's centre is (d, 0).
 */
export function crescent(R: number, r: number, d: number, depth = 0.05, bevel = 0.016) {
  const x0 = (R * R - r * r + d * d) / (2 * d);
  const y0 = Math.sqrt(R * R - x0 * x0);
  const phi = Math.atan2(y0, x0);
  const pts: Vector2[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const a = phi + (i / N) * (TAU - 2 * phi);
    pts.push(new Vector2(R * Math.cos(a), R * Math.sin(a)));
  }
  const p1 = Math.atan2(-y0, x0 - d);
  const p2 = Math.atan2(y0, x0 - d);
  const total = TAU + p1 - p2;
  for (let i = 1; i < N; i++) {
    const a = p1 - (i / N) * total;
    pts.push(new Vector2(d + r * Math.cos(a), r * Math.sin(a)));
  }
  // The tips are knife-sharp in theory; clip them a hair so the bevel stays clean.
  return plate(new Shape(pts), depth, bevel, 1);
}

/** A leaf (vesica) of length 2L and width 2W, lying in the XY plane. */
export function leaf(L: number, W: number, depth = 0.014, bevel = 0.007) {
  const pts: Vector2[] = [];
  const N = 40;
  const hw = (x: number) => W * Math.pow(Math.max(0, 1 - (x / L) * (x / L)), 0.85);
  for (let i = 0; i <= N; i++) {
    const x = -L + (2 * L * i) / N;
    pts.push(new Vector2(x, hw(x)));
  }
  for (let i = N - 1; i > 0; i--) {
    const x = -L + (2 * L * i) / N;
    pts.push(new Vector2(x, -hw(x)));
  }
  return plate(new Shape(pts), depth, bevel, 1);
}

/**
 * A glass lens: a disc (or, with `cut`, a disc with a chord sliced off, a D) with
 * a rounded rim, in the XY plane, thickness t.
 */
export function lens(radius: number, t = 0.05, cut = 0) {
  const e = Math.min(t * 0.5, 0.02);
  if (cut === 0) {
    // Biconvex: the faces swell towards the centre by `sag`, so the glass bends what is behind it.
    const sag = radius * 0.13;
    const top = (r: number) => t / 2 + sag * (1 - (r / radius) * (r / radius));
    const prof: Vector2[] = [];
    const M = 28;
    for (let i = 0; i <= M; i++) {
      const r = ((radius - e) * i) / M;
      prof.push(new Vector2(r, -top(r)));
    }
    for (let i = 1; i <= 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
      prof.push(new Vector2(radius - e + e * Math.cos(a), -top(radius) + e + e * Math.sin(a)));
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      prof.push(new Vector2(radius - e + e * Math.cos(a), top(radius) - e + e * Math.sin(a)));
    }
    for (let i = M; i >= 0; i--) {
      const r = ((radius - e) * i) / M;
      prof.push(new Vector2(r, top(r)));
    }
    const g = new LatheGeometry(prof, 160);
    g.rotateX(Math.PI / 2);
    return g;
  }
  // D-shape: a circle with the part beyond x = cut*radius removed.
  const xc = radius * cut;
  const a0 = Math.acos(xc / radius);
  const pts: Vector2[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const a = a0 + (i / N) * (TAU - 2 * a0);
    pts.push(new Vector2(radius * Math.cos(a), radius * Math.sin(a)));
  }
  return plate(new Shape(pts), t - 2 * e, e, 1);
}

/** A sphere. */
export const ball = (r: number) => new SphereGeometry(r, 64, 40);

/** A thin cylinder (a wire or rod) of unit length along +Y, centred at the origin. */
export const rod = (r: number, radial = 10) => new CylinderGeometry(r, r, 1, radial, 1, false);

/** A plumb bob: a lathe-turned teardrop, tip down, with a small collar at the top. */
export function bob(h = 0.7, r = 0.12) {
  const prof: Vector2[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const s = i / N; // 0 tip .. 1 top
    const body = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.62)), 0.85);
    const neck = s > 0.88 ? 1 - Math.pow((s - 0.88) / 0.12, 2) * 0.62 : 1;
    prof.push(new Vector2(Math.max(0.0005, r * body * neck), s * h));
  }
  prof.push(new Vector2(0.0005, h));
  const g = new LatheGeometry(prof, 72);
  g.translate(0, -h, 0); // top at the origin, hanging down
  return g;
}

/** A small collar (ring) for joints. */
export function collar(r = 0.03, h = 0.05) {
  const g = new CylinderGeometry(r, r, h, 28, 1);
  return g;
}

/** Unused-attribute guard for tests. */
export const vertexCount = (g: BufferGeometry) => (g.getAttribute('position') as Float32BufferAttribute).count;
