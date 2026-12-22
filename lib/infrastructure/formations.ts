/**
 * The compositions. One set of shards, SHARDS of them, exists for the whole page;
 * each formation below says where every one of them stands for one part of it. They
 * are built to the measured layout (layout.ts), with the page as the plane z = 0:
 * a shard's front face sits just behind the text it carries.
 *
 *   hero      the sculpture, whole, its rings turning one inside another
 *   broken    the same, let go by the first scroll
 *   record    a deck under each employer, a pier behind the dates
 *   index     a rail under each project's title
 *   relief    one plate per component of a case study's architecture
 *   results   a row of cells, one figure in each
 *   oncall    the ring closes around the incident loop
 *   incidents three slabs
 *   about     a wall that carries the essay and comes apart above it
 *   skills    five linked clusters, one per discipline
 *   whole     the sculpture, complete
 */

import { Color, Matrix4, Quaternion, Vector3 } from 'three';
import { work } from '@/content/portfolio';
import { rng } from '../three/textures';
import { centroid, cladding, course, fracture, resample, type P } from './fracture';
import { SPAN, type Layout, type Mount, type Rect } from './layout';

export const SHARDS = 480;

export type Piece = {
  outline: P[];
  thick: number;
  pos: Vector3;
  quat: Quaternion;
  finish: Finish;
  /** 0 locked in place, 1 floating free. */
  loose: number;
  /** Turning: about its ring's own axis, and (tumble) the ring about the upright. Radians a second. */
  turning?: { centre: Vector3; axis: Vector3; roll: number; tumble: number };
  /** Metal goes dark left of this x, where text crosses it. */
  shade?: number;
  /** Reached in place, not by way of the margins. */
  direct?: boolean;
};

type Finish = { color: Color; metal: number; rough: number };

const finish = (hex: string, metal: number, rough: number): Finish => ({ color: new Color(hex), metal, rough });
const F = {
  silver: finish('#c3c6c4', 1, 0.34),
  titanium: finish('#a0a5a6', 1, 0.42),
  gunmetal: finish('#6d7779', 0.95, 0.44),
  graphite: finish('#474d50', 0.9, 0.46),
  chrome: finish('#2b2f32', 1, 0.24),
  // Under text: matte and dark, so type holds on it.
  slate: finish('#2f3437', 0.35, 0.78),
  copper: finish('#a17c5b', 1, 0.44),
};

const DEG = Math.PI / 180;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/** How far a piece has come away: displacement, tumble (radians), and freedom. */
type Break = (at: Vector3) => { by: Vector3; spin: number; loose: number } | null;

type Surface = {
  /** Share of the formation's shards (relative to its other surfaces). */
  weight: number;
  /** Or an exact number. */
  count?: number;
  build: (count: number) => Piece[];
};

