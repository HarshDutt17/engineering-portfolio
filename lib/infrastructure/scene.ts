/**
 * Dark's environment: one set of metal shards for the whole home page. They break
 * out of the hero's sculpture and re-form around the content of every section, built
 * to its measured place on the page, until the sculpture stands complete at the end.
 * Scroll is the only clock, so it all runs backwards too. Loaded only for Dark.
 */

import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  type WebGLRenderer,
} from 'three';
import type { Sculpture } from '../sculpture';
import { brushedTexture } from '../three/textures';
import { createStage, type Frame, type StageOptions, type StageScene } from '../three/stage';
import { SPAN, type Layout, type View } from './layout';
import { buildEnvironment, OBSIDIAN } from './studio';
import { createPost } from './post';
import { createShards } from './shards';

/** What the page tells the scene: its measured layout, and where the reader is. */
export type Page = { layout: Layout; view: (live: boolean) => View };

export type InfrastructureScene = Sculpture & { rebuild(layout: Layout): void };

export function createInfrastructureScene(canvas: HTMLCanvasElement, opts: StageOptions, page: Page): InfrastructureScene | null {
  let rebuild: (layout: Layout) => void = () => undefined;
  const stage = createStage(canvas, { ...opts, maxDpr: 1.25 }, (renderer) => {
    const built = build(renderer, page);
    rebuild = built.rebuild;
    return built.scene;
  });
  return stage && Object.assign(stage, { rebuild: (layout: Layout) => rebuild(layout) });
}

const FOV = 30;

function build(renderer: WebGLRenderer, page: Page): { scene: StageScene; rebuild(l: Layout): void } {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.background = new Color(OBSIDIAN);
  const fog = new Fog(OBSIDIAN, 10, 40);
  scene.fog = fog;
  const env = buildEnvironment(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 1.6;

  const brushed = brushedTexture();
  const shards = createShards(brushed);
  shards.build(page.layout);
  scene.add(shards.mesh);

  scene.add(new HemisphereLight('#c9cccd', '#0b0c0d', 0.4));
  const key = new DirectionalLight('#efece6', 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -8;
  key.shadow.camera.right = key.shadow.camera.top = 8;
  key.shadow.camera.far = 40;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  const side = new DirectionalLight('#a9b0b2', 1.1);
  scene.add(key, key.target, side, side.target);

  const camera = new PerspectiveCamera(FOV, 1, 1, 200);
  const post = createPost(renderer, scene, camera);
  let width = 1;
  let height = 1;

  const stage: StageScene = {
    scene,
    camera,
    update(f: Frame) {
      const v = page.view(f.live);
      const k = SPAN / width;
      // Distance at which the content plane is exactly as wide as the page.
      const d = SPAN / 2 / (Math.tan((FOV * Math.PI) / 360) * (width / v.vh));
      const y = -(v.scroll + v.vh / 2) * k;
      const az = v.az + f.px * 0.03 + Math.sin(f.time * 0.09) * v.sway;
      const el = v.el - f.py * 0.014;
      camera.position.set(Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
      camera.lookAt(0, y, 0);
      // The canvas is taller than the window (it is part of the page and scrolls with
      // it), so it shows a slice of the same view, extended above and below.
      camera.setViewOffset(width, v.vh, 0, v.offset, width, height);

      fog.near = d + 0.5;
      fog.far = d + 15;
      // The light keeps pace in steps, so shadow edges hold still while scrolling.
      const step = Math.round(y / 1.5) * 1.5;
      key.position.set(-7, step + 9, 9);
      key.target.position.set(0, step, 0);
      side.position.set(10, y + 1, -4);
      side.target.position.set(0, y, 0);
      shards.update(v.scroll, f.time, f.dt, f.live);
    },
    render: post.render,
    resize(w, h, dpr) {
      width = w;
      height = h;
      post.resize(w, h, dpr);
    },
    degrade: post.degrade,
    dispose() {
      shards.dispose();
      brushed.dispose();
      post.dispose();
      env.dispose();
      key.shadow.dispose();
    },
  };

  return {
    scene: stage,
    rebuild: shards.build,
  };
}
