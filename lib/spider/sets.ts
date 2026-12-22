/**
 * The other dimensions: one set for each part of the page, built with the same tools as
 * the opening city. Each is composed on a drawing of its own size, measured in pixels from
 * its axis (x right, y up), so a set can be framed anywhere without being rebuilt.
 */

import { Matrix4, Vector3, type BufferGeometry } from 'three';
import { buildCity, figure, FOCAL, INK, waterTank } from './city';
import { Press, Skin } from './press';
import { buildWebs, Loom } from './web';

/** What a set does at a moment: `t` seconds, `p` how far its part of the page has been read (0..1). */
export type Moment = { t: number; p: number; motion: number };

/** Something in a set that moves by itself. */
export type Part = { geometry: BufferGeometry; pose(m: Matrix4, now: Moment): void };

export type SetPiece = {
  /** The drawing's size, and where in it the axis stands (fractions from the top left). */
  size: [number, number];
  axis: [number, number];
  /** Which dimension's inks (print.ts). */
  ink: number;
  /** The disc: across, up, radius; and how far away it stands. */
  sun: [number, number, number];
  light: [number, number, number];
  fall?: [number, number, number];
  drain?: [number, number];
  /** Depth that holds still while the eye moves. */
  pivot: number;
  eye(now: Moment): [number, number, number];
  city: BufferGeometry;
  webs?: BufferGeometry;
  parts?: Part[];
  /** Strips: 1 open like jaws, 2 drawn together; how far apart they are at p. */
  strips?: { mode: 1 | 2; width: number; spread(p: number): number };
  /** Down this far (drawing pixels from the axis) the picture sinks into the dark. */
  hush?: [number, number];
  /** Nearer than this goes in front of the type, where the page asks for it. */
  front?: number;
};

const at = (x: number, y: number, d: number) => new Vector3((x * d) / FOCAL, (y * d) / FOCAL, -d);
const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const press = (work: (c: Press) => void) => {
  const c = new Press();
  work(c);
  return c.build();
};

/** A plain building set by where it lands on the drawing. */
const block = (c: Press, x0: number, x1: number, top: number, d: number, deep: number, hex: string, skin: Skin, foot = -14) => {
  const k = d / FOCAL;
  c.at(((x0 + x1) / 2) * k, 0, -d - deep / 2, 0, () => {
    const [w, h] = [(x1 - x0) * k, top * k];
    c.paint(hex, skin, Math.abs(x0 * 0.137) % 1).box(w, deep, foot, h);
    c.paint(hex).box(w * 1.06, deep * 1.06, h, h + w * 0.05);
    c.at(w * 0.18, 0, deep * 0.2, 0, () => c.box(w * 0.3, deep * 0.25, h, h + w * 0.2));
  }, 0);
};

// --- Experience: one tower, from its crown down to its foundations ------------------------------

