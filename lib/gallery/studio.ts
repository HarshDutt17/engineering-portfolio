/**
 * The Gallery studio: everything the sculpture is photographed in.
 *  - a procedural light-studio environment (softboxes, strips, flags) baked to
 *    a PMREM, which is both the lighting and what the metal reflects
 *  - the backdrop: the page's own ivory, with a soft pool of light in it, so the
 *    canvas dissolves into the page at its edges
 *  - the brushed-metal texture (one canvas, used for roughness and bump)
 */

import {
  BackSide,
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Float32BufferAttribute,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { rng } from '../three/textures';

/** The page colour under Gallery (--bone). The backdrop's edge must equal it exactly. */
export const PAGE = '#f1eee7';

function panel(scene: Scene, w: number, h: number, rgb: [number, number, number], k: number) {
  const m = new Mesh(
    new PlaneGeometry(w, h),
    new MeshBasicMaterial({ color: new Color(rgb[0] * k, rgb[1] * k, rgb[2] * k), side: DoubleSide, toneMapped: false }),
  );
  scene.add(m);
  return m;
}

/** A softbox that is not uniform: bright at one corner and falling away, like a real graded diffuser. */
function gradedPanel(scene: Scene, w: number, h: number, rgb: [number, number, number], hi: number, lo: number) {
  const g = new PlaneGeometry(w, h, 24, 24);
  const pos = g.getAttribute('position');
  const col: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const t = clampT((pos.getX(i) / w + 0.5) * 0.45 + (0.5 - pos.getY(i) / h) * 0.55);
    const k = lo + (hi - lo) * Math.pow(1 - t, 2.0);
    col.push(rgb[0] * k, rgb[1] * k, rgb[2] * k);
  }
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false }));
  scene.add(m);
  return m;
}
const clampT = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A photographer's studio, built only to be reflected: a warm ivory room, one big
 * softbox overhead, a tall strip to the left, a thin strip to the right, a warm
 * bar low and behind for rim, and black flags. Contrast between the lit panels
 * and the dark flags is what makes metal read as metal.
 */
