/**
 * Spider-Verse's hero: a New York rooftop on a comic page, set round the words. The city
 * (city.ts) and its webs (web.ts) are drawn once into two plates; one full-screen pass
 * (print.ts) prints them. Two passes in all, whatever is on show.
 *
 * The lens is fixed to the layout: the axis stays in the gap between the name and the
 * portrait, and the parapet stays under the crew's feet and over the contents, at any size.
 */

import {
  GLSL3,
  Mesh,
  NoBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  DoubleSide,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  UnsignedByteType,
  type Texture,
  type WebGLRenderer,
} from 'three';
import type { Sculpture } from '../sculpture';
import { createStage, type StageOptions, type StageScene } from '../three/stage';
import { buildCity, FOCAL, HORIZON, LEDGE } from './city';
import { PANELS, plateFragment, plateVertex, printFragment, printVertex, webFragment, webVertex } from './print';
import { buildWebs } from './web';

export function createSpiderSculpture(canvas: HTMLCanvasElement, opts: StageOptions): Sculpture | null {
  return createStage(canvas, { ...opts, maxDpr: 1.5 }, build);
}

/** Panels: corners in the drawing (clockwise), depth, the ink they are printed in, and where they look. */
const panels: { at: [number, number][]; d: number; ink: number; look: [number, number, number]; drift: [number, number] }[] = [
  // A slice of the tower itself, where another New York shows through.
  { at: [[-82, 418], [96, 384], [84, 474], [-94, 508]], d: 21, ink: 1, look: [16, 4, 1.06], drift: [5, 3] },
  // Its crown, seen from over there; and our own rooftop, from somewhere darker.
  { at: [[106, 262], [184, 248], [172, 356], [94, 370]], d: 16, ink: 3, look: [-141, 2, 1.2], drift: [8, -6] },
  { at: [[-208, 590], [-128, 576], [-138, 664], [-218, 678]], d: 14, ink: 2, look: [308, -38, 1.45], drift: [-4, 5] },
];

