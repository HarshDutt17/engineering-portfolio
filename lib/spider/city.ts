/**
 * The city, composed like a comic page. Buildings are placed by where they land on the
 * drawing: `dx` across from the focal axis (the gap between the name and the portrait),
 * `y` down from the top, both in pixels of a 1440 by 931 hero, and `d`, how far away.
 * The deco tower stands on the axis; everything else leans out from it.
 */

import { Vector3, type BufferGeometry } from 'three';
import { Press, Skin } from './press';

/** The drawing's lens: focal length and horizon, in the same pixels. */
export const FOCAL = 800;
export const HORIZON = 700;
/** Where the parapet's top edge lands, and how far away it is. */
export const LEDGE = { y: 752, d: 5.5 };

/** The theme's inks (spider.css), with a deeper blue and a lighter purple for depth. */
export const INK = { blue: '#2865d8', deep: '#1d459c', red: '#e52b36', wine: '#8f1a2c', purple: '#6a4aa8', paper: '#f1eee8', night: '#1a1a26' };

/** A point of the drawing, in the world. */
export const place = (dx: number, y: number, d: number) => new Vector3((dx * d) / FOCAL, ((HORIZON - y) * d) / FOCAL, -d);

const STREET = -5;

/** The New York water tower: legs, hoops, staves and a conical hat. */
export function waterTank(c: Press, r: number, y: number) {
    const legs = r * 1.5;
    const k = r * 0.72;
    c.paint(INK.night);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.beam(new Vector3(sx * k * 1.12, y, sz * k * 1.12), new Vector3(sx * k, y + legs, sz * k), r * 0.13);
    for (const s of [-1, 1]) {
      c.beam(new Vector3(-k * 1.08, y + legs * 0.12, s * k), new Vector3(k, y + legs * 0.86, s * k), r * 0.07);
      c.beam(new Vector3(k * 1.08, y + legs * 0.12, s * k), new Vector3(-k, y + legs * 0.86, s * k), r * 0.07);
    }
    c.box(r * 2.05, r * 2.05, y + legs, y + legs + r * 0.12);
    const [y0, h] = [y + legs + r * 0.12, r * 1.95];
    c.paint(INK.red);
    c.drum(r, y0, y0 + h, 0.95, 28, 2);
    c.paint(INK.night);
    for (const t of [0.1, 0.36, 0.62, 0.88]) c.drum(r * (1.025 - 0.05 * t), y0 + h * t, y0 + h * t + r * 0.055, 1, 28);
    c.paint(INK.blue);
    c.drum(r * 1.12, y0 + h, y0 + h + r * 0.82, 0.03, 14, 1);
}

/** The one figure in the book: somebody in a long coat and a red scarf, for scale. */
export function figure(c: Press, h: number) {
  const u = h / 10;
  c.paint(INK.night);
  for (const s of [-1, 1]) c.at(s * 0.55 * u, 0, 0, 0, () => c.box(0.62 * u, 0.8 * u, 0, 3 * u, 0.9));
  c.drum(1.75 * u, 1.9 * u, 7.4 * u, 0.62, 9);
  c.drum(1.25 * u, 7.4 * u, 8 * u, 0.5, 9);
  c.paint(INK.paper).drum(0.72 * u, 8.2 * u, 9.6 * u, 0.86, 10);
  c.paint(INK.night).drum(0.82 * u, 9.1 * u, 10 * u, 0.55, 10);
  c.paint(INK.red).drum(0.92 * u, 7.75 * u, 8.35 * u, 0.95, 10);
  c.beam(new Vector3(0.4 * u, 7.9 * u, -0.6 * u), new Vector3(3 * u, 7 * u, -0.9 * u), 0.55 * u);
  c.beam(new Vector3(3 * u, 7 * u, -0.9 * u), new Vector3(4.7 * u, 7.5 * u, -0.9 * u), 0.42 * u);
}

