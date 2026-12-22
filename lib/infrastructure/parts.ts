/**
 * The vocabulary of the Infrastructure Core: finned blades, deck sectors, girders
 * and conduits, plus `Batch`, which gathers parts by material and merges them so
 * a structure of many hundreds of pieces costs a few dozen draw calls.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  Path,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const DEG = Math.PI / 180;
export const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** A point at radius r, height y, azimuth a (degrees). */
export const polar = (r: number, a: number, y = 0) => new Vector3(r * Math.cos(a * DEG), y, -r * Math.sin(a * DEG));

/**
 * UVs projected from the dominant axis, in world units: every part gets the same
 * panel and brush density, whatever its size.
 */
function boxUV(g: BufferGeometry, scale: number) {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2));
    const ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2));
    const nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      const [u, v] = ny >= nx && ny >= nz ? [p.getX(k), p.getZ(k)] : nx >= nz ? [p.getZ(k), p.getY(k)] : [p.getX(k), p.getY(k)];
      uv[k * 2] = u * scale;
      uv[k * 2 + 1] = v * scale;
    }
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
}

export class Batch {
  private parts = new Map<Material, BufferGeometry[]>();

  /** Add a part (the geometry is consumed), optionally transformed. */
  add(geometry: BufferGeometry, material: Material, matrix?: Matrix4) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    if (matrix) g.applyMatrix4(matrix);
    g.clearGroups();
    if (!g.getAttribute('aFlow')) boxUV(g, 0.55);
    let list = this.parts.get(material);
    if (!list) this.parts.set(material, (list = []));
    list.push(g);
  }

  /** Merge into one mesh per material under `group`. Returns the merged geometries, for disposal. */
  build(group: Group, shadows = true): BufferGeometry[] {
    const out: BufferGeometry[] = [];
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new Mesh(merged, material);
      const lit = !merged.getAttribute('aFlow');
      mesh.castShadow = shadows && lit;
      mesh.receiveShadow = lit;
      group.add(mesh);
      out.push(merged);
    }
    this.parts.clear();
    return out;
  }
}

/** A chamfered box. */
export function block(w: number, h: number, d: number, r = 0.008) {
  return new RoundedBoxGeometry(w, h, d, 1, Math.min(r, Math.min(w, h, d) * 0.45));
}

/** Place a geometry at `pos`, turned `yaw` radians about the vertical. */
export function at(pos: Vector3, yaw = 0) {
  return new Matrix4().makeRotationY(yaw).setPosition(pos);
}

/** A girder member (square) or pipe (round) running from a to b. */
export function strut(a: Vector3, b: Vector3, thick: number, round = false): [BufferGeometry, Matrix4] {
  const d = b.clone().sub(a);
  const len = d.length();
  const g = round ? new CylinderGeometry(thick / 2, thick / 2, len, 8, 1) : block(thick, len, thick, thick * 0.2);
  const q = new Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize());
  const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, v3(1, 1, 1));
  return [g, m];
}

/** An annular sector lying flat: radii rIn..rOut, azimuth a0..a1 (degrees), centred on y = 0. */
export function sector(rIn: number, rOut: number, a0: number, a1: number, h: number, bevel = 0.012) {
  const s = new Shape();
  s.absarc(0, 0, rOut - bevel, a0 * DEG, a1 * DEG, false);
  s.absarc(0, 0, rIn + bevel, a1 * DEG, a0 * DEG, true);
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: Math.max(0.004, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: Math.max(8, Math.round((a1 - a0) / 3)),
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2 + bevel, 0);
  return g;
}

/**
 * A blade: a buttress-like outline in the radial plane (x = radius, y = height),
 * with slots cut through it, extruded to a thin fin in +X from the axis.
 */
export function blade(outline: [number, number][], slots: [number, number, number, number][], depth: number, bevel = 0.012) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  for (const [x, y, w, h] of slots) {
    const hole = new Path();
    hole.moveTo(x, y);
    hole.lineTo(x + w, y + h * 0.18);
    hole.lineTo(x + w, y + h);
    hole.lineTo(x, y + h * 0.82);
    hole.closePath();
    shape.holes.push(hole);
  }
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/**
 * A light channel along a polyline. Carries `aFlow` (distance along the path,
 * phase), which the data shader turns into travelling pulses.
 */
export function channel(points: Vector3[], width: number, phase: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = a.distanceTo(b);
    const [raw, m] = strut(a, b, width);
    const g = raw.index ? raw.toNonIndexed() : raw;
    g.applyMatrix4(m);
    const p = g.getAttribute('position');
    const flow = new Float32Array(p.count * 2);
    const dir = b.clone().sub(a).normalize();
    const q = new Vector3();
    for (let k = 0; k < p.count; k++) {
      q.fromBufferAttribute(p, k).sub(a);
      flow[k * 2] = run + Math.min(len, Math.max(0, q.dot(dir)));
      flow[k * 2 + 1] = phase;
    }
    g.setAttribute('aFlow', new Float32BufferAttribute(flow, 2));
    g.clearGroups();
    parts.push(g);
    run += len;
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Points along an arc at radius r, height y. */
export function arc(r: number, a0: number, a1: number, y: number, step = 4) {
  const n = Math.max(2, Math.ceil((a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n, y));
}
