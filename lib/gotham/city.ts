/**
 * The city, building by building. One monumental tower stands left of centre; slim
 * ribbed skyscrapers climb towards it unevenly, all on one street grid, low in front so
 * its whole height reads. Nothing has a ground floor: every shaft runs down into the
 * mist. Units: the great spire is about five tall; street level is 0.
 */

import { CircleGeometry, ExtrudeGeometry, Matrix4, RingGeometry, Shape, type BufferGeometry } from 'three';
import { Kind, Masonry, ngon, rect, ribbed } from './masonry';

type Stage = { w: number; d: number; h: number; bays: number };
type Crown = 'spire' | 'deco' | 'mansard' | 'horns' | 'pinnacles';

/** How far the shafts run on below the mist. */
const DEEP = 0.9;
/** The street grid's angle to the viewer. */
const GRID = 0.36;

export function buildCity(): BufferGeometry {
  const c = new Masonry();

  /** Thin upright blades on all four faces, standing above the parapet. */
  const blades = (w: number, d: number, y0: number, y1: number, count: number) => {
    for (const [side, span, out] of [[0, w, d], [1, d, w], [2, w, d], [3, d, w]]) {
      c.at(0, 0, 0, (side * Math.PI) / 2, () => {
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
          const rise = (y1 - y0) * (1 - 0.35 * Math.abs(t));
          c.at(t * span * 0.36, 0, out / 2, 0, () => c.loft(rect(0.022, 0.05), y0, y0 + rise, { s1: 0.45 }));
        }
      });
    }
  };

  const tower = (x: number, z: number, seed: number, stages: Stage[], crown: Crown, crownHeight: number, turn = 0) => {
    c.seed = seed;
    c.at(x, 0, z, GRID + turn, () => {
      let y = 0;
      stages.forEach((s, i) => {
        c.loft(ribbed(s.w, s.d, s.bays, 0.034), i ? y : -DEEP, y + s.h, { kind: Kind.facade });
        y += s.h;
        c.cornice(s.w, s.d, y, 0.014);
        const next = stages[i + 1];
        if (next && s.w - next.w > 0.05) {
          c.corners(s.w - 0.04, s.d - 0.04, y + 0.02, 0.036, 0.2 + s.w * 0.2);
          blades(next.w, next.d, y, y + 0.2, 2);
        }
      });
      const { w, d } = stages[stages.length - 1];
      y += 0.022;
      if (crown === 'spire') {
        c.corners(w - 0.03, d - 0.03, y, 0.034, crownHeight * 0.4);
        c.loft(ngon(w * 0.4, 8, true), y, y + 0.2, { kind: Kind.facade });
        c.spire(w * 0.41, y + 0.2, crownHeight - 0.2);
      } else if (crown === 'deco') {
        // Setbacks closing on a mast, every face finned.
        let [sw, sd] = [w, d];
        for (let i = 0; i < 3; i++) {
          sw *= 0.76;
          sd *= 0.76;
          const h = crownHeight * [0.2, 0.17, 0.14][i];
          c.loft(ribbed(sw, sd, 2, 0.018), y, y + h, { kind: Kind.facade });
          blades(sw, sd, y - 0.02, y + h + 0.06, 3);
          y += h;
          c.cornice(sw, sd, y, 0.008);
          y += 0.02;
        }
        c.loft(ngon(sw * 0.34, 6), y, y + crownHeight * 0.2, { kind: Kind.metal, s1: 0.4 });
        c.loft(ngon(0.012, 6), y + crownHeight * 0.18, y + crownHeight * 0.62, { kind: Kind.metal, s1: 0.25 });
      } else if (crown === 'mansard') {
        c.loft(rect(w * 0.98, d * 0.98), y, y + crownHeight * 0.6, { kind: Kind.metal, s1: 0.62 });
        c.cornice(w * 0.6, d * 0.6, y + crownHeight * 0.62, 0.01);
        c.corners(w * 0.56, d * 0.56, y + crownHeight * 0.62, 0.026, crownHeight * 0.55);
        c.corners(w - 0.03, d - 0.03, y, 0.03, crownHeight * 0.5);
      } else if (crown === 'horns') {
        // Two swept fins, up and outward: a watchful outline.
        c.loft(ribbed(w * 0.8, d * 0.8, 2, 0.018), y, y + 0.2, { kind: Kind.facade });
        c.cornice(w * 0.8, d * 0.8, y + 0.2, 0.01);
        for (const s of [0, Math.PI]) {
          const fin = new Shape();
          fin.moveTo(0, 0);
          fin.lineTo(w * 0.43, 0);
          fin.quadraticCurveTo(w * 0.4, crownHeight * 0.55, w * 0.5, crownHeight);
          fin.quadraticCurveTo(w * 0.16, crownHeight * 0.62, w * 0.1, crownHeight * 0.26);
          fin.lineTo(0, crownHeight * 0.2);
          fin.closePath();
          const g = new ExtrudeGeometry(fin, { depth: d * 0.3, bevelEnabled: false, curveSegments: 12 });
          c.add(g, new Matrix4().makeRotationY(s).multiply(new Matrix4().makeTranslation(0, y + 0.2, -d * 0.15)), Kind.metal);
        }
      } else {
        c.corners(w - 0.03, d - 0.03, y, 0.034, crownHeight);
        blades(w, d, y - 0.1, y + crownHeight * 0.45, 3);
      }
    });
  };

  // --- The great tower -----------------------------------------------------------
  c.seed = 0.5;
  c.at(-0.14, 0, -0.06, GRID, () => {
    c.loft(ribbed(0.94, 0.94, 5, 0.04), -DEEP, 1.12, { kind: Kind.facade });
    c.cornice(0.94, 0.94, 1.12, 0.02);
    c.loft(ribbed(0.74, 0.74, 5, 0.036), 1.12, 2.44, { kind: Kind.facade });
    c.cornice(0.74, 0.74, 2.44, 0.02);
    // Piers climb the corners and let go as pinnacles, the flyers leaping in from them.
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      c.at(sx * 0.44, 0, sz * 0.44, 0, () => {
        c.loft(ribbed(0.13, 0.13, 1, 0.014), -DEEP, 1.5, { kind: Kind.facade });
        c.cornice(0.13, 0.13, 1.5, 0.01);
        c.pinnacle(0, 1.52, 0, 0.085, 0.62);
      });
      c.flyer(-0.6, 1.4, -0.46, 1.86, Math.atan2(-sz, -sx) + Math.PI, 0.036);
      c.at(sx * 0.345, 0, sz * 0.345, 0, () => {
        c.loft(rect(0.095, 0.095), 1.12, 2.62);
        c.pinnacle(0, 2.62, 0, 0.075, 0.6);
      });
      c.flyer(-0.46, 2.52, -0.3, 2.94, Math.atan2(-sz, -sx) + Math.PI, 0.028);
    }
    blades(0.74, 0.74, 2.3, 2.76, 4);
    c.loft(ribbed(0.53, 0.53, 3, 0.03), 2.44, 3.2, { kind: Kind.facade });
    c.cornice(0.53, 0.53, 3.2, 0.02);
    c.corners(0.52, 0.52, 3.22, 0.05, 0.62);
    c.belfry(0.43, 3.22, 0.4);
    c.cornice(0.43, 0.43, 3.62, 0.016);
    c.corners(0.41, 0.41, 3.64, 0.034, 0.46);
    c.loft(ribbed(0.3, 0.3, 2, 0.02), 3.64, 3.86, { kind: Kind.facade });
    blades(0.3, 0.3, 3.62, 4.02, 2);
    c.spire(0.165, 3.86, 1.24);
    // The rose window, on the two faces the visitor sees.
    for (const q of [0, 3]) {
      c.at(0, 0, 0, (q * Math.PI) / 2, () => {
        const out = 0.378;
        const place = (z: number) => new Matrix4().makeTranslation(0, 2.12, z);
        c.add(new CircleGeometry(0.15, 32), place(out), Kind.glow);
        c.add(new RingGeometry(0.138, 0.186, 32), place(out + 0.012), Kind.stone);
        c.add(new RingGeometry(0.04, 0.056, 16), place(out + 0.01), Kind.metal);
        for (let i = 0; i < 12; i++) {
          const spoke = new Shape();
          spoke.moveTo(0.05, -0.005);
          spoke.lineTo(0.145, -0.008);
          spoke.lineTo(0.145, 0.008);
          spoke.lineTo(0.05, 0.005);
          const g = new ExtrudeGeometry(spoke, { depth: 0.012, bevelEnabled: false });
          c.add(g, place(out).multiply(new Matrix4().makeRotationZ((i * Math.PI) / 6)), Kind.metal);
        }
      });
    }
  });

  // --- Behind: tall, thinning into the mist ----------------------------------------
  tower(-0.98, -0.95, 0.21, [{ w: 0.46, d: 0.46, h: 2.2, bays: 3 }, { w: 0.34, d: 0.34, h: 0.62, bays: 2 }], 'spire', 1.0);
  tower(0.52, -1.1, 0.83, [{ w: 0.54, d: 0.46, h: 2.3, bays: 4 }, { w: 0.42, d: 0.36, h: 0.62, bays: 3 }], 'deco', 0.94);
  tower(-0.42, -1.6, 0.37, [{ w: 0.5, d: 0.4, h: 3.0, bays: 3 }], 'pinnacles', 0.3);
  tower(1.36, -0.92, 0.12, [{ w: 0.4, d: 0.4, h: 1.75, bays: 3 }, { w: 0.29, d: 0.29, h: 0.44, bays: 2 }], 'spire', 0.8);
  tower(-1.62, -0.7, 0.66, [{ w: 0.4, d: 0.4, h: 1.62, bays: 3 }], 'mansard', 0.46);

  // --- Beside: the middle ground ------------------------------------------------------
  tower(0.92, -0.14, 0.58, [{ w: 0.46, d: 0.42, h: 1.5, bays: 3 }, { w: 0.35, d: 0.32, h: 0.7, bays: 2 }], 'horns', 0.52);
  tower(-1.12, -0.08, 0.91, [{ w: 0.4, d: 0.4, h: 1.2, bays: 3 }, { w: 0.3, d: 0.3, h: 0.42, bays: 2 }], 'deco', 0.7);
  tower(1.56, -0.16, 0.44, [{ w: 0.34, d: 0.38, h: 1.06, bays: 2 }], 'pinnacles', 0.24);

  // --- In front: low, so nothing hides the great tower -----------------------------------
  tower(0.52, 0.66, 0.3, [{ w: 0.34, d: 0.32, h: 0.86, bays: 2 }, { w: 0.24, d: 0.23, h: 0.24, bays: 2 }], 'deco', 0.46);
  tower(-0.6, 0.72, 0.74, [{ w: 0.36, d: 0.3, h: 0.74, bays: 3 }], 'pinnacles', 0.2);
  tower(1.14, 0.5, 0.18, [{ w: 0.3, d: 0.3, h: 0.72, bays: 2 }], 'spire', 0.56);
  tower(0.0, 1.0, 0.62, [{ w: 0.3, d: 0.26, h: 0.4, bays: 2 }], 'mansard', 0.26);
  tower(-1.5, 0.42, 0.52, [{ w: 0.28, d: 0.3, h: 0.66, bays: 2 }], 'pinnacles', 0.18);

  // --- Bridges --------------------------------------------------------------------------
  c.seed = 0.4;
  c.bridge(0.2, -0.1, 0.72, -0.12, 1.3, 3);
  c.bridge(-0.98, -0.08, -0.52, -0.06, 0.98, 3);
  c.bridge(-0.82, -0.86, -0.42, -0.4, 1.72, 3);
  c.bridge(1.06, -0.3, 1.32, -0.76, 1.2, 3);
  c.bridge(-0.5, 0.62, -0.32, 0.34, 0.52, 2);

  return c.build();
}