export function buildCity(someone = false): BufferGeometry {
  const c = new Press();
  const tank = (r: number, y: number) => waterTank(c, r, y);

  type Top = 'flat' | 'tank' | 'steps' | 'mast' | 'slant';
  const block = (dx0: number, dx1: number, top: number, d: number, deep: number, hex: string, skin: Skin, roof: Top = 'flat', seed = Math.abs(dx0 * 0.137) % 1) => {
    const mid = (dx0 + dx1) / 2;
    const w = ((dx1 - dx0) * d) / FOCAL;
    const h = ((HORIZON - top) * d) / FOCAL;
    const lean = Math.max(-0.13, Math.min(0.13, mid * 0.00021));
    c.at((mid * d) / FOCAL, 0, -d - deep / 2, 0, () => {
      const cap = w * 0.035;
      c.paint(hex, skin, seed);
      if (roof === 'steps') {
        c.box(w, deep, STREET, h * 0.62);
        c.paint(hex).box(w + cap * 2, deep + cap * 2, h * 0.62, h * 0.62 + cap * 1.6);
        c.paint(hex, skin, seed).box(w * 0.74, deep * 0.74, h * 0.62, h * 0.85);
        c.paint(hex).box(w * 0.74 + cap * 2, deep * 0.74 + cap * 2, h * 0.85, h * 0.85 + cap * 1.4);
        c.paint(hex, skin, seed).box(w * 0.46, deep * 0.46, h * 0.85, h);
        c.paint(hex).box(w * 0.34, deep * 0.34, h, h + w * 0.1);
        c.drum(w * 0.025, h, h + w * 0.75, 0.3, 6);
        return;
      }
      c.box(w, deep, STREET, h);
      c.paint(hex).box(w + cap * 2, deep + cap * 2, h, h + cap * 2);
      const y = h + cap * 2;
      if (roof === 'tank') {
        c.at(-w * 0.18, 0, deep * 0.24, 0.5, () => tank(w * 0.17, y));
        c.paint(hex).at(w * 0.25, 0, deep * 0.1, 0, () => c.box(w * 0.3, deep * 0.3, y, y + w * 0.2));
      } else if (roof === 'mast') {
        c.box(w * 0.6, deep * 0.6, y, y + w * 0.16);
        c.drum(w * 0.05, y, y + w * 0.7, 0.8, 6);
        c.drum(w * 0.022, y + w * 0.7, y + w * 1.5, 0.3, 6);
      } else if (roof === 'slant') {
        c.box(w * 0.92, deep * 0.92, y, y + w * 0.55, 0.12);
      } else {
        c.at(w * 0.2, 0, deep * 0.2, 0, () => c.box(w * 0.26, deep * 0.24, y, y + w * 0.14));
      }
    }, lean);
  };

  // --- The deco tower: the focal point -------------------------------------------------
  const D = 26;
  const u = D / FOCAL;
  const up = (y: number) => (HORIZON - y) * u;
  c.at(0, 0, -D - 75 * u, 0.62, () => {
    const stage = (w: number, y0: number, y1: number, hex: string, skin: Skin) => {
      c.paint(hex, skin, 0.42).box(w * u, w * u, y0, y1);
      c.paint(INK.paper).box((w + 5) * u, (w + 5) * u, y1, y1 + 4 * u);
    };
    stage(132, STREET, up(560), INK.blue, Skin.piers);
    // Wings that step the shaft in.
    for (let q = 0; q < 4; q++) {
      c.at(0, 0, 0, (q * Math.PI) / 2, () => {
        c.paint(INK.blue, Skin.piers, 0.42).at(0, 0, 50 * u, 0, () => c.box(64 * u, 20 * u, up(560), up(478)));
        c.paint(INK.paper).at(0, 0, 50 * u, 0, () => c.box(68 * u, 24 * u, up(478), up(475)));
      });
    }
    stage(104, up(560), up(392), INK.blue, Skin.piers);
    stage(88, up(392), up(352), INK.blue, Skin.piers);
    // Eagles' heads: gargoyles at the shoulders.
    c.paint(INK.paper);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const from = new Vector3(sx * 44 * u, up(388), sz * 44 * u);
      c.beam(from, from.clone().add(new Vector3(sx * 14 * u, 5 * u, sz * 14 * u)), 6 * u);
    }
    // The crown: vaults on vaults, closing on a needle.
    [[82, 350, 58, 5], [68, 322, 56, 5], [54, 296, 52, 3], [40, 270, 46, 3], [26, 244, 40, 0]].forEach(([w, y, h, n], i) => {
      c.paint(i % 2 ? INK.paper : INK.blue).vault(w * u, up(y), h * u, n);
    });
    c.paint(INK.paper).drum(7 * u, up(212), up(150), 0.08, 8, 1);
  });

  // --- Across the avenue: far, then near, leaving the axis open ---------------------------
  block(-160, -92, 575, 40, 6, INK.purple, Skin.bands);
  block(84, 150, 560, 40, 6, INK.purple, Skin.punched);
  block(118, 190, 455, 34, 5, INK.deep, Skin.piers, 'steps');
  block(-230, -165, 470, 30, 6, INK.deep, Skin.punched, 'mast');

  block(-330, -228, 318, 17, 5, INK.red, Skin.punched, 'tank');
  block(-420, -312, 470, 11.5, 3.5, INK.deep, Skin.bands);
  block(-545, -415, 232, 19, 6, INK.blue, Skin.piers, 'steps');
  block(-690, -520, 372, 12.5, 4, INK.purple, Skin.punched, 'slant');
  block(-1080, -655, -60, 9, 3.5, INK.deep, Skin.bands);
  block(-1500, -1060, 180, 12, 5, INK.purple, Skin.punched);

  block(196, 268, 292, 21, 7, INK.blue, Skin.bands, 'mast');
  block(262, 372, 196, 18, 6, INK.purple, Skin.piers, 'steps');
  block(352, 470, 250, 13, 4, INK.deep, Skin.punched, 'tank');
  block(462, 575, 205, 16, 5, INK.red, Skin.piers);
  block(600, 1010, 70, 9, 3, INK.deep, Skin.bands);
  block(980, 1500, 240, 12, 5, INK.purple, Skin.punched);

  // --- The rooftop we are standing on -------------------------------------------------------
  const ledge = place(0, LEDGE.y, LEDGE.d);
  c.at(0, 0, ledge.z, 0, () => {
    c.paint(INK.deep, Skin.brick).at(0, 0, 0.3, 0, () => c.box(40, 0.36, -9, ledge.y - 0.07));
    c.paint(INK.blue).at(0, 0, 0.3, 0, () => c.box(40, 0.52, ledge.y - 0.07, ledge.y));
  });
  const tower = place(140, 752, 7.2);
  c.at(tower.x, 0, tower.z, 0.35, () => tank(0.5, tower.y - 0.42), 0.03);
  // A stair head and a pair of flues, over on the left.
  const stair = place(-690, 752, 7.5);
  c.at(stair.x, 0, stair.z, 0.2, () => {
    c.paint(INK.wine, Skin.brick).box(1.1, 0.9, stair.y - 0.6, stair.y + 0.5);
    c.paint(INK.night).box(1.22, 1.02, stair.y + 0.5, stair.y + 0.57);
  });
  for (const dx of [-565, -540]) {
    const p = place(dx, 752, 7);
    c.paint(INK.night).at(p.x, 0, p.z, 0, () => {
      c.drum(0.07, p.y - 0.5, p.y + 0.34 + dx * 0.0002, 1, 10);
      c.drum(0.12, p.y + 0.34, p.y + 0.4, 0.6, 10);
    });
  }
  if (someone) {
    const spot = place(-150, 752, 5.75);
    c.at(spot.x, 0, spot.z, 0.2, () => c.at(0, spot.y, 0, 0, () => figure(c, 0.72)));
  }
  return c.build();
}