export function buildEnvironment(renderer: WebGLRenderer): { env: Texture; dispose(): void } {
  const room = new Scene();
  // The room itself is a dome of soft light and shade: a few broad lobes of warm light
  // (key, side, rim, overhead) on a dark ivory ground. This is what guarantees a plate
  // always shows a gradient, whichever way it has turned.
  const dome = new SphereGeometry(30, 160, 80);
  const dp = dome.getAttribute('position');
  const dc: number[] = [];
  const lobes: { az: number; el: number; sig: number; k: number; c: [number, number, number] }[] = [
    { az: -48, el: 32, sig: 30, k: 2.3, c: [1, 0.94, 0.84] },
    { az: 74, el: 8, sig: 17, k: 1.9, c: [0.95, 0.97, 1] },
    { az: 178, el: 14, sig: 24, k: 1.5, c: [1, 0.82, 0.58] },
    { az: -128, el: 0, sig: 20, k: 1.1, c: [1, 0.9, 0.78] },
    { az: 14, el: 66, sig: 26, k: 1.6, c: [1, 0.96, 0.9] },
    { az: 28, el: -28, sig: 22, k: 0.7, c: [1, 0.85, 0.66] },
  ];
  const rad = Math.PI / 180;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i) / 30;
    const y = dp.getY(i) / 30;
    const z = dp.getZ(i) / 30;
    let r = 0.05 + 0.05 * (y * 0.5 + 0.5);
    let g = r * 0.93;
    let b = r * 0.82;
    for (const l of lobes) {
      const lx = Math.cos(l.el * rad) * Math.sin(l.az * rad);
      const ly = Math.sin(l.el * rad);
      const lz = Math.cos(l.el * rad) * Math.cos(l.az * rad);
      const ang = Math.acos(Math.min(1, Math.max(-1, x * lx + y * ly + z * lz))) / rad;
      const w = l.k * 0.4 * Math.exp(-(ang * ang) / (2 * l.sig * l.sig));
      r += w * l.c[0];
      g += w * l.c[1];
      b += w * l.c[2];
    }
    dc.push(r, g, b);
  }
  dome.setAttribute('color', new Float32BufferAttribute(dc, 3));
  room.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide, toneMapped: false })));

  const top = panel(room, 17, 11, [1, 0.96, 0.9], 6.5);
  top.position.set(-1, 12.4, 0);
  top.rotation.x = Math.PI / 2;

  // A ring of tall strip lights of different widths and strengths, with dark between them,
  // the way brushed metal is lit for a catalogue. A tilted or dished plate sweeps across
  // several and its face breaks into bands of light; a flat one picks a single band, and
  // changes band as it turns. Angles are azimuths about the sculpture (0 = behind the camera).
  const ring: [number, number, number][] = [
    // azimuth deg, angular width deg, strength
    [-128, 9, 2.4],
    [-104, 6, 0.0],
    [-86, 12, 3.6],
    [-62, 5, 1.2],
    [-44, 9, 0.0],
    [-26, 6, 2.8],
    [-8, 13, 0.7],
    [12, 5, 3.2],
    [30, 8, 0.0],
    [50, 11, 2.2],
    [74, 5, 1.0],
    [96, 9, 3.0],
    [122, 7, 0.9],
    [150, 10, 2.0],
    [-152, 8, 1.4],
  ];
  const R = 15;
  for (const [az, wdeg, k] of ring) {
    if (k <= 0) continue;
    const a = (az * Math.PI) / 180;
    const w = 2 * R * Math.tan((wdeg * Math.PI) / 360);
    const strip = gradedPanel(room, w, 24, [1, 0.95, 0.86], k * 0.8, k * 0.15);
    strip.position.set(R * Math.sin(a), 3, R * Math.cos(a));
    strip.rotation.y = a + Math.PI;
  }

  const rim = panel(room, 14, 1.4, [1, 0.78, 0.5], 3.4);
  rim.position.set(0, -2, -17.5);

  const flagL = panel(room, 7, 22, [0, 0, 0], 1);
  flagL.position.set(-12, 0, -9);
  flagL.rotation.y = Math.PI / 2.6;
  const flagR = panel(room, 7, 22, [0, 0, 0], 1);
  flagR.position.set(10, 0, 7);
  flagR.rotation.y = -Math.PI / 2.2;

  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromScene(room, 0.035);
  pmrem.dispose();
  room.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
    }
  });
  return { env: rt.texture, dispose: () => rt.dispose() };
}

/**
 * The backdrop: the page colour, a soft pool of warm light behind the sculpture
 * and a gentle fall-off to the page colour at every edge, with a whisper of grain
 * so it sits with the paper rather than looking digitally flat.
 */
export function backdropTexture(): CanvasTexture {
  const S = 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = PAGE;
  g.fillRect(0, 0, S, S);

  // The pool of light, a little above centre: barely there, but enough to give the wall depth.
  const lit = g.createRadialGradient(S * 0.5, S * 0.44, 0, S * 0.5, S * 0.44, S * 0.5);
  lit.addColorStop(0, 'rgba(255,252,245,0.6)');
  lit.addColorStop(0.6, 'rgba(255,250,240,0.2)');
  lit.addColorStop(1, 'rgba(255,250,240,0)');
  g.fillStyle = lit;
  g.fillRect(0, 0, S, S);

  // Grain, strongest in the middle and gone at the edges (where it must match the page).
  const img = g.getImageData(0, 0, S, S);
  const r = rng(77);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x / S - 0.5;
      const dy = y / S - 0.5;
      const edge = Math.min(1, Math.max(0, 1 - Math.hypot(dx, dy) * 1.9));
      const n = (r() - 0.5) * 7 * edge;
      const i = (y * S + x) * 4;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