export function buildFormations(l: Layout): Piece[][] {
  const random = rng(71);
  const k = SPAN / l.w;
  const X = (px: number) => (px - l.w / 2) * k;
  const Y = (px: number) => -px * k;
  const between = (a: number, b: number) => a + random() * (b - a);
  const pick = (list: Finish[]) => list[Math.floor(random() * list.length)];
  const anyTurn = () => new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 1);

  const make = (cells: P[][], frame: Matrix4, thick: number, finishes: Finish[], o: { gap?: number; relief?: number; apart?: Break } = {}) => {
    const turn = new Quaternion().setFromRotationMatrix(frame);
    return cells.map((cell): Piece => {
      const c = centroid(cell);
      const gap = o.gap ?? 0.004;
      const outline = resample(cell).map(([x, y]): P => {
        const [dx, dy] = [x - c[0], y - c[1]];
        const r = Math.hypot(dx, dy) || 1;
        const s = Math.max(0.4, 1 - gap / r);
        return [dx * s, dy * s];
      });
      // Neighbours stand a hair proud of each other, so every break catches light.
      const pos = new Vector3(c[0], c[1], -random() * (o.relief ?? 0.016)).applyMatrix4(frame);
      const f = pick(finishes);
      const quat = turn.clone();
      // Bare metal is never quite flush: a degree or two, so each facet takes its own light.
      if (f.metal > 0.5) quat.multiply(new Quaternion().slerp(anyTurn(), 0.045));
      let loose = 0;
      const away = o.apart?.(pos);
      if (away) {
        pos.add(away.by);
        quat.premultiply(new Quaternion().slerp(anyTurn(), clamp(away.spin)));
        loose = away.loose;
      }
      return { outline, thick: thick * between(0.8, 1.15), pos, quat, finish: f, loose };
    });
  };

  // --- Kinds of surface -------------------------------------------------------

  /** An upright face: left, top (px), width, height (px), front at z. */
  const face = (r: Rect, z: number, weight: number, finishes: Finish[], o: { thick?: number; count?: number; apart?: Break; relief?: number; cut?: typeof fracture } = {}): Surface => ({
    weight,
    count: o.count,
    build: (n) => make((o.cut ?? (Math.min(r.w, r.h) < 40 ? course : fracture))(r.w * k, r.h * k, n, random), new Matrix4().setPosition(X(r.x), Y(r.y + r.h), z), o.thick ?? 0.16, finishes, o),
  });
  /** A level shelf whose front edge is a rule on the page. */
  const shelf = (x: number, y: number, w: number, depth: number, weight: number, finishes: Finish[], o: { count?: number; apart?: Break; thick?: number } = {}): Surface => ({
    weight,
    count: o.count,
    build: (n) =>
      make(course(w * k, depth, n, random), new Matrix4().makeRotationX(-90 * DEG).setPosition(X(x), Y(y) - 0.012, -0.01), o.thick ?? 0.045, finishes, { ...o, relief: 0.012 }),
  });
  /** An upright divider, edge on to the reader. */
  const fin = (x: number, y: number, h: number, depth: number, count: number, finishes: Finish[]): Surface => ({
    weight: 0,
    count,
    build: (n) => make(course(depth, h * k, n, random), new Matrix4().makeRotationY(90 * DEG).setPosition(X(x), Y(y + h), -0.03), 0.05, finishes, { relief: 0.01 }),
  });
  /** A flat ring (or, with inner 0, a disc) about a centre, turned by `turn`. */
  const ring = (centre: Vector3, inner: number, outer: number, turn: Quaternion, weight: number, finishes: Finish[], o: { thick?: number; count?: number; from?: number; to?: number; apart?: Break } = {}): Surface => ({
    weight,
    count: o.count,
    build: (n) => {
      const mid = (inner + outer) / 2;
      const from = o.from ?? 0;
      const sweep = (o.to ?? 360) - from;
      const cells = fracture(sweep * DEG * mid, outer - inner, n, random).map((cell) =>
        // More corners before bending, so the pieces follow the curve.
        resample(cell).map(([a, r]): P => {
          const t = from * DEG + a / mid;
          return [Math.cos(t) * (inner + r), Math.sin(t) * (inner + r)];
        }),
      );
      return make(cells, new Matrix4().compose(centre, turn, new Vector3(1, 1, 1)), o.thick ?? 0.16, finishes, o);
    },
  });
  /**
   * A ring of blades, like a turbine's: each swept back along the ring and pitched on
   * its own radius, so the light runs round them. `band`: a plain hoop of flush arcs.
   */
  const vanes = (centre: Vector3, inner: number, outer: number, turn: Quaternion, weight: number, finishes: Finish[], o: { thick?: number; count?: number; sweep?: number; pitch?: number; band?: boolean; roll?: number; tumble?: number; from?: number; to?: number; apart?: Break } = {}): Surface => ({
    weight,
    count: o.count,
    build: (n) => {
      const from = (o.from ?? 0) * DEG;
      const step = ((o.to ?? 360) * DEG - from) / n;
      const polar = (r: number, t: number): P => [Math.cos(t) * r, Math.sin(t) * r];
      return Array.from({ length: n }, (_, i): Piece => {
        const t = from + i * step;
        const wide = step * (o.band ? 0.97 : 0.9);
        const quarters = [0, 1 / 3, 2 / 3, 1];
        const sweep = (o.sweep ?? 0.22) * (o.band ? 0 : 1);
        const cell = o.band
          ? [...quarters.map((q) => polar(outer, t + wide * q)), ...quarters.map((q) => polar(inner, t + wide * (1 - q)))]
          : [
              ...quarters.map((q) => polar(inner + (outer - inner) * q, t - sweep * Math.pow(q, 1.4))),
              ...quarters.map((q) => polar(inner + (outer - inner) * (1 - q), t + wide - sweep * Math.pow(1 - q, 1.4))),
            ];
        const c = centroid(cell);
        const radius = new Vector3(c[0], c[1], 0).normalize();
        const pos = new Vector3(c[0], c[1], 0).applyQuaternion(turn).add(centre);
        const quat = turn.clone().multiply(new Quaternion().setFromAxisAngle(radius, o.band ? 0 : (o.pitch ?? 24) * DEG));
        const away = o.apart?.(pos);
        if (away) {
          pos.add(away.by);
          quat.premultiply(new Quaternion().slerp(anyTurn(), clamp(away.spin)));
        }
        return {
          outline: resample(cell).map(([x, y]): P => [x - c[0], y - c[1]]),
          thick: o.thick ?? 0.035,
          pos,
          quat,
          finish: finishes[i % finishes.length],
          loose: away?.loose ?? 0,
          turning: o.roll || o.tumble ? { centre, axis: Z_AXIS.clone().applyQuaternion(turn), roll: o.roll ?? 0, tumble: o.tumble ?? 0 } : undefined,
        };
      });
    },
  });
  /** Straight members between two points, one shard each. */
  const bars = (list: [Vector3, Vector3, number, Finish][]): Surface => ({
    weight: 0,
    count: list.length,
    build: () =>
      list.map(([a, b, w, f]) => {
        const d = b.clone().sub(a);
        const len = d.length();
        return {
          outline: resample([[-len / 2, -w / 2], [len / 2, -w / 2], [len / 2, w / 2], [-len / 2, w / 2]]),
          thick: w,
          pos: a.clone().add(b).multiplyScalar(0.5),
          quat: new Quaternion().setFromUnitVectors(X_AXIS, d.normalize()),
          finish: f,
          loose: 0,
        };
      }),
  });
  /** Share the shards out among a formation's surfaces: always exactly SHARDS. */
  const compose = (surfaces: Surface[]): Piece[] => {
    const fixed = surfaces.reduce((n, s) => n + (s.count ?? 0), 0);
    const total = surfaces.reduce((n, s) => n + (s.count === undefined ? s.weight : 0), 0) || 1;
    let left = SHARDS - fixed;
    const spare = left;
    const free = surfaces.filter((s) => s.count === undefined);
    const pieces: Piece[] = [];
    for (const s of surfaces) {
      let n = s.count;
      if (n === undefined) {
        n = s === free[free.length - 1] ? left : Math.max(1, Math.min(left, Math.round((spare * s.weight) / total)));
        left -= n;
      }
      if (n > 0) pieces.push(...s.build(n));
    }
    return pieces;
  };

  // --- The sculpture: three rings on their own axes about a cut core ----------

  const sculpture = (c: Vector3, r: number): Surface[] => {
    const tilt = (x: number, y: number) => new Quaternion().setFromAxisAngle(X_AXIS, x * DEG).premultiply(new Quaternion().setFromAxisAngle(Y_AXIS, y * DEG));
    const metals = [F.titanium, F.silver, F.titanium, F.gunmetal];
    const darks = [F.graphite, F.gunmetal, F.graphite, F.chrome];
    return [
      vanes(c, r * 0.83, r, tilt(0, 0), 4.4, metals, { pitch: 30, sweep: 0.14, roll: 0.07 }),
      vanes(c, r * 0.6, r * 0.78, tilt(58, 24), 2.6, darks, { pitch: 26, sweep: 0.2, roll: -0.12, tumble: 0.09 }),
      vanes(c, r * 0.4, r * 0.56, tilt(-34, 58), 2.2, metals, { pitch: 28, sweep: 0.26, roll: 0.16, tumble: -0.13 }),
      vanes(c, r * 0.06, r * 0.27, tilt(18, -22), 1, darks, { pitch: 20, sweep: 0.9, roll: 0.24, tumble: 0.06 }),
      vanes(c, r * 1.02, r * 1.034, tilt(0, 0), 0, [F.silver], { band: true, thick: 0.12, count: 24, roll: -0.03 }),
      vanes(c, r * 0.802, r * 0.814, tilt(0, 0), 0, [F.copper], { band: true, thick: 0.03, count: 18, roll: -0.05 }),
    ];
  };

  const of = (kind: string) => l.mounts.filter((m) => m.kind === kind);
  const section = (id: string) => l.sections.find((s) => s.id === id);
  const sills = of('sill');

  // --- Hero -------------------------------------------------------------------
  const hero = () => {
    const a = of('aperture')[0];
    const c = new Vector3(X(a.x + a.w / 2), Y(a.y + a.h / 2), -1.5);
    const r = a.w * k * 0.62;
    // It opens from the lower right and upper left; pieces leave along the radius.
    const apart: Break = (p) => {
      const d = p.clone().sub(c);
      const angle = Math.atan2(d.y, d.x) / DEG;
      const near = (at: number, width: number) => 1 - clamp(Math.abs(((angle - at + 540) % 360) - 180) / width);
      const open = 0.22 + 0.78 * Math.max(near(-52, 95), near(138, 75));
      const e = open * between(0.3, 1.2);
      return {
        by: d.normalize().multiplyScalar(e * r * 0.85).add(new Vector3(0, -e * 0.25, between(-1.6, 0.7) * e)),
        spin: e * 1.1,
        loose: clamp(e * 1.6),
      };
    };
    const tray = of('plaque')[0];
    const list = sculpture(c, r);
    if (tray) {
      const e = 12;
      const b = { x: tray.x - e, y: tray.y - e, w: tray.w + e * 2, h: tray.h + e * 2 };
      const m = [F.graphite, F.gunmetal, F.titanium];
      list.push(
        face({ ...b, h: e }, -0.02, 0, m, { count: 5 }),
        face({ ...b, y: b.y + b.h - e, h: e }, -0.02, 0, m, { count: 5 }),
        face({ ...b, w: e }, -0.02, 0, m, { count: 6 }),
        face({ ...b, x: b.x + b.w - e, w: e }, -0.02, 0, m, { count: 6 }),
      );
    }
    if (sills[0]) list.push(shelf(sills[0].x + 30, sills[0].y, sills[0].w - 60, 0.8, 0, [F.graphite, F.gunmetal, F.titanium], { count: 34 }));
    const whole = compose(list).map((p) => (p.turning ? { ...p, shade: X(l.w * 0.395) } : p));
    return { whole, apart };
  };

  // --- Experience ---------------------------------------------------------------
  const record = (n: Mount) => {
    const decks = of('deck');
    const roles = of('role');
    const edge = (roles[0]?.x ?? n.x + n.w * 0.24) - 30;
    const left = n.x - 22;
    const right = n.x + n.w + 22;
    const foot = n.y + n.h + 40;
    // The far end of every deck is still arriving.
    const apart: Break = (p) => {
      const e = Math.pow(smooth(X(right) - 1.5, X(right) + 0.1, p.x), 2) * between(0.2, 1);
      return e < 0.06 ? null : { by: new Vector3(e * 0.5, between(-0.3, 0.45) * e, -e * between(0, 0.9)), spin: e * 0.5, loose: e };
    };
    const list: Surface[] = [];
    decks.forEach((d, i) => {
      const next = decks[i + 1]?.y ?? foot;
      list.push(shelf(edge, d.y, right - edge, 1.5, 2.2, [F.gunmetal, F.graphite, F.titanium], { apart }));
      list.push(face({ x: edge, y: d.y - 2, w: right - edge - 60, h: 9 }, 0, 0, [F.titanium, F.silver, F.gunmetal], { count: 7, thick: 0.08 }));
      list.push(face({ x: left, y: d.y + 5, w: edge - left - 8, h: next - d.y - 10 }, -0.05, 0.4 + (next - d.y) / 420, [F.slate], { thick: 0.1 }));
    });
    // One line down the pier's edge, coupled at every role: progression.
    const line: [Vector3, Vector3, number, Finish][] = [];
    let y = n.y - 20;
    for (const r of [...roles.map((o) => o.y + 14), foot]) {
      line.push([new Vector3(X(edge) + 0.03, Y(y + 7), -0.06), new Vector3(X(edge) + 0.03, Y(r - 7), -0.06), 0.022, F.copper]);
      y = r;
    }
    list.push(bars(line));
    for (const r of roles) list.push(ring(new Vector3(X(edge) + 0.03, Y(r.y + 14), -0.04), 0.005, 0.055, new Quaternion(), 0, [F.copper], { count: 3, thick: 0.08 }));
    return compose(list);
  };

  // --- Work: index --------------------------------------------------------------
  const index = (rows: Mount[]) =>
    compose(
      rows.flatMap((r, i) => [
        shelf(r.x - 16, r.y + r.h, r.w + 32, 0.75 + i * 0.12, 1, [F.graphite, F.gunmetal, F.titanium], {
          apart: (p) => {
            // Each rail is a little more complete than the one above it.
            const e = Math.pow(smooth(X(r.x + r.w * (0.45 + i * 0.16)), X(r.x + r.w), p.x), 2) * between(0, 0.9);
            return e < 0.06 ? null : { by: new Vector3(e * 0.7, between(-0.2, 0.55) * e, -e * 1.4), spin: e * 0.7, loose: e };
          },
        }),
      ]),
    );

  // --- Work: architecture ---------------------------------------------------------
  const relief = (n: Mount) => {
    const list: Surface[] = [];
    const diagram = work.find((c) => c.id === n.id)?.diagram;
    for (const p of n.parts) {
      list.push(face(p, -0.02, 0, p.tone === 'muted' ? [F.slate] : [F.slate, F.slate, F.graphite], { count: 4, thick: 0.26, relief: 0.008 }));
      list.push(face({ x: p.x, y: p.y + p.h - 1, w: p.w, h: 3 }, 0, 0, [p.tone === 'accent' ? F.copper : F.titanium], { count: 1, thick: 0.05 }));
    }
    const lines: [Vector3, Vector3, number, Finish][] = [];
    for (const edge of diagram?.edges ?? []) {
      const p = n.parts[diagram!.nodes.findIndex((o) => o.id === edge.from)];
      const q = n.parts[diagram!.nodes.findIndex((o) => o.id === edge.to)];
      if (!p || !q) continue;
      const side = (r: Rect, d: string): P =>
        d === 't' ? [r.x + r.w / 2, r.y] : d === 'b' ? [r.x + r.w / 2, r.y + r.h] : d === 'l' ? [r.x, r.y + r.h / 2] : [r.x + r.w, r.y + r.h / 2];
      const [s1, s2] = [edge.fromSide ?? 'r', edge.toSide ?? 'l'];
      const [a, b] = [side(p, s1), side(q, s2)];
      const [up1, up2] = ['tb'.includes(s1), 'tb'.includes(s2)];
      const mid: P[] =
        up1 && up2 ? [[a[0], (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2]] : !up1 && !up2 ? [[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]]] : up1 ? [[a[0], b[1]]] : [[b[0], a[1]]];
      const pts = [a, ...mid, b];
      for (let i = 1; i < pts.length; i++) {
        if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 3) continue;
        lines.push([new Vector3(X(pts[i - 1][0]), Y(pts[i - 1][1]), -0.16), new Vector3(X(pts[i][0]), Y(pts[i][1]), -0.16), 0.03, F.copper]);
      }
    }
    list.push(bars(lines));
    // The bed the plates stand on, breaking away towards its edges.
    const c = new Vector3(X(n.x + n.w / 2), Y(n.y + n.h / 2), 0);
    list.push(
      face({ x: n.x - 26, y: n.y - 40, w: n.w + 52, h: n.h + 70 }, -0.42, 1, [F.slate], {
        cut: cladding,
        thick: 0.05,
        relief: 0.03,
        apart: (p) => {
          const e = Math.pow(smooth(0.72, 1.06, Math.max(Math.abs(p.x - c.x) / (n.w * k * 0.5), Math.abs(p.y - c.y) / (n.h * k * 0.56))), 1.6) * between(0, 1);
          return e < 0.08 ? null : { by: new Vector3(Math.sign(p.x - c.x) * e * 0.3, (p.y - c.y) * e * 0.16, -e * 1.9), spin: e * 0.55, loose: e * 0.8 };
        },
      }),
    );
    return compose(list);
  };

  // --- Work: results ----------------------------------------------------------------
  const results = (n: Mount) => {
    const top = n.parts[0].y;
    const foot = n.y + n.h + 8;
    const columns = n.parts.filter((p) => Math.abs(p.y - top) < 4);
    return compose([
      shelf(n.x - 14, foot, n.w + 28, 1.3, 3, [F.gunmetal, F.graphite, F.titanium]),
      shelf(n.x - 14, top, n.w + 28, 0.9, 2, [F.graphite, F.gunmetal]),
      face({ x: n.x - 14, y: foot, w: n.w + 28, h: 8 }, 0, 0, [F.titanium, F.silver], { count: 12, thick: 0.06 }),
      face({ x: n.x - 14, y: top, w: n.w + 28, h: 5 }, 0, 0, [F.titanium, F.gunmetal], { count: 12, thick: 0.05 }),
      ...[...columns.map((c) => c.x - 12), n.x + n.w + 8].map((x) => fin(x, top, foot - top, 0.9, 5, [F.gunmetal, F.graphite])),
      face({ x: n.x - 14, y: top, w: n.w + 28, h: foot - top }, -0.95, 3.2, [F.slate, F.chrome, F.graphite], { cut: cladding, thick: 0.05, relief: 0.05 }),
    ]);
  };

  // --- On call ------------------------------------------------------------------------
  const oncall = (n: Mount, rows: Mount[]) => {
    const c = n.circle!;
    const r = c.r * k;
    const centre = new Vector3(X(c.x), Y(c.y), -0.12);
    const back = (z: number) => centre.clone().add(new Vector3(0, 0, z));
    const flat = new Quaternion();
    const braces: [Vector3, Vector3, number, Finish][] = [];
    // Every brace has its twin: primary and standby.
    for (const a of [45, 135, 225, 315]) {
      for (const o of [-5, 5]) {
        const at = (d: number, z: number) => new Vector3(centre.x + Math.cos((a + o) * DEG) * d, centre.y + Math.sin((a + o) * DEG) * d, z);
        braces.push([at(r * 1.14, -0.4), at(r * 1.95, -1.4), 0.06, F.gunmetal]);
      }
    }
    return compose([
      vanes(back(-0.05), r * 0.88, r * 1.12, flat, 3, [F.graphite, F.gunmetal], { sweep: 0.16, pitch: 20, roll: -0.05 }),
      vanes(back(0.02), r * 1.135, r * 1.16, flat, 0, [F.titanium, F.silver], { band: true, thick: 0.2, count: 24 }),
      vanes(back(-0.3), r * 0.56, r * 0.8, flat, 1.6, [F.chrome, F.graphite], { sweep: -0.34, roll: 0.09 }),
      vanes(back(-0.6), r * 0.05, r * 0.5, flat, 0.9, [F.slate], { sweep: 1, pitch: 12, roll: -0.12 }),
      // Four outer arcs, clear of the labels, each still closing on its brace.
      ...[45, 135, 225, 315].map((a) =>
        vanes(back(-1.5), r * 2.05, r * 2.3, flat, 0.5, [F.graphite, F.gunmetal, F.titanium], {
          from: a - 19,
          to: a + 19,
          apart: (p) => {
            const d = p.clone().sub(centre).setZ(0);
            const off = Math.abs(((Math.atan2(d.y, d.x) / DEG - a + 540) % 360) - 180);
            const e = smooth(8, 19, off) * between(0.2, 0.8);
            return e < 0.05 ? null : { by: d.normalize().multiplyScalar(e * 0.7).setZ(-e * 1.2), spin: e * 0.5, loose: e };
          },
        }),
      ),
      bars(braces),
      ...rows.map((s) => shelf(s.x - 12, s.y, s.w + 24, 0.8, 1.1, [F.gunmetal, F.graphite, F.titanium])),
    ]);
  };

  const incidents = (slabs: Mount[]) =>
    compose(
      slabs.flatMap((n) => {
        const r = { x: n.x - 20, y: n.y - 14, w: n.w + 28, h: n.h + 46 };
        return [
          face(r, -0.05, 3, [F.slate], { thick: 0.12, relief: 0.012 }),
          face({ ...r, y: r.y - 5, h: 5 }, -0.03, 0, [F.titanium, F.gunmetal], { count: 5, thick: 0.52 }),
          // Its back, sheared off and left standing behind.
          face({ x: r.x + 26, y: r.y - 60, w: r.w - 10, h: r.h * 0.6 }, -1.3, 0.8, [F.graphite, F.chrome], { cut: cladding, thick: 0.05, relief: 0.1 }),
        ];
      }),
    );

  // --- About ------------------------------------------------------------------------------
  const about = (n: Mount) => {
    const s = section('about');
    const label = s?.label ?? n.y - 300;
    const top = (s?.top ?? n.y - 700) + 40;
    const left = n.x - 60;
    const right = l.w - n.x * 0.12;
    const foot = n.y + n.h + 70;
    const line = Y(label - 24);
    const reach = Math.max(0.5, Y(top) - line);
    return compose([
      face({ x: left, y: top, w: right - left, h: foot - top }, -0.08, 1, [F.slate, F.slate, F.slate, F.graphite], {
        thick: 0.09,
        relief: 0.02,
        apart: (p) => {
          // Whole behind the words; above them it lets go, further the higher it is.
          const slope = line + (X(right) - p.x) * 0.09;
          const e = Math.pow(clamp((p.y - slope) / reach), 1.35) * between(0.55, 1.25);
          if (e < 0.02) return null;
          return {
            by: new Vector3((p.x - X(left)) * e * 0.1 + between(-0.5, 0.7) * e, e * between(0, 1.1), between(-3.4, 0.5) * e),
            spin: e * 0.95,
            loose: clamp(e * 1.4),
          };
        },
      }),
    ]);
  };

  // --- Skills -------------------------------------------------------------------------------
  const skills = (n: Mount) => {
    const columns = n.parts.filter((p) => Math.abs(p.y - n.parts[0].y) < 4);
    const room = l.vh * 0.42;
    const heights = [0.5, 0.36, 0.62, 0.4, 0.54];
    const nodes = columns.map((c, i) => new Vector3(X(c.x + c.w / 2), Y(n.y + n.h + room * heights[i % 5]), -0.5 - (i % 2) * 0.7));
    const r = Math.min(columns[0].w * k * 0.46, room * k * 0.32);
    const links: [Vector3, Vector3, number, Finish][] = [];
    nodes.forEach((a, i) => {
      for (const step of [1, 2]) {
        const b = nodes[i + step];
        if (!b) continue;
        const d = b.clone().sub(a).normalize().multiplyScalar(r * 0.7);
        const off = new Vector3(0, step === 1 ? 0 : -r * 0.55, step === 1 ? 0 : -0.5);
        links.push([a.clone().add(d).add(off), b.clone().sub(d).add(off), step === 1 ? 0.035 : 0.02, step === 1 ? F.titanium : F.copper]);
      }
      // Tied up to its own column.
      links.push([new Vector3(a.x, Y(n.y + n.h + 8), a.z), a.clone().add(new Vector3(0, r * 0.95, 0)), 0.02, F.gunmetal]);
    });
    const tilt = (i: number) => new Quaternion().setFromAxisAngle(Y_AXIS, (i - 2) * -9 * DEG).multiply(new Quaternion().setFromAxisAngle(X_AXIS, (i % 2 ? 16 : -12) * DEG));
    return compose([
      shelf(n.x - 12, n.y, n.w + 24, 0.7, 1.6, [F.graphite, F.gunmetal, F.titanium]),
      ...nodes.flatMap((c, i) => [
        // As many inner pieces as the discipline is broad.
        vanes(c, r * 0.05, r * 0.64, tilt(i), 1, [F.graphite, F.gunmetal], { sweep: [0.9, -0.9, 0.3, 1.5, -0.4][i % 5], roll: i % 2 ? 0.18 : -0.18 }),
        vanes(c, r * 0.74, r, tilt(i), 1.5, [F.titanium, F.silver, F.gunmetal], { sweep: 0.18, pitch: 28, roll: i % 2 ? -0.08 : 0.08 }),
      ]),
      bars(links),
    ]);
  };

  // --- Contact ----------------------------------------------------------------------------------
  const whole = (ground: Mount) => {
    // To the right, behind the closing words, running a little off the page; only its
    // far edge is lit, so the links read over it. On a portrait page, centred.
    const tall = l.vh > l.w;
    const r = Math.min(l.vh * 0.5, l.w * (tall ? 0.42 : 0.36)) * k;
    const c = new Vector3(tall ? 0 : X(l.w * 0.8), Y(ground.y - l.vh * 0.42), -r * 1.1);
    if (tall) return compose(sculpture(c, r));
    return compose(sculpture(c, r)).map((p) => ({ ...p, shade: c.x + r * 0.62 }));
  };

  // --- In page order ------------------------------------------------------------------------------
  const work0 = section('work')?.top ?? 0;
  const oncall0 = section('on-call')?.top ?? 0;
  const out: Piece[][] = [];
  const first = of('aperture')[0] ? hero() : null;
  if (first) out.push(first.whole);
  if (of('pier')[0]) out.push(record(of('pier')[0]));
  const rows = sills.filter((s) => s.y > work0 && s.y < oncall0);
  if (rows.length) out.push(index(rows));
  [...of('relief'), ...of('niches')].sort((a, b) => a.y - b.y).forEach((n) => out.push(n.kind === 'relief' ? relief(n) : results(n)));
  if (of('loop')[0]) out.push(oncall(of('loop')[0], sills.filter((s) => s.y > oncall0)));
  if (of('slab').length) out.push(incidents(of('slab')));
  if (of('wall')[0]) out.push(about(of('wall')[0]));
  if (of('lattice')[0]) out.push(skills(of('lattice')[0]));
  if (of('ground')[0]) out.push(whole(of('ground')[0]));

  // The first formation again, let go: the same shards in the same order.
  const letGo = (whole: Piece[], apart: Break) =>
    whole.map((p): Piece => {
      const away = p.turning && apart(p.pos);
      if (!away) return { ...p, direct: true };
      return {
        ...p,
        pos: p.pos.clone().add(away.by),
        quat: new Quaternion().slerp(anyTurn(), clamp(away.spin)).multiply(p.quat),
        loose: away.loose,
        direct: true,
      };
    });

  // Match shards top to top and left to left, so paths run together instead of crossing.
  for (const f of out) {
    if (f.length !== SHARDS) throw new Error(`formation has ${f.length} shards`);
    f.sort((a, b) => b.pos.y - a.pos.y);
    const band = SHARDS / 10;
    for (let i = 0; i < 10; i++) {
      f.splice(i * band, band, ...f.slice(i * band, (i + 1) * band).sort((a, b) => a.pos.x - b.pos.x));
    }
  }
  if (first) out.splice(1, 0, letGo(out[0], first.apart));
  return out;
}