function climb(): SetPiece {
  const D = 15;
  const city = press((c) => {
    c.at(-1.2, 0, -D - 3, 0.52, () => {
      const stage = (w: number, y0: number, y1: number, hex: string, skin: Skin) => {
        c.paint(hex, skin, 0.3).box(w, w, y0, y1);
        c.paint(INK.paper).box(w + 0.5, w + 0.5, y1, y1 + 0.3);
        c.paint(hex).box(w + 0.2, w + 0.2, y1 - 0.5, y1 - 0.3);
      };
      stage(7.4, -8, 7, INK.red, Skin.punched);
      stage(6.4, 7.3, 19, INK.blue, Skin.piers);
      stage(5.2, 19.3, 28, INK.blue, Skin.piers);
      stage(3.9, 28.3, 32, INK.deep, Skin.punched);
      stage(2.7, 32.3, 34, INK.paper, Skin.plain);
      c.paint(INK.red).drum(1.05, 34.3, 37.6, 0.1, 8, 1);
      c.paint(INK.night).drum(0.09, 37, 40, 0.3, 6);
      c.at(2, 0, 2, 0.3, () => waterTank(c, 0.72, 19.6));
      c.at(-2.3, 0, 2.3, 0.1, () => waterTank(c, 0.62, 28.6));
      // Fire escapes, one down each face, landing by landing.
      for (const [turn, w, y0, y1] of [[0, 6.4, 8, 18], [0, 7.4, -5, 6], [-Math.PI / 2, 7.4, -5, 6], [-Math.PI / 2, 5.2, 20, 27]]) {
        c.at(0, 0, 0, turn, () => {
          const z = w / 2 + 0.42;
          c.paint(INK.night);
          let i = 0;
          for (let y = y0; y <= y1; y += 2.05, i++) {
            const x = turn ? -0.7 : 0.8;
            c.at(x, 0, z, 0, () => {
              c.box(3, 0.8, y, y + 0.09);
              for (const h of [0.42, 0.78]) c.at(0, 0, 0.38, 0, () => c.box(3, 0.05, y + h, y + h + 0.05));
              for (let k = -3; k <= 3; k++) c.at(k * 0.48, 0, 0.38, 0, () => c.box(0.05, 0.05, y, y + 0.8));
              if (y + 2.05 <= y1) {
                const s = i % 2 ? 1 : -1;
                for (const o of [-0.16, 0.16]) c.beam(new Vector3(-s * 1.1, y + 0.05, o), new Vector3(s * 1.1, y + 2.1, o), 0.08);
              }
            });
          }
        });
      }
      // The way in: an arch, a lamp and steps.
      c.at(0, 0, 3.7, 0, () => {
        c.paint(INK.paper).box(2.6, 0.5, -8, -4.4);
        c.paint(INK.night).at(0, 0, 0.2, 0, () => c.box(1.7, 0.4, -8, -5));
        for (let i = 0; i < 5; i++) c.paint(INK.paper).at(0, 0, 0.5 + i * 0.3, 0, () => c.box(3 + i * 0.3, 0.32, -9, -7.35 - i * 0.22));
      });
    });
    c.at(1.7, -8.4, -D + 2.4, -0.3, () => figure(c, 1.5));
    c.paint(INK.night).at(0, 0, -D, 0, () => c.box(80, 60, -12, -8.45));
    for (const [x, w, h, d, hex] of [[-13, 7, 27, 36, INK.purple], [9, 8, 19, 38, INK.deep], [19, 7, 33, 42, INK.purple], [-24, 8, 14, 40, INK.deep], [13, 5, 9, 27, INK.red], [-11, 5, 11, 26, INK.deep]] as [number, number, number, number, string][]) {
      c.at(x, 0, -d, 0.1, () => {
        c.paint(hex, x % 2 ? Skin.bands : Skin.punched, 0.5).box(w, w, -8, h);
        c.paint(hex).box(w * 1.05, w * 1.05, h, h + 0.5);
      });
    }
  });
  const w = new Loom();
  [[3.2, 28.4, 0.9], [3.6, 19.4, 1.5], [3.9, 7.4, 1.2], [3.9, -2, 0.8]].forEach(([x, y, sag], i) => {
    w.line(new Vector3(x - 1.4, y, -D + 0.6), new Vector3(9, y + 1.2, -9), sag, 1.7, i);
    w.line(new Vector3(x - 1.4, y, -D + 0.6), new Vector3(9, y - 1.6, -9), sag * 1.3, 1.2, i + 2);
  });
  return {
    size: [620, 900],
    axis: [0.44, 0.5],
    ink: 1,
    sun: [70, 150, 190],
    light: [16, 26, -4],
    drain: [-2, 14],
    pivot: 1e6,
    // Down the building at the reader's pace.
    eye: ({ p, t, motion }) => [Math.sin(t * 0.2) * 0.35 * motion, 33 - 34.4 * ease(p * 0.94 + 0.03), 0],
    city,
    webs: w.build(),
  };
}

// --- One place for every vendor secret: a vault the size of a building ----------------------------