function build(renderer: WebGLRenderer): StageScene {
  renderer.autoClear = true;
  const uTime = { value: 0 };
  const uPixel = { value: 1 };
  const uSize = { value: new Vector2(1, 1) };

  // --- The plates -----------------------------------------------------------------
  const scene = new Scene();
  const cityGeometry = buildCity();
  const cityMaterial = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: plateVertex, fragmentShader: plateFragment, side: DoubleSide, blending: NoBlending });
  scene.add(new Mesh(cityGeometry, cityMaterial));
  const uGust = { value: 0 };
  const webGeometry = buildWebs();
  const webMaterial = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: webVertex,
    fragmentShader: webFragment,
    uniforms: { uTime, uGust, uPixel, uSize, tPlate: { value: null as Texture | null } },
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const webs = new Mesh(webGeometry, webMaterial);
  webs.frustumCulled = false;
  webs.renderOrder = 1;
  scene.children.forEach((m) => (m.frustumCulled = false));

  const plates = new WebGLRenderTarget(1, 1, { count: 2, samples: 4, type: UnsignedByteType });

  // --- The print ------------------------------------------------------------------
  const corners = Array.from({ length: PANELS * 4 }, () => new Vector2());
  const shifts = Array.from({ length: PANELS }, () => new Vector3());
  const uniforms = {
    tColor: { value: plates.textures[0] },
    tPlate: { value: plates.textures[1] },
    uSize,
    uScale: uPixel,
    uOrigin: { value: new Vector2() },
    uSun: { value: new Vector2() },
    uTime,
    uGlitch: { value: 0 },
    uCorner: { value: corners },
    uShift: { value: shifts },
    uInk: { value: panels.map((p) => p.ink) },
    uDepth: { value: panels.map((p) => p.d) },
  };
  const printer = new Scene();
  const sheet = new PlaneGeometry(2, 2);
  const print = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: printVertex, fragmentShader: printFragment, uniforms, depthTest: false, depthWrite: false });
  const paper = new Mesh(sheet, print);
  paper.frustumCulled = false;
  webMaterial.uniforms.tPlate.value = plates.textures[1];
  printer.add(paper, webs);

  const camera = new PerspectiveCamera(60, 1, 0.5, 120);
  const size = { w: 1, h: 1, dpr: 1, scale: 1, x: 0, y: 0 };
  const PIVOT = LEDGE.d;
  let lastPx = 0;

  return {
    scene,
    camera,
    update(f) {
      const t = f.time;
      uTime.value = t;
      // The eye moves; the rooftop holds still under it and the city slides behind.
      const ex = f.px * 0.3 + Math.sin(t * 0.17) * 0.16 * f.speed;
      const ey = -f.py * 0.1 + Math.sin(t * 0.13) * 0.05 * f.speed + f.sp * 0.55;
      camera.position.set(ex, ey, 0);
      const { w, h, scale } = size;
      const focal = FOCAL * scale;
      const slide = (e: number) => (e * focal) / PIVOT;
      const cx = size.x + slide(ex);
      const cy = size.y - slide(ey);
      // An off-axis lens: the vanishing point sits at (cx, cy), and verticals stay true.
      const [n, far] = [0.5, 120];
      camera.projectionMatrix.makePerspective((-cx * n) / focal, ((w - cx) * n) / focal, (cy * n) / focal, (-(h - cy) * n) / focal, n, far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

      const seen = (dx: number, y: number, d: number, out: Vector2) => {
        const k = PIVOT / d;
        return out.set(dx + (ex * FOCAL) / PIVOT * (1 - k), y - HORIZON - (ey * FOCAL) / PIVOT * (1 - k));
      };
      seen(4, 392, 60, uniforms.uSun.value);
      uniforms.uOrigin.value.set(size.x * size.dpr, size.y * size.dpr);
      panels.forEach((p, i) => {
        const loose = 0.35 + 0.65 * f.speed + f.sp * 5;
        const bob = Math.sin(t * 0.42 + i * 1.9) * 4 * f.speed;
        p.at.forEach(([x, y], k) => seen(x + p.drift[0] * loose, y + p.drift[1] * loose + bob, p.d, corners[i * 4 + k]));
        shifts[i].set(p.look[0], p.look[1], p.look[2]);
      });
      // Every eleven seconds, for a third of one: a slip, easing in and out.
      const beat = t % 11;
      uniforms.uGlitch.value = beat > 7 && beat < 7.42 ? Math.sin(((beat - 7) / 0.42) * Math.PI) : 0;
      const gust = f.dt ? Math.max(-1, Math.min(1, ((f.px - lastPx) / f.dt) * 0.6)) : 0;
      uGust.value += (gust - uGust.value) * Math.min(1, f.dt * 3);
      if (!f.live) uGust.value = 0;
      lastPx = f.px;
    },
    render() {
      renderer.setRenderTarget(plates);
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(printer, camera);
    },
    resize(w, h, dpr) {
      // The drawing scales with the page's width, as its type does.
      // In a narrow window it is an upright panel of its own: just the tower and the roof.
      const panel = h > w;
      const scale = panel ? Math.max(w / 500, h / 646) : Math.min(1.3, Math.max(0.78, w / 1440));
      const foot = panel ? 34 * scale : 179;
      Object.assign(size, { w, h, dpr, scale, x: w * (panel ? 0.5 : 0.545), y: h - foot - (LEDGE.y - HORIZON) * scale });
      uPixel.value = scale * dpr;
      uSize.value.set(Math.round(w * dpr), Math.round(h * dpr));
      plates.setSize(uSize.value.x, uSize.value.y);
    },
    degrade() {
      plates.samples = 0;
      plates.dispose();
    },
    dispose() {
      cityGeometry.dispose();
      webGeometry.dispose();
      sheet.dispose();
      cityMaterial.dispose();
      webMaterial.dispose();
      print.dispose();
      plates.dispose();
    },
  };
}
