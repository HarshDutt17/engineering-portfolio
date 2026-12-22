/**
 * Gallery's hero: "Counterpoise", a hanging kinetic sculpture.
 *
 * A Calder-like hierarchy of counterbalanced arms hangs from one cable. Each level
 * turns on its own slow, irregular rhythm, so the pieces keep re-composing against
 * each other: a champagne crescent that holds a smoked-glass lens at right angles
 * to itself, a fan of leaves turning like a stair, a faceted glass D, polished
 * brass weights, and a plumb bob that marks the axis the whole thing turns on.
 *
 * Rendered with three.js (physical materials, image-based lighting from a
 * procedural studio, soft shadows onto a wall behind). Loaded only for Gallery.
 */

import {
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RectAreaLight,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { Sculpture } from '../sculpture';
import { createStage, type Frame, type StageOptions, type StageScene } from '../three/stage';
import { backdropTexture, buildEnvironment } from './studio';
import { brushedTexture } from '../three/textures';
import { ball, bob, collar, crescent, dish, grain, leaf, lens, rod } from './parts';

const UP = new Vector3(0, 1, 0);

/** A slow, irregular rate: the integral of w * (1 + sum a_k cos(f_k t + p_k)), so angle(t) is exact and seekable. */
type Rhythm = { w: number; a0: number; mod: [number, number, number][] };
function angle(r: Rhythm, t: number) {
  let s = t;
  for (const [a, f, p] of r.mod) s += (a * (Math.sin(f * t + p) - Math.sin(p))) / f;
  return r.a0 + r.w * s;
}

type Mover = {
  node: Object3D;
  rhythm: Rhythm;
  /** Where the hover test looks (local to the node's parent), and how large it is. */
  anchor: Vector3;
  radius: number;
  sway: { ax: number; fx: number; az: number; fz: number; p: number };
  off: number;
  vel: number;
  hot: number;
  was: boolean;
};

export function createGallerySculpture(canvas: HTMLCanvasElement, opts: StageOptions): Sculpture | null {
  return createStage(canvas, opts, build);
}

function build(renderer: WebGLRenderer): StageScene {
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.transmissionResolutionScale = 0.6;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const scene = new Scene();
  const backdrop = track(backdropTexture());
  scene.background = backdrop;
  const studio = buildEnvironment(renderer);
  disposables.push(studio);
  scene.environment = studio.env;
  scene.environmentIntensity = 1;

  // --- Materials ---------------------------------------------------------------
  const brushed: Texture = track(brushedTexture());

  const champagne = track(
    new MeshPhysicalMaterial({
      color: new Color('#e4d7c0'),
      metalness: 1,
      roughness: 0.34,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 1.4,
      anisotropy: 0.7,
      anisotropyRotation: 0,
      envMapIntensity: 1.25,
    }),
  );
  const brass = track(
    new MeshPhysicalMaterial({ color: new Color('#d9b27a'), metalness: 1, roughness: 0.17, envMapIntensity: 1.3 }),
  );
  const bronze = track(
    new MeshPhysicalMaterial({ color: new Color('#b98f5f'), metalness: 1, roughness: 0.3, roughnessMap: brushed, envMapIntensity: 1.1 }),
  );
  const steel = track(
    new MeshPhysicalMaterial({ color: new Color('#dcd9d2'), metalness: 1, roughness: 0.2, envMapIntensity: 1.1 }),
  );
  const smoke = track(
    new MeshPhysicalMaterial({
      color: new Color('#e9e4dc'),
      metalness: 0,
      roughness: 0.16,
      transmission: 1,
      thickness: 0.5,
      ior: 1.52,
      attenuationColor: new Color('#8f8168'),
      attenuationDistance: 1.0,
      specularIntensity: 1,
      envMapIntensity: 1.4,
      clearcoat: 0.3,
      clearcoatRoughness: 0.03,
    }),
  );

  const geos: BufferGeometry[] = [];
  const geo = <T extends BufferGeometry>(g: T) => (geos.push(g), g);

  const mesh = (g: BufferGeometry, m: Material, cast = true) => {
    const x = new Mesh(g, m);
    x.castShadow = cast;
    x.receiveShadow = true;
    return x;
  };

  /** A wire (or rod) between two points, in its parent's space. */
  const wireGeo = geo(rod(0.0055, 8));
  const rodGeo = geo(rod(0.011, 14));
  const wire = (parent: Object3D, a: Vector3, b: Vector3, thick = 1, mat: Material = steel, g: BufferGeometry = wireGeo) => {
    const m = mesh(g, mat);
    const d = b.clone().sub(a);
    const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(thick, len, thick);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    parent.add(m);
    return m;
  };
  const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);

  const ballGeo = (r: number) => geo(ball(r));

  const movers: Mover[] = [];
  const mover = (node: Object3D, rhythm: Rhythm, anchor: Vector3, radius: number, sway: Partial<Mover['sway']> = {}): Mover => {
    node.rotation.order = 'YXZ';
    const m: Mover = {
      node,
      rhythm,
      anchor,
      radius,
      sway: { ax: 0.02, fx: 0.31, az: 0.025, fz: 0.23, p: 0, ...sway },
      off: 0,
      vel: 0,
      hot: 0,
      was: false,
    };
    movers.push(m);
    return m;
  };

  const root = new Group();
  scene.add(root);

  // --- Level A: the main arm, hanging from the cable --------------------------
  const A = new Group();
  A.position.set(0, 1.78, 0);
  root.add(A);
  wire(A, v(0, 0), v(0, 7.5), 1.25);
  const rodA = mesh(rodGeo, bronze);
  rodA.rotation.z = Math.PI / 2;
  rodA.position.set(0.1, 0, 0);
  rodA.scale.set(1.15, 1.9, 1.15);
  A.add(rodA);
  A.add(mesh(ballGeo(0.05), brass));
  for (const x of [-0.85, 1.05]) {
    const cap = mesh(ballGeo(0.032), brass);
    cap.position.set(x, 0, 0);
    A.add(cap);
  }
  // The plumb bob hangs on the axis the whole piece turns about.
  wire(A, v(0, 0), v(0, -2.5), 1.0);
  const bobMesh = mesh(geo(bob(0.66, 0.11)), brass);
  bobMesh.position.set(0, -2.5, 0);
  A.add(bobMesh);
  for (const y of [-0.8, -1.55]) {
    const c = mesh(geo(collar(0.017, 0.035)), brass);
    c.position.set(0, y, 0);
    A.add(c);
  }

  // --- Level B: left, a stair of cupped leaves and a glass D ------------------
  const bx = -0.66;
  wire(A, v(bx, 0), v(bx, -0.5), 1);
  const B = new Group();
  B.position.set(bx, -0.5, 0);
  A.add(B);
  const rodB = mesh(rodGeo, bronze);
  rodB.rotation.z = Math.PI / 2;
  rodB.position.set(-0.05, 0, 0);
  rodB.scale.set(0.85, 1.0, 0.85);
  B.add(rodB);
  for (const x of [-0.47, 0.45]) {
    const cap = mesh(ballGeo(0.026), brass);
    cap.position.set(x, 0, 0);
    B.add(cap);
  }
  B.add(mesh(ballGeo(0.036), brass));

  const fan = new Group();
  fan.position.set(-0.42, -0.34, 0);
  B.add(fan);
  wire(B, v(-0.42, 0), v(-0.42, -0.34), 0.9);
  const LEAVES = 8;
  const STEP = 0.092;
  const leafGeo = geo(grain(dish(leaf(0.45, 0.14, 0.016, 0.008), 0.0, 0.9), 1.1));
  const leafMetal = new InstancedMesh(leafGeo, champagne, LEAVES);
  leafMetal.castShadow = leafMetal.receiveShadow = true;
  fan.add(leafMetal);
  wire(fan, v(0, 0.05), v(0, -(LEAVES - 1) * STEP - 0.07), 1.0, steel);
  const mx = new Matrix4();
  const e = new Object3D();
  const shift = new Matrix4().makeTranslation(0.17, 0, 0);
  for (let i = 0; i < LEAVES; i++) {
    e.position.set(0, -i * STEP, 0);
    e.rotation.set(Math.PI / 2 + 0.07, i * 0.43, 0.04 * Math.sin(i * 1.3), 'YXZ');
    e.updateMatrix();
    mx.copy(e.matrix).multiply(shift);
    leafMetal.setMatrixAt(i, mx);
  }
  leafMetal.instanceMatrix.needsUpdate = true;
  for (const y of [0.05, -(LEAVES - 1) * STEP - 0.08]) {
    const cap = mesh(ballGeo(0.024), brass);
    cap.position.set(0, y, 0);
    fan.add(cap);
  }

  wire(B, v(0.36, 0), v(0.36, -0.42), 0.9);
  const D = new Group();
  D.position.set(0.36, -0.42, 0);
  B.add(D);
  const dGlass = mesh(geo(lens(0.4, 0.07, 0.3)), smoke, false);
  dGlass.position.set(0, -0.36, 0);
  dGlass.rotation.set(0, 0.0, 0.22);
  D.add(dGlass);
  const clampD = mesh(ballGeo(0.02), brass);
  clampD.position.set(0, -0.02, 0);
  D.add(clampD);

  // --- Level C: right, the crescent assembly ----------------------------------
  const cx = 0.95;
  wire(A, v(cx, 0), v(cx, -0.46), 1);
  const C = new Group();
  C.position.set(cx, -0.46, 0);
  A.add(C);
  const tilt = new Group();
  tilt.rotation.z = 0.5;
  C.add(tilt);
  const CR = 0.84;
  const cres = mesh(geo(grain(dish(crescent(CR, CR * 0.92, CR * 0.36, 0.055, 0.018), 0.2, 0.05, 0), 0.9)), champagne);
  cres.position.set(0.0, -CR * 0.97, 0);
  tilt.add(cres);
  const lensMesh = mesh(geo(lens(CR * 0.6, 0.06)), smoke, false);
  lensMesh.position.set(CR * 0.3, -CR * 0.97, 0.0);
  lensMesh.rotation.y = Math.PI / 2;
  tilt.add(lensMesh);
  const clampC = mesh(ballGeo(0.022), brass);
  clampC.position.set(0, -CR * 0.03, 0);
  tilt.add(clampC);

  // --- Rhythms -----------------------------------------------------------------
  // Different rates, directions and irregularity per level; none repeats exactly.
  const rhythmA: Rhythm = { w: 0.052, a0: -0.8, mod: [[0.33, 0.071, 0.4], [0.18, 0.163, 2.1]] };
  const rhythmB: Rhythm = { w: -0.082, a0: 1.1, mod: [[0.4, 0.093, 1.2], [0.22, 0.21, 4.0]] };
  const rhythmC: Rhythm = { w: 0.063, a0: 0.55, mod: [[0.36, 0.083, 2.6], [0.2, 0.19, 0.7]] };
  const rhythmD: Rhythm = { w: 0.11, a0: 0.4, mod: [[0.3, 0.117, 3.4], [0.15, 0.27, 1.1]] };
  const rhythmF: Rhythm = { w: -0.15, a0: 0.0, mod: [[0.32, 0.101, 0.2], [0.18, 0.23, 5.0]] };
  mover(A, rhythmA, v(0.1, -0.6, 0), 1.5, { ax: 0.006, az: 0.008, fx: 0.17, fz: 0.13 });
  mover(B, rhythmB, v(bx, -0.9, 0), 0.7, { ax: 0.03, az: 0.035, p: 1.1 });
  mover(C, rhythmC, v(cx, -1.3, 0), 0.85, { ax: 0.03, az: 0.04, p: 2.3, fx: 0.27, fz: 0.19 });
  mover(D, rhythmD, v(0, -0.36, 0), 0.4, { ax: 0.05, az: 0.06, p: 0.4, fx: 0.43, fz: 0.37 });
  mover(fan, rhythmF, v(0, -0.35, 0), 0.5, { ax: 0.02, az: 0.02, p: 3 });

  // --- Shadow-catching wall -----------------------------------------------------
  const wallMat = track(new ShadowMaterial({ color: new Color('#3a2a1c'), opacity: 0.17, transparent: true }));
  wallMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vWp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'varying vec3 vWp;\nvoid main() {')
      .replace(
        'opacity * ( 1.0 - getShadowMask() )',
        'opacity * ( 1.0 - getShadowMask() ) * smoothstep(4.2, 1.2, length((vWp.xy - vec2(0.3, 0.3)) * vec2(1.0, 0.95)))',
      );
  };
  const wallGeo = geo(new PlaneGeometry(20, 20));
  const wall = new Mesh(wallGeo, wallMat);
  wall.position.set(0, 0, -2.5);
  wall.receiveShadow = true;
  scene.add(wall);

  // --- Light -------------------------------------------------------------------
  const sun = new DirectionalLight(new Color('#ffeacc'), 0.35);
  sun.position.set(-1.4, 2.6, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  const sc = sun.shadow.camera;
  sc.left = -4;
  sc.right = 4;
  sc.top = 4.4;
  sc.bottom = -4.4;
  sc.near = 2;
  sc.far = 24;
  sun.shadow.radius = 14;
  sun.shadow.blurSamples = 24;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  // Large area lights, as in a studio: these are what put soft, shaped highlights on the
  // metal and the glass (a tall softbox, a thin strip, a warm rim, an overhead).
  RectAreaLightUniformsLib.init();
  const area = (hex: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const l = new RectAreaLight(new Color(hex), power, w, h);
    l.position.set(...at);
    l.lookAt(0, 0.4, 0);
    scene.add(l);
    return l;
  };
  area('#fff1de', 5.5, 5.5, 8, [-6.5, 3.5, 6.5]);
  area('#eef2ff', 7, 1.1, 9, [7.5, 1.5, 3.5]);
  area('#ffdcb4', 4, 7, 2.6, [2.5, 2.5, -6.5]);
  area('#fff6ea', 3.5, 7, 4, [-1, 8, 2]);
  scene.add(sun.target);

  // --- Camera ------------------------------------------------------------------
  const FOV = 21;
  const camera = new PerspectiveCamera(FOV, 1, 1, 60);
  const look = new Vector3(0, 0.42, 0);
  const DIST = 10.5;

  const proj = new Vector3();

  const update = (f: Frame) => {
    const { live, time: t, speed, px, py, sp } = f;
    if (live && f.dt) {
      // A nudge from the cursor settles back like a hand has just passed through the air.
      for (const m of movers) {
        m.vel += (-2.4 * m.off - 1.7 * m.vel) * f.dt;
        m.off += m.vel * f.dt;
      }
      hover(f);
    } else if (!live) for (const m of movers) m.off = m.vel = m.hot = 0;

    for (const m of movers) {
      const a = angle(m.rhythm, t) + (live ? m.off : 0);
      const s = m.sway;
      const hot = live ? m.hot : 0;
      const k = Math.min(1, speed);
      m.node.rotation.set(
        s.ax * Math.sin(s.fx * t * 2 + s.p) * k + hot * 0.07,
        a,
        s.az * Math.sin(s.fz * t * 2 + s.p * 1.7) * k - hot * 0.05,
      );
      m.node.scale.setScalar(1 + hot * 0.018);
    }

    // The whole piece turns a little with scroll; the camera orbits and draws back.
    root.rotation.y = sp * 0.9;
    root.rotation.x = sp * 0.05;
    const az = 0.36 + px * 0.2 + sp * 0.42;
    const el = 0.2 - py * 0.07 + sp * 0.12;
    const dist = DIST * (1 + sp * 0.12);
    camera.position.set(
      look.x + dist * Math.sin(az) * Math.cos(el),
      look.y + dist * Math.sin(el),
      look.z + dist * Math.cos(az) * Math.cos(el),
    );
    camera.lookAt(look);
    // Backdrop parallax: the wall (and its shadow) sits behind everything, so it travels against the camera.
    wall.position.x = -px * 0.35 - sp * 0.6;
    wall.position.y = py * 0.2;
  };

  const hover = (f: Frame) => {
    if (!f.aimed) {
      for (const m of movers) m.hot += (0 - m.hot) * 0.08;
      return;
    }
    // The innermost (smallest) component under the cursor wins.
    let best: Mover | null = null;
    const hit = new Vector2(f.ax, f.ay);
    for (const m of movers) {
      m.node.parent!.updateWorldMatrix(true, false);
      const wp = m.anchor.clone().applyMatrix4(m.node.parent!.matrixWorld);
      const dcam = camera.position.distanceTo(wp);
      proj.copy(wp).project(camera);
      const rNdc = m.radius / (dcam * Math.tan((camera.fov * Math.PI) / 360));
      if (hit.distanceTo(new Vector2(proj.x, proj.y)) < rNdc && (!best || m.radius < best.radius)) best = m;
    }
    for (const m of movers) {
      const on = m === best;
      if (on && !m.was) m.vel += (f.ax > 0 ? 1 : -1) * 0.5;
      m.was = on;
      m.hot += ((on ? 1 : 0) - m.hot) * 0.09;
    }
  };

  return {
    scene,
    camera,
    update,
    resize(width, height) {
      // Keep the whole piece in frame if the box is ever taller than it is wide.
      const aspect = width / height;
      camera.fov = aspect < 1 ? FOV / Math.max(0.78, aspect) : FOV;
      camera.updateProjectionMatrix();
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const d of disposables) d.dispose();
      leafMetal.dispose();
    },
  };
}