function vault(): SetPiece {
  const D = 15;
  const city = press((c) => {
    c.at(0, 0, -D - 3.2, 0, () => {
      c.paint(INK.deep, Skin.piers, 0.2).box(13.6, 6, -14, 5.9);
      c.paint(INK.paper).box(14.4, 6.8, 5.9, 6.3);
      c.paint(INK.deep, Skin.punched, 0.6).box(9, 4.6, 6.3, 7.6);
      c.paint(INK.paper).box(9.5, 5, 7.6, 7.9);
      for (const s of [-1, 1]) c.paint(INK.blue).at(s * 6, 0, 2.6, 0, () => c.box(1.1, 1.4, -14, 7.2));
    });
    c.at(0, 0, -D, 0, () => {
      c.paint(INK.night).dial(5.4, -0.4, 0.1);
      c.paint(INK.red).dial(5.05, 0, 0.42, 0.97);
      c.paint(INK.paper).dial(4.4, 0, 0.7);
      c.paint(INK.deep).dial(4.05, 0, 0.82);
      // Bolts all round, shot home into the frame.
      for (let i = 0; i < 20; i++) {
        c.turned(new Matrix4().makeRotationZ((i / 20) * Math.PI * 2), () => c.at(0, 0, 0.62, 0, () => {
          c.paint(i % 5 ? INK.paper : INK.red).box(0.36, 0.36, 4.12, 5.25);
        }));
      }
      c.paint(INK.paper).dial(2.9, 0.8, 1);
      c.paint(INK.blue).dial(2.66, 0.8, 1.08);
    });
    // Lockers by the hundred at its feet.
    for (const [x0, x1, top, d] of [[-420, -262, -70, 13], [-620, -430, -150, 15], [-860, -640, -96, 18], [-1100, -880, -170, 14], [262, 400, -40, 12]]) block(c, x0, x1, top, d, 4, x0 % 4 ? INK.blue : INK.purple, Skin.punched);
    block(c, 392, 640, 330, 9.5, 4, INK.deep, Skin.bands);
    block(c, 660, 1000, 160, 12, 4, INK.purple, Skin.punched);
    block(c, -1500, -1120, 40, 16, 4, INK.deep, Skin.bands);
  });
  const wheel = press((c) => {
    c.paint(INK.paper);
    for (let i = 0; i < 3; i++) c.turned(new Matrix4().makeRotationZ((i / 3) * Math.PI), () => c.box(0.34, 0.3, -2.35, 2.35));
    for (let i = 0; i < 6; i++) {
      c.turned(new Matrix4().makeRotationZ((i / 6) * Math.PI * 2), () => c.at(0, 2.4, 0, 0, () => c.dial(0.36, -0.12, 0.3, 0.8, 16)));
    }
    c.paint(INK.red).dial(0.95, -0.1, 0.34, 0.92);
    c.paint(INK.night).dial(0.3, 0.3, 0.36, 1, 16);
    c.at(0, -0.62, 0.32, 0, () => c.box(0.24, 0.05, 0, 0.55, 0.6));
  });
  const w = new Loom();
  [[-3.4, 3.7, -470, 330, 9], [-4.9, 1, -760, 150, 9], [-5, -1.4, -520, -86, 13], [3.6, 3.6, 392, 300, 9.4]].forEach(([x, y, px, py, d], i) => w.line(new Vector3(x, y, -D + 0.9), at(px, py, d), 0.7, 1.8, i));
  return {
    size: [1440, 860],
    axis: [0.74, 0.5],
    ink: 2,
    sun: [-40, 330, 175],
    light: [-16, 15, 4],
    drain: [0, 9],
    pivot: 15,
    eye: ({ p, t, motion }) => [(p - 0.5) * 3 + Math.sin(t * 0.2) * 0.3 * motion, (0.5 - p) * 1.2, 0],
    city,
    webs: w.build(),
    parts: [{ geometry: wheel, pose: (m, { p, t, motion }) => m.makeRotationZ(-p * 5 - t * 0.05 * motion).setPosition(0, 0, -D + 1.25) }],
  };
}

// --- Market data, without the waiting: lines that never stop --------------------------------------

