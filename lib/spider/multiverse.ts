/**
 * One renderer for every drawing on the page. Each `[data-plate]` element names a set
 * (sets.ts); while it is on screen the set is drawn off to one side and copied into a
 * canvas inside the element itself. The drawings are therefore ordinary parts of the
 * layout: they scroll with the text because they are beside it, can be cut and slanted
 * by CSS, and can stand half in front of a headline (`data-front`).
 */

import {
  DoubleSide,
  GLSL3,
  Mesh,
  NoBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from 'three';
import { motionAllowed, onMotionChange } from '../motion';
import { FOCAL } from './city';
import { aimLens, type Frame } from './lens';
import { plainFragment, plateFragment, plateVertex, printVertex, webFragment, webVertex } from './print';
import { SETS, type Moment, type SetName, type SetPiece } from './sets';

type Built = { piece: SetPiece; scene: Scene; paper: Scene; city: ShaderMaterial; webs: Mesh | null; parts: Mesh[] };
type Plate = {
  el: HTMLElement;
  name: SetName;
  track: HTMLElement;
  anchor: HTMLElement | null;
  canvas: HTMLCanvasElement;
  ink: CanvasRenderingContext2D;
  front: CanvasRenderingContext2D | null;
  seen: boolean;
  drawn: boolean;
  p: number;
  /** Its two plates, held only while it is on screen. */
  target: WebGLRenderTarget | null;
};

/** No drawing is ever larger than this many device pixels. */
const BUDGET = 2.3e6;

export function mountMultiverse(root: ParentNode = document) {
  const surface = document.createElement('canvas');
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('sv-stills');
    return null;
  }
  renderer.setPixelRatio(1);

  const uTime = { value: 0 };
  const uPixel = { value: 1 };
  const uSize = { value: new Vector2(1, 1) };
  const uSplit = { value: 0 };
  const uFade = { value: 1 };
  const uGust = { value: 0 };
  let samples = 4;
  let quality = 1;

  const webMaterial = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: webVertex,
    fragmentShader: webFragment,
    uniforms: { uTime, uGust, uPixel, uSize, uSplit, uFade, tPlate: { value: null as Texture | null } },
    side: DoubleSide,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const print = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: printVertex,
    fragmentShader: plainFragment,
    uniforms: {
      tColor: { value: null as Texture | null },
      tPlate: { value: null as Texture | null },
      uSize,
      uScale: uPixel,
      uTime,
      uSplit,
      uOrigin: { value: new Vector2() },
      uSun: { value: new Vector3() },
      uInk: { value: 0 },
      uMode: { value: 0 },
      uSpread: { value: 0 },
      uStrip: { value: 150 },
      uHush: { value: new Vector2(1e5, 0) },
    },
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
  const quad = new PlaneGeometry(2, 2);
  const camera = new PerspectiveCamera(60, 1, 0.5, 120);

  const plateMaterial = (piece: Pick<SetPiece, 'light' | 'fall' | 'drain'>) =>
    new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: plateVertex,
      fragmentShader: plateFragment,
      uniforms: {
        uLight: { value: new Vector3(...piece.light) },
        uFall: { value: new Vector3(...(piece.fall ?? [0, -1, 0])) },
        uDrain: { value: new Vector2(...(piece.drain ?? [-5, 1])) },
      },
      side: DoubleSide,
      blending: NoBlending,
    });

  const built = new Map<SetName, Built>();
  const build = (name: SetName): Built => {
    const known = built.get(name);
    if (known) return known;
    const piece = SETS[name]();
    const city = plateMaterial(piece);
    const scene = new Scene();
    const add = (geometry: SetPiece['city']) => {
      const mesh = new Mesh(geometry, city);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    add(piece.city);
    const parts = (piece.parts ?? []).map((part) => {
      const mesh = add(part.geometry);
      mesh.matrixAutoUpdate = false;
      return mesh;
    });
    const webs = piece.webs ? new Mesh(piece.webs, webMaterial) : null;
    if (webs) {
      webs.frustumCulled = false;
      webs.renderOrder = 1;
    }
    // What goes to paper: the print, then the webs over it.
    const paper = new Scene();
    const sheet = new Mesh(quad, print);
    sheet.frustumCulled = false;
    paper.add(sheet);
    if (webs) paper.add(webs);
    const b = { piece, scene, paper, city, webs, parts };
    built.set(name, b);
    return b;
  };

  // --- The plates on this page -----------------------------------------------------------
  const plates = Array.from(root.querySelectorAll<HTMLElement>('[data-plate]')).map((el): Plate => {
    const canvas = document.createElement('canvas');
    el.appendChild(canvas);
    const host = el.dataset.over ? document.querySelector<HTMLElement>(el.dataset.over) : null;
    const over = host ? host.appendChild(document.createElement('canvas')) : null;
    return {
      el,
      name: el.dataset.plate as SetName,
      track: (el.dataset.track && el.closest<HTMLElement>(el.dataset.track)) || el,
      anchor: el.dataset.anchor ? document.querySelector<HTMLElement>(el.dataset.anchor) : null,
      canvas,
      ink: canvas.getContext('2d')!,
      front: over?.getContext('2d') ?? null,
      seen: false,
      drawn: false,
      p: -1,
      target: null,
    };
  });

  let time = 0;
  let px = 0;
  let py = 0;
  let gust = 0;
  const aim = { x: 0, y: 0 };
  const matrixNow: Moment = { t: 0, p: 0, motion: 1 };

  let ready = false;
  let gone = false;
  const draw = (plate: Plate, dt: number, live: boolean) => {
    if (!ready) return;
    const rect = plate.el.getBoundingClientRect();
    const [w, h] = [plate.el.clientWidth, plate.el.clientHeight];
    if (w < 2 || h < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(BUDGET / (w * h))) * quality;
    const [W, H] = [Math.round(w * dpr), Math.round(h * dpr)];
    const b = build(plate.name);
    const { piece } = b;

    // How far through its part of the page the reader is.
    const track = plate.track === plate.el ? rect : plate.track.getBoundingClientRect();
    const vh = window.innerHeight;
    const tall = plate.track !== plate.el && track.height > vh * 1.5;
    const goal = tall ? -track.top / (track.height - vh) : (vh - track.top) / (vh + track.height);
    const p = Math.min(1, Math.max(0, goal));
    plate.p = plate.p < 0 || !live ? p : plate.p + (p - plate.p) * (1 - Math.exp(-dt * 14));
    // With motion off nothing is left half-told: every picture is shown resolved.
    matrixNow.p = live ? plate.p : piece.strips ? 0.62 : tall ? 0.12 : 0.5;
    matrixNow.t = time;
    matrixNow.motion = live ? 1 : 0;

    // Fit the drawing: covering its frame, or hung from an element of the page.
    const [DW, DH] = piece.size;
    const zoom = Number(plate.el.dataset.zoom ?? 1);
    const fx = Number(plate.el.dataset.x ?? piece.axis[0]);
    const fy = Number(plate.el.dataset.y ?? piece.axis[1]);
    const scale = Math.max(w / DW, h / DH) * zoom;
    const frame: Frame = { w, h, scale, x: w * fx, y: h * fy };
    if (plate.anchor) {
      const a = plate.anchor.getBoundingClientRect();
      if (a.width) {
        frame.scale = (a.width / 500) * zoom;
        frame.x = a.left + a.width / 2 - rect.left;
        frame.y = a.top + a.height / 2 - rect.top;
      }
    }

    const [ex, ey, ez] = piece.eye(matrixNow);
    const reach = piece.pivot > 1e3 ? 0.5 : piece.pivot * 0.045;
    camera.position.set(ex + px * reach, ey - py * reach * 0.4, -ez);
    aimLens(camera, frame, FOCAL, piece.pivot);
    camera.updateMatrixWorld();

    uTime.value = time;
    uGust.value = gust;
    uPixel.value = frame.scale * dpr;
    uSize.value.set(W, H);
    const target = (plate.target ??= new WebGLRenderTarget(W, H, { count: 2, samples }));
    if (target.width !== W || target.height !== H) target.setSize(W, H);
    webMaterial.uniforms.tPlate.value = print.uniforms.tPlate.value = target.textures[1];
    print.uniforms.tColor.value = target.textures[0];
    if (surface.width < W || surface.height < H) renderer.setSize(Math.max(surface.width, W), Math.max(surface.height, H), false);

    (piece.parts ?? []).forEach((part, i) => {
      part.pose(b.parts[i].matrix, matrixNow);
      b.parts[i].matrixWorldNeedsUpdate = true;
    });
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    renderer.render(b.scene, camera);

    const u = print.uniforms;
    u.uOrigin.value.set(frame.x * dpr, frame.y * dpr);
    u.uSun.value.set(piece.sun[0] + camera.position.x * 6, -piece.sun[1] - Math.max(-60, Math.min(60, camera.position.y * (piece.pivot > 1e3 ? 0 : 6))), piece.sun[2]);
    u.uInk.value = Number(plate.el.dataset.ink ?? piece.ink);
    u.uMode.value = piece.strips?.mode ?? 0;
    u.uSpread.value = piece.strips?.spread(matrixNow.p) ?? 0;
    u.uStrip.value = piece.strips ? Math.max(piece.strips.width, w / frame.scale / 9) : 1;
    u.uHush.value.set(piece.hush?.[0] ?? 1e5, piece.hush?.[1] ?? 0);
    uFade.value = 1 - Math.min(1, u.uSpread.value * 4);

    const lay = (ctx: CanvasRenderingContext2D, split: number) => {
      uSplit.value = split;
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, W, H);
      renderer.render(b.paper, camera);
      const c = ctx.canvas;
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
      } else ctx.clearRect(0, 0, W, H);
      // The surface may be larger; the drawing is in its lower left corner.
      ctx.drawImage(surface, 0, surface.height - H, W, H, 0, 0, W, H);
    };
    lay(plate.ink, 0);
    if (plate.front && piece.front) lay(plate.front, u.uSpread.value > 0.02 ? 0.01 : piece.front);
    if (!plate.drawn) {
      plate.drawn = true;
      plate.el.dataset.state = 'ready';
    }
  };

  const release = (plate: Plate) => {
    plate.target?.dispose();
    plate.target = null;
  };

  // --- The loop: only while something is on screen -------------------------------------------
  let raf = 0;
  let last = 0;
  let slow = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (last && now - last < 14) return;
    const gap = last ? now - last : 16;
    const dt = Math.min(gap / 1000, 1 / 20);
    // Frames running long, again and again: give up smoothing first, then resolution.
    slow = gap > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40) {
      slow = 0;
      if (samples) {
        samples = 0;
        plates.forEach(release);
      } else quality = Math.max(0.55, quality * 0.82);
    }
    last = now;
    time += dt;
    const was = px;
    px += (aim.x - px) * (1 - Math.exp(-dt * 4));
    py += (aim.y - py) * (1 - Math.exp(-dt * 4));
    gust += (Math.max(-1, Math.min(1, ((px - was) / Math.max(dt, 1e-3)) * 0.6)) - gust) * Math.min(1, dt * 3);
    for (const plate of plates) if (plate.seen) draw(plate, dt, true);
  };
  const sync = () => {
    const on = motionAllowed() && !document.hidden && plates.some((p) => p.seen);
    if (on && !raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    } else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!motionAllowed()) {
      px = py = gust = 0;
      time = 8;
      for (const plate of plates) if (plate.seen) draw(plate, 0, false);
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const plate = plates.find((x) => x.el === e.target);
        if (!plate) continue;
        plate.seen = e.isIntersecting;
        if (!plate.seen) release(plate);
      }
      sync();
    },
    { rootMargin: '240px 0px' },
  );
  plates.forEach((p) => io.observe(p.el));
  const size = new ResizeObserver(() => {
    if (!raf) sync();
  });
  plates.forEach((p) => size.observe(p.el));
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    aim.x = (e.clientX / window.innerWidth) * 2 - 1;
    aim.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', sync);
  const offMotion = onMotionChange(sync);

  // Get ready ahead of the reader. The shaders are compiled off the main thread and nothing
  // is drawn until they are done; then each set is built and sent to the GPU, one per idle moment.
  let idle = 0;
  const names = [...new Set(plates.map((p) => p.name))];
  const tiny = new WebGLRenderTarget(8, 8, { count: 2, samples });
  const ahead = () => {
    const next = names.find((n) => !built.has(n));
    if (!next) return;
    const b = build(next);
    webMaterial.uniforms.tPlate.value = print.uniforms.tPlate.value = tiny.textures[1];
    print.uniforms.tColor.value = tiny.textures[0];
    renderer.setRenderTarget(tiny);
    renderer.render(b.scene, camera);
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, 8, 8);
    renderer.render(b.paper, camera);
    idle = window.setTimeout(ahead, 160);
  };
  const warm = async () => {
    // The set the reader is looking at comes first.
    const first = plates.find((p) => p.seen)?.name;
    if (first) names.sort((a, b) => Number(b === first) - Number(a === first));
    const b = sample();
    renderer.setRenderTarget(tiny);
    const flat = renderer.compileAsync(b.scene, camera);
    renderer.setRenderTarget(null);
    await Promise.all([flat, renderer.compileAsync(b.paper, camera)]);
    if (gone) return;
    ready = true;
    ahead();
    sync();
  };
  /** The three shaders on next to no geometry. */
  const sample = () => {
    const scene = new Scene();
    scene.add(new Mesh(quad, plateMaterial({ light: [0, 0, 0] })));
    const paper = new Scene();
    paper.add(new Mesh(quad, print), new Mesh(quad, webMaterial));
    return { scene, paper };
  };
  idle = window.setTimeout(warm, 300);

  const dispose = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(idle);
    io.disconnect();
    size.disconnect();
    offMotion();
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('visibilitychange', sync);
    plates.forEach((p) => {
      p.canvas.remove();
      p.front?.canvas.remove();
      delete p.el.dataset.state;
    });
    built.forEach((b) => {
      b.piece.city.dispose();
      b.piece.webs?.dispose();
      b.piece.parts?.forEach((x) => x.geometry.dispose());
      b.city.dispose();
    });
    webMaterial.dispose();
    print.dispose();
    quad.dispose();
    plates.forEach(release);
    surface.removeEventListener('webglcontextlost', lost);
    renderer.dispose();
    renderer.forceContextLoss();
  };
  // If the context goes, the stills take over.
  const lost = () => {
    document.documentElement.classList.add('sv-stills');
    dispose();
  };
  surface.addEventListener('webglcontextlost', lost);
  return () => {
    dispose();
    document.documentElement.classList.remove('sv-stills');
  };
}
