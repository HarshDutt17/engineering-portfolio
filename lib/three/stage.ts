/**
 * The runtime every three.js hero scene stands on: the renderer, the frame loop,
 * cursor and scroll smoothing, a quality governor, and clean teardown. A theme
 * supplies only what is its own (a `StageScene`): what is in the world and how it
 * is posed at a given moment. Scenes never import each other.
 */

import { WebGLRenderer, type PerspectiveCamera, type Scene } from 'three';
import type { Sculpture } from '../sculpture';

export type StageOptions = { preserve?: boolean; onFirstFrame?: () => void; onLost?: () => void;
  /** Cap on the pixel ratio (full-page scenes need a lower one). */
  maxDpr?: number;
  /** Let the page show through where nothing is drawn. */
  alpha?: boolean;
};

export type Frame = {
  /** False for the resting pose (motion paused or reduced, and the poster). */
  live: boolean;
  /** Animation time in seconds, and the 0..1 ease-in from rest. */
  time: number;
  speed: number;
  /** Seconds since the last frame (0 for a single still frame). */
  dt: number;
  /** Smoothed pointer (-1..1, relative to the page) and hero scroll progress (0..1). */
  px: number;
  py: number;
  sp: number;
  /** Pointer within the canvas (-1..1, y up), when it is over it. */
  aimed: boolean;
  ax: number;
  ay: number;
};

export type StageScene = {
  scene: Scene;
  camera: PerspectiveCamera;
  /** Pose everything for this frame. */
  update(f: Frame): void;
  /** Defaults to renderer.render(scene, camera). */
  render?(): void;
  /** Size in CSS pixels; the camera's aspect is already set. */
  resize?(width: number, height: number, pixelRatio: number): void;
  /** Frames keep running long: drop one expensive effect. */
  degrade?(): void;
  dispose(): void;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function createStage(
  canvas: HTMLCanvasElement,
  opts: StageOptions,
  build: (renderer: WebGLRenderer) => StageScene,
): Sculpture | null {
  // Ask for the context ourselves: where WebGL is blocked this returns null quietly,
  // and the poster simply stays.
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: !!opts.alpha,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!opts.preserve,
  });
  if (!context) return null;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, antialias: true });
  } catch {
    return null;
  }
  const world = build(renderer);
  const { scene, camera } = world;

  const state = { px: 0, py: 0, sp: 0, ax: 0, ay: 0 };
  const target = { px: 0, py: 0, sp: 0 };
  const vel = { px: 0, py: 0, sp: 0 };
  let aimed = false;
  let time = 0;
  let speed = 0;
  let raf = 0;
  let last = 0;
  let running = false;
  let first = true;
  let disposed = false;
  let ready = false;
  let wantRun = false;
  let dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? 1.75);
  let slow = 0;

  const resize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    world.resize?.(w, h, dpr);
  };

  const draw = (live: boolean, dt = 0) => {
    if (!ready || disposed) return;
    world.update({
      live,
      time: live ? time : 0,
      speed: live ? speed : 0,
      dt,
      px: live ? state.px : 0,
      py: live ? state.py : 0,
      sp: live ? state.sp : 0,
      aimed: live && aimed,
      ax: state.ax,
      ay: state.ay,
    });
    if (world.render) world.render();
    else renderer.render(scene, camera);
    if (first) {
      first = false;
      opts.onFirstFrame?.();
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
    if (last && now - last < 14) return; // cap near 60 fps
    // Quality governor: if frames keep taking too long, give something up.
    if (last) {
      slow = now - last > 30 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45) {
        slow = 0;
        world.degrade?.();
        if (dpr > 1) dpr = Math.max(1, dpr * 0.8);
        resize();
      }
    }
    last = now;
    speed += (1 - speed) * Math.min(dt * 0.6, 1);
    time += dt * speed;
    for (const key of ['px', 'py', 'sp'] as const) {
      // Critically damped spring: natural acceleration and settling, nothing snaps.
      const stiffness = key === 'sp' ? 22 : 7;
      vel[key] += (stiffness * (target[key] - state[key]) - 2 * Math.sqrt(stiffness) * vel[key]) * dt;
      state[key] += vel[key] * dt;
    }
    draw(true, dt);
  };

  const onLost = (ev: Event) => {
    ev.preventDefault();
    cancelAnimationFrame(raf);
    running = false;
    opts.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  const api: Sculpture = {
    start() {
      if (!ready) {
        wantRun = true;
        return;
      }
      if (running || disposed) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      wantRun = false;
      cancelAnimationFrame(raf);
    },
    still() {
      if (disposed) return;
      this.stop();
      time = 0;
      speed = 0;
      for (const key of ['px', 'py', 'sp'] as const) state[key] = vel[key] = 0;
      draw(false);
    },
    pointer(x, y) {
      target.px = clamp(x, -1, 1);
      target.py = clamp(y, -1, 1);
    },
    aim(nx, ny) {
      aimed = nx !== null && ny !== null;
      if (aimed) {
        state.ax = nx as number;
        state.ay = ny as number;
      }
    },
    scroll(p) {
      target.sp = clamp(p, 0, 1);
    },
    theme() {
      /* A stage belongs to one theme; the component swaps stages. */
    },
    resize() {
      resize();
      if (!running) draw(false);
    },
    seek(t) {
      time = t;
      speed = 1;
      draw(true);
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(raf);
      running = false;
      canvas.removeEventListener('webglcontextlost', onLost);
      world.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  resize();
  // Compile the shaders off the critical path, then draw.
  renderer
    .compileAsync(scene, camera)
    .catch(() => undefined)
    .then(() => {
      if (disposed) return;
      ready = true;
      resize();
      if (wantRun) {
        wantRun = false;
        api.start();
      } else draw(false);
    });

  return api;
}