function stream(): SetPiece {
  const tracks: [number, number][] = [[1.5, -1.5], [3.5, -2.3], [5.9, -3.2], [-1.7, -2.6], [8.9, -4.3]];
  const city = press((c) => {
    block(c, -1000, -430, 420, 8, 6, INK.deep, Skin.bands);
    block(c, -470, -250, 260, 15, 7, INK.red, Skin.punched);
    block(c, -300, -140, 330, 24, 9, INK.blue, Skin.piers);
    block(c, -150, -70, 180, 38, 8, INK.purple, Skin.punched);
    block(c, 74, 160, 96, 40, 8, INK.purple, Skin.bands);
    block(c, 170, 330, 40, 27, 8, INK.deep, Skin.punched);
    block(c, 360, 560, -20, 20, 7, INK.red, Skin.piers);
    block(c, 610, 900, -70, 15, 6, INK.deep, Skin.punched);
    block(c, 960, 1500, -40, 12, 5, INK.purple, Skin.bands);
    tracks.forEach(([x, y], i) => {
      c.at(x, 0, -34, 0, () => {
        c.paint(i % 2 ? INK.blue : INK.red).box(1.25, 64, y - 0.34, y);
        c.paint(INK.paper);
        for (const s of [-0.62, 0.62]) c.at(s, 0, 0, 0, () => c.box(0.07, 64, y, y + 0.13));
      });
      // Trestles.
      for (let z = -5; z > -60; z -= 6.5) {
        c.paint(INK.night);
        c.beam(new Vector3(x - 0.5, y - 0.3, z), new Vector3(x - 1.1, y - 7, z), 0.16);
        c.beam(new Vector3(x + 0.5, y - 0.3, z), new Vector3(x + 1.1, y - 7, z), 0.16);
        c.beam(new Vector3(x - 0.7, y - 2, z), new Vector3(x + 0.7, y - 2, z), 0.1);
      }
    });
  });
  const parts = tracks.map(([x, y], i): Part => {
    const cars = 3 + (i % 3);
    const geometry = press((c) => {
      for (let k = 0; k < cars; k++) {
        c.at(0, 0, k * 3.1, 0, () => {
          c.paint(i % 2 ? INK.red : INK.paper).box(0.92, 2.9, 0.12, 0.42);
          c.paint(INK.night).box(0.9, 2.86, 0.42, 0.7);
          for (let n = -2; n <= 2; n++) c.paint(INK.paper, Skin.lit).at(0, 0, n * 0.55, 0, () => c.box(0.94, 0.36, 0.47, 0.65));
          c.paint(i % 2 ? INK.red : INK.paper).box(0.92, 2.9, 0.7, 0.95, 0.9);
        });
      }
    });
    const pace = (4.5 + i * 1.3) * (i % 2 ? -1 : 1);
    return {
      geometry,
      pose: (m, { t, p }) => {
        const span = 72;
        const z = ((((t * pace + p * 26 * Math.sign(pace) + i * 17) % span) + span) % span) - 68;
        m.makeTranslation(x, y, z);
      },
    };
  });
  return {
    size: [1440, 860],
    axis: [0.27, 0.46],
    ink: 3,
    sun: [0, 30, 130],
    light: [0, 7, -30],
    drain: [1, 9],
    pivot: 9,
    eye: ({ p, t, motion }) => [(p - 0.5) * 1.6 + Math.sin(t * 0.23) * 0.2 * motion, (0.5 - p) * 1.1, 0],
    city,
    parts,
    front: 5.4,
  };
}

// --- Letting clients run their own jobs: a clock tower and its queue ---------------------------------

function clock(): SetPiece {
  const D = 13;
  const face = 1.6;
  const city = press((c) => {
    c.at(0, 0, -D - 3, 0, () => {
      c.paint(INK.blue, Skin.piers, 0.4).box(6.6, 5.6, -16, -2.4);
      c.paint(INK.paper).box(7.3, 6.3, -2.4, -2);
      c.paint(INK.blue).box(6.8, 5.8, -2, 5.2);
      c.paint(INK.paper).box(7.5, 6.5, 5.2, 5.7);
      c.paint(INK.red).box(6.6, 5.6, 5.7, 9.4, 0.14);
      for (const s of [-1, 1]) c.paint(INK.paper).at(s * 3.3, 0, 2.6, 0, () => c.drum(0.3, 5.6, 8, 0.1, 6, 1));
    });
    c.at(0, face, -D, 0, () => {
      c.paint(INK.night).dial(3.12, -0.3, 0.1);
      c.paint(INK.red).dial(2.95, 0, 0.18);
      c.paint(INK.paper).dial(2.62, 0, 0.26);
      c.paint(INK.night);
      for (let i = 0; i < 12; i++) c.turned(new Matrix4().makeRotationZ((i / 12) * Math.PI * 2), () => c.at(0, 0, 0.28, 0, () => c.box(i % 3 ? 0.13 : 0.26, 0.05, i % 3 ? 2.15 : 1.95, 2.48)));
    });
    block(c, -620, -330, 160, 19, 5, INK.deep, Skin.punched);
    block(c, 320, 620, 220, 20, 5, INK.deep, Skin.bands);
    block(c, -900, -560, 330, 12, 4, INK.purple, Skin.bands);
    block(c, 540, 900, 60, 12, 4, INK.purple, Skin.punched);
  });
  const hand = (len: number, w: number, hex: string) => press((c) => c.paint(hex).box(w, 0.08, -0.5, len, 0.45));
  // The jobs: blocks in two columns, each rising in its own turn.
  const jobs = Array.from({ length: 8 }, (_, i): Part => {
    const side = i % 2 ? 1 : -1;
    const geometry = press((c) => {
      c.paint([INK.red, INK.paper, INK.blue, INK.purple][i % 4], i % 4 === 1 ? Skin.plain : Skin.punched, i * 0.11).box(1.5, 1.5, -0.75, 0.75);
      c.paint(INK.paper).box(1.66, 1.66, 0.75, 0.86);
    });
    return {
      geometry,
      pose: (m, { t, p }) => {
        const k = (((i >> 1) / 4 + t * 0.018 + p * 0.55) % 1 + 1) % 1;
        // It climbs a step at a time, as a schedule does.
        const step = Math.floor(k * 9) + ease((k * 9 - Math.floor(k * 9)) * 2.4 - 1.2);
        m.makeRotationY(0.5 * side).setPosition(side * (4.6 + (i >> 1) * 0.12), -9 + step * 2.1, -D + 0.8);
      },
    };
  });
  return {
    size: [620, 900],
    axis: [0.5, 0.36],
    ink: 4,
    sun: [0, 120, 250],
    light: [-10, 13, 6],
    drain: [0, 9],
    pivot: 13,
    eye: ({ p, t, motion }) => [Math.sin(t * 0.19) * 0.6 * motion, (0.5 - p) * 2, 0],
    city,
    parts: [
      { geometry: hand(1.5, 0.26, INK.night), pose: (m, { t, p }) => m.makeRotationZ(-(1.1 + p * 3 + t * 0.008)).setPosition(0, face, -D + 0.42) },
      { geometry: hand(2.25, 0.17, INK.red), pose: (m, { t, p }) => m.makeRotationZ(-(5.1 + p * 18 + t * 0.09)).setPosition(0, face, -D + 0.52) },
      ...jobs,
    ],
  };
}

// --- Automating the routine, not the judgement: a hall of gates, and one door --------------------------

function gates(): SetPiece {
  const city = press((c) => {
    const ring: [number, number, number, number, string][] = [
      [690, 455, -330, 5.2, INK.red], [628, 412, -300, 6.6, INK.blue], [574, 374, -272, 8.4, INK.purple], [526, 340, -246, 10.8, INK.blue], [484, 310, -222, 14, INK.purple],
    ];
    ring.forEach(([half, top, foot, d, hex], i) => {
      const k = d / FOCAL;
      const [hw, y1, y0] = [half * k, top * k, foot * k];
      const [t, deep] = [2.6, 0.9];
      c.at(0, 0, -d, 0, () => {
        const skin = i % 2 ? Skin.punched : Skin.piers;
        for (const s of [-1, 1]) {
          c.paint(hex, skin, 0.2 * i).at(s * (hw + t / 2), 0, 0, 0, () => c.box(t, deep, y0 - 4, y1 + t));
          c.paint(INK.paper).at(s * hw, 0, 0.1, 0, () => c.box(0.1, deep, y0 - 4, y1));
        }
        c.paint(hex, Skin.plain).box(hw * 2, deep, y1, y1 + t);
        c.paint(INK.paper).box(hw * 2, deep + 0.2, y1 - 0.1, y1);
        c.paint(INK.night).box(hw * 2 + 3, deep, y0 - 0.5, y0);
      });
    });
    // The end wall, blank but for the door.
    const d = 17;
    const k = d / FOCAL;
    c.at(0, 0, -d - 0.5, 0, () => {
      c.paint(INK.paper).box(30, 0.6, -14, 14);
      const [h0, h1] = [-196 * k, -84 * k];
      c.paint(INK.night).at(0, 0, 0.3, 0, () => c.box(84 * k, 0.3, h0 - 1, h1 + 0.24));
      c.paint(INK.red, Skin.lit).at(0, 0, 0.45, 0, () => c.box(62 * k, 0.2, h0, h1));
    });
    c.paint(INK.paper).steps(9.5, 1.9, -4.6, -4.25, -6.4, -16.4, 9);
    const s = at(0, -233, 13.4);
    c.at(s.x, s.y - 0.1, s.z, 0.12, () => figure(c, 1.62));
  });
  return {
    size: [1440, 860],
    axis: [0.5, 0.52],
    ink: 1,
    sun: [0, 0, 0],
    light: [0, 3, -9],
    drain: [3, 8],
    pivot: 14,
    eye: ({ p, t, motion }) => [Math.sin(t * 0.16) * 0.3 * motion, (0.5 - p) * 0.5, (0.5 - p) * 1.4],
    city,
  };
}

// --- On call: over the edge, looking straight down -------------------------------------------------------

function abyss(): SetPiece {
  const DEEP = 58;
  const down = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, -DEEP);
  const roofs: [number, number, number, number, number, string, Skin][] = [
    // Where a roof lands (centre, size) and how near it comes.
    [-560, 330, 300, 250, 13, INK.purple, Skin.bands], [-250, 480, 230, 210, 19, INK.deep, Skin.punched], [270, 430, 250, 240, 15, INK.blue, Skin.piers], [610, 340, 290, 280, 12, INK.deep, Skin.punched],
    [-660, 20, 260, 240, 16, INK.deep, Skin.punched], [660, 20, 260, 230, 18, INK.purple, Skin.bands],
    [-590, -330, 300, 290, 12, INK.blue, Skin.piers], [-260, -460, 240, 230, 17, INK.purple, Skin.punched], [270, -470, 260, 220, 14, INK.deep, Skin.bands], [600, -330, 290, 270, 14, INK.purple, Skin.piers],
    [-1000, 200, 320, 600, 14, INK.deep, Skin.bands], [1000, 200, 320, 600, 14, INK.blue, Skin.bands], [-1000, -420, 320, 400, 15, INK.purple, Skin.punched], [1000, -440, 320, 420, 13, INK.deep, Skin.punched],
    [-330, 820, 420, 260, 16, INK.blue, Skin.punched], [340, 820, 420, 260, 18, INK.purple, Skin.bands],
  ];
  const city = press((c) => {
    c.turned(down, () => {
      c.paint(INK.night).box(260, 260, -1, 0);
      // The crossing, marked out.
      c.paint(INK.paper);
      for (let i = -14; i <= 14; i++) {
        if (Math.abs(i) < 2) continue;
        c.at(0, 0, i * 3, 0, () => c.box(0.35, 1.5, 0, 0.05));
        c.at(i * 3, 0, 0, 0, () => c.box(1.5, 0.35, 0, 0.05));
      }
      for (const [a, b] of [[0, 4.6], [0, -4.6], [4.6, 0], [-4.6, 0]]) for (let k = -3; k <= 3; k++) c.at(a + (b ? 0 : 0) + (a ? 0 : k * 0.8), 0, b + (a ? k * 0.8 : 0), 0, () => c.box(a ? 2 : 0.42, a ? 0.42 : 2, 0, 0.05));
      roofs.forEach(([x, y, w, h, d, hex, skin], i) => {
        const k = d / FOCAL;
        const top = DEEP - d;
        c.at(x * k, 0, -y * k, 0, () => {
          c.paint(hex, skin, i * 0.17).box(w * k, h * k, 0, top);
          c.paint(hex).box(w * k * 1.05, h * k * 1.05, top - 0.25, top);
          c.paint(INK.night).box(w * k * 0.93, h * k * 0.93, top, top + 0.02);
          c.paint(i % 3 ? hex : INK.red).at(w * k * 0.18, 0, h * k * 0.16, 0.2, () => c.box(w * k * 0.32, h * k * 0.28, top, top + 0.7));
          if (i % 2 === 0) c.at(-w * k * 0.24, 0, -h * k * 0.2, 0.4, () => waterTank(c, 0.42, top));
        });
      });
    });
  });
  const cars = Array.from({ length: 6 }, (_, i): Part => ({
    geometry: press((c) => c.turned(new Matrix4().makeRotationX(Math.PI / 2), () => {
      c.paint(i % 3 ? INK.paper : INK.red, Skin.lit).box(0.75, 1.5, 0, 0.5);
      c.paint(INK.night).box(0.6, 0.5, 0.5, 0.6);
    })),
    pose: (m, { t }) => {
      const dir = i % 2 ? 1 : -1;
      const s = ((((t * (1.3 + i * 0.2) * dir + i * 13) % 80) + 80) % 80) - 40;
      if (i < 3) m.makeTranslation(dir * 1.3, s, -DEEP + 0.1);
      else m.makeRotationZ(Math.PI / 2).setPosition(s, dir * 1.3, -DEEP + 0.1);
    },
  }));
  const w = new Loom();
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const r = 455 * (1 + 0.1 * Math.sin(i * 2.4));
    return at(Math.cos(a) * r, Math.sin(a) * r * 0.94, 11.5);
  });
  w.orb(at(0, 0, 11.7), spokes, [0.1, 0.2, 0.3, 0.72, 0.82, 0.92, 1], 0.7, 1.15);
  return {
    size: [1440, 1100],
    axis: [0.5, 0.5],
    ink: 0,
    sun: [0, 0, 0],
    light: [-30, 34, -2],
    fall: [0, 0, -1],
    drain: [14, 40],
    pivot: 11.7,
    eye: ({ p, t, motion }) => [Math.sin(t * 0.17) * 0.35 * motion, (p - 0.5) * 2.4, (0.5 - p) * 2],
    city,
    webs: w.build(),
    parts: cars,
  };
}

// --- About: a city above and a city below, closed like teeth --------------------------------------------

function jaws(): SetPiece {
  const row = (c: Press) => {
    const teeth: [number, number, number, number, string, Skin][] = [
      [-760, 130, 70, 15, INK.deep, Skin.bands], [-600, 110, -60, 13, INK.red, Skin.punched], [-440, 130, 90, 16, INK.blue, Skin.piers], [-280, 120, -40, 14, INK.purple, Skin.punched],
      [-120, 110, 60, 15, INK.deep, Skin.piers], [40, 130, -30, 13, INK.red, Skin.punched], [200, 110, 100, 16, INK.blue, Skin.bands], [350, 120, -50, 14, INK.purple, Skin.piers], [500, 130, 80, 15, INK.deep, Skin.punched], [660, 130, -20, 13, INK.blue, Skin.bands], [820, 130, 70, 15, INK.red, Skin.punched],
    ];
    teeth.forEach(([x, w, top, d, hex, skin], i) => {
      const k = d / FOCAL;
      c.at((x + w / 2) * k, 0, -d - 2, 0, () => {
        const [W, h] = [w * k, top * k];
        c.paint(hex, skin, i * 0.13).box(W, 3.4, -16, h - W * 0.5);
        c.paint(INK.paper).box(W * 1.08, 3.7, h - W * 0.5, h - W * 0.45);
        c.paint(hex, skin, i * 0.13).box(W * 0.68, 2.4, h - W * 0.45, h);
        if (i % 3 === 0) c.paint(INK.paper).drum(W * 0.22, h, h + W * 0.95, 0.05, 8, 1);
        else if (i % 3 === 1) c.at(0, 0, 0.3, 0.4, () => waterTank(c, W * 0.2, h));
        else c.paint(hex).drum(W * 0.05, h, h + W * 0.8, 0.4, 6);
      });
      block(c, x + 70, x + 170, top * 0.4 + 60, 30, 4, INK.purple, Skin.bands);
    });
  };
  return {
    size: [1440, 860],
    axis: [0.5, 0.5],
    ink: 0,
    sun: [0, 0, 0],
    light: [-12, 0, 8],
    drain: [90, 100],
    pivot: 15,
    eye: ({ t, motion }) => [Math.sin(t * 0.2) * 0.5 * motion, 0, 0],
    city: press((c) => {
      row(c);
      c.turned(new Matrix4().makeRotationZ(Math.PI), () => c.at(1.3, 0, 0, 0, () => row(c)));
    }),
    strips: { mode: 1, width: 168, spread: (p) => ease((p - 0.2) / 0.27) },
  };
}

// --- Contact: every dimension drawn back into the first ------------------------------------------------

function union(): SetPiece {
  return {
    size: [1440, 931],
    axis: [0.5, 700 / 931],
    ink: 0,
    sun: [4, 308, 212],
    light: [0, 13, -34],
    drain: [-5, 1],
    pivot: 5.5,
    eye: ({ t, motion, p }) => [Math.sin(t * 0.17) * 0.16 * motion, Math.sin(t * 0.13) * 0.05 * motion + (0.55 - Math.min(p, 0.55)) * 0.8, 0],
    city: buildCity(true),
    webs: buildWebs(),
    strips: { mode: 2, width: 150, spread: (p) => 1 - ease((p - 0.12) / 0.34) },
    hush: [150, 0.9],
    front: 27.5,
  };
}

export const SETS = { climb, vault, stream, clock, gates, abyss, jaws, union };
export type SetName = keyof typeof SETS;
