/**
 * Gotham Noir's hero: "Gotham After Dark", a miniature gothic city hung in the night.
 *
 * The city is one mesh (city.ts). Its stone, windows and lamplight are worked out in the
 * shader, as is the mist it stands in: haze gathers at its feet and behind it, so that
 * each row of towers is cut out against the next. The moon is the one already in the
 * page's sky, high on the left; its shadows are drawn once, since only the camera moves.
 * The canvas is transparent, so the page's rain and searchlight pass behind the city.
 */

import {
  BackSide,
  Color,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  LinearToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from 'three';
import type { Sculpture } from '../sculpture';
import { createStage, type StageOptions, type StageScene } from '../three/stage';
import { buildCity } from './city';

export function createGothamSculpture(canvas: HTMLCanvasElement, opts: StageOptions): Sculpture | null {
  return createStage(canvas, { ...opts, alpha: true }, build);
}

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** What the metal and glass reflect: a dark sky, brighter where the moon is, a little town glow low down. */
function buildSky(renderer: WebGLRenderer) {
  const room = new Scene();
  const material = new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      void main() {
        vec3 d = normalize(vP);
        vec3 c = mix(vec3(0.035, 0.037, 0.042), vec3(0.16, 0.175, 0.2), smoothstep(-0.2, 0.9, d.y));
        c += vec3(1.5, 1.6, 1.75) * pow(max(dot(d, normalize(vec3(-0.8, 0.5, 0.25))), 0.0), 14.0);
        c += vec3(0.5, 0.54, 0.6) * pow(max(dot(d, normalize(vec3(0.9, 0.35, -0.5))), 0.0), 10.0);
        c += vec3(0.1, 0.07, 0.035) * smoothstep(0.25, 0.0, abs(d.y + 0.1));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const dome = new SphereGeometry(10, 48, 24);
  room.add(new Mesh(dome, material));
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  dome.dispose();
  material.dispose();
  return target;
}

function build(renderer: WebGLRenderer): StageScene {
  renderer.toneMapping = LinearToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new Scene();
  const sky = buildSky(renderer);
  scene.environment = sky.texture;
  scene.environmentIntensity = 0.42;

  const uTime = { value: 0 };
  const mist = new Color('#3c4048');

  // --- The city -------------------------------------------------------------------
  const stone = new MeshStandardMaterial({ transparent: true, side: DoubleSide });
  stone.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uMist: { value: mist } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aGrid;\nattribute vec3 aData;\nvarying vec2 vGrid;\nflat varying vec3 vData;\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrid = aGrid; vData = aData; vAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uTime;
        uniform vec3 uMist;
        varying vec2 vGrid;
        flat varying vec3 vData;
        varying vec3 vAt;
        ${NOISE}
        float gGlass, gMetal, gRough;
        vec3 gLamp;`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        float kind = floor(vData.x + 0.5), seed = vData.y;
        // Dark slate to muted stone, a tone to each building; rain-streaked and sooty.
        float grime = noise(vec2(dot(vAt.xz, vec2(9.0, 7.0)), vAt.y * 1.6)) * 0.6 + noise(vAt.xy * 26.0 + vAt.z * 19.0) * 0.4;
        vec3 body = mix(vec3(0.052, 0.055, 0.061), vec3(0.15, 0.144, 0.135), smoothstep(0.1, 1.0, fract(seed * 7.13)));
        body *= 0.62 + 0.7 * grime;
        gGlass = 0.0; gMetal = 0.0; gRough = 0.86; gLamp = vec3(0.0);
        if (kind == 2.0) { body = vec3(0.115, 0.12, 0.128) * (0.6 + 0.6 * grime); gMetal = 0.7; gRough = 0.46 + 0.24 * grime; }
        if (kind == 3.0) {
          body = vec3(0.03);
          gLamp = vec3(1.0, 0.6, 0.27) * (0.2 + 0.16 * noise(vAt.xy * 9.0)) * (0.94 + 0.06 * sin(uTime * 0.5 + seed * 9.0));
        }
        if (kind == 1.0) {
          vec2 id = floor(vGrid), f = fract(vGrid);
          // Two metres of height to one of width, as the grid was laid out.
          vec2 p = vec2(abs(f.x - 0.5), f.y * 2.0);
          float px = max(fwidth(vGrid.x), 1e-4) * 0.75;
          float half_ = 0.27, spring = 1.05;
          float below = max(p.x - half_, 0.3 - p.y);
          float arch = length(vec2(p.x + half_, p.y - spring)) - half_ * 2.0;
          float d = p.y > spring ? arch : below;
          gGlass = 1.0 - smoothstep(-px, px, d);
          // A stone reveal round each opening.
          float reveal = (1.0 - smoothstep(0.0, 0.1 + px, d)) * (1.0 - gGlass);
          body *= 1.0 + 0.5 * reveal;
          body = mix(body * 0.8, vec3(0.012, 0.013, 0.016), gGlass);
          gRough = mix(gRough, 0.18, gGlass);
          // Few rooms are lit, more of them low down; one or two are always coming or going.
          vec2 room = id + 64.0 + vData.z * vec2(3.0, 1.7);
          float r = hash(room), r2 = hash(room + 311.0);
          float lit = step(r, 0.085 - 0.012 * vAt.y);
          float wander = step(0.7, r2) * smoothstep(-0.25, 0.5, sin(uTime * (0.08 + 0.1 * r2) + r2 * 40.0)) + step(r2, 0.7);
          float falloff = 0.55 + 0.45 * smoothstep(1.5, 0.3, p.y);
          gLamp = vec3(1.0, 0.6, 0.26) * gGlass * lit * wander * falloff * (0.35 + 0.65 * fract(r2 * 7.0));
        }
        diffuseColor.rgb = body;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gLamp;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        // Haze: thick at street level, thinner with height, and thicker with distance.
        float drift = noise(vec2(vAt.x * 1.3 + uTime * 0.03, vAt.y * 1.8 - uTime * 0.012) + vAt.z);
        float low = exp(-max(vAt.y, 0.0) * 1.9) * (0.6 + 0.5 * drift);
        float far = smoothstep(0.2, -1.9, vAt.z) * 0.72;
        float haze = clamp(1.0 - (1.0 - low) * (1.0 - far), 0.0, 0.92);
        outgoingLight = mix(outgoingLight, uMist * (0.3 + 0.4 * drift), haze * (1.0 - 0.6 * step(0.01, gLamp.r)));
        // Every shaft dissolves downward.
        diffuseColor.a = smoothstep(-0.42, 0.42, vAt.y + 0.3 * (drift - 0.5));
        #include <opaque_fragment>`,
      );
  };
  const geometry = buildCity();
  const city = new Mesh(geometry, stone);
  city.castShadow = city.receiveShadow = true;
  scene.add(city);

  // --- Light ----------------------------------------------------------------------
  const target = new Vector3(0, 1.5, 0);
  const light = (hex: string, power: number, x: number, y: number, z: number) => {
    const l = new DirectionalLight(new Color(hex), power);
    l.position.set(x, y, z);
    l.target.position.copy(target);
    scene.add(l, l.target);
    return l;
  };
  const moon = light('#d6dae0', 7.5, -7.5, 5.2, 1.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -3.2, right: 3.2, top: 3.6, bottom: -3.2, near: 1, far: 18 });
  moon.shadow.radius = 3;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.012;
  light('#b9bec7', 7, 5.5, 3, -3.2); // the rim, from behind on the right
  light('#8d95a3', 0.62, 1.5, 2, 8);

  // --- Mist, in sheets between the rows ---------------------------------------------
  const sheet = new PlaneGeometry(1, 1);
  const sheets: { mesh: Mesh<PlaneGeometry, ShaderMaterial>; x: number }[] = [];
  const fog = (x: number, y: number, z: number, w: number, h: number, strength: number, speed: number) => {
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime, uColor: { value: new Color('#8b919b') }, uStrength: { value: strength }, uSeed: { value: z * 7.3 }, uSpeed: { value: speed } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime, uStrength, uSeed, uSpeed;
        uniform vec3 uColor;
        ${NOISE}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          vec2 q = vec2(p.x * 1.7 + uTime * uSpeed, p.y * 1.5) + uSeed;
          q += 0.6 * vec2(noise(q * 1.4 + uTime * 0.02), noise(q * 1.4 + 7.0));
          float n = noise(q * 1.5) * 0.55 + noise(q * 3.1) * 0.3 + noise(q * 6.3) * 0.15;
          float edge = smoothstep(1.0, 0.1, length(p));
          gl_FragColor = vec4(uColor, edge * smoothstep(0.22, 0.8, n) * uStrength);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new Mesh(sheet, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    sheets.push({ mesh, x });
    scene.add(mesh);
  };
  fog(-0.1, 2.0, -2.3, 5.2, 5.6, 0.25, 0.012); // the glow the towers stand against
  fog(0.2, 0.7, -0.62, 5, 2.2, 0.3, 0.03);
  fog(-0.3, 0.2, 0.36, 4.8, 1.3, 0.36, -0.026);
  fog(0.1, 0.0, 1.5, 4.7, 1.25, 0.42, 0.036);
  // Mist is laid over the city, back to front.
  city.renderOrder = 0;
  sheets.forEach((s, i) => (s.mesh.renderOrder = i ? i : -1));

  // --- Camera -----------------------------------------------------------------------
  const FOV = 20;
  const camera = new PerspectiveCamera(FOV, 1, 1, 60);
  const look = new Vector3(-0.02, 2.42, 0);
  let distance = 17;

  return {
    scene,
    camera,
    update(f) {
      uTime.value = f.time + 12;
      // A slow pass to and fro, never far from the composed view.
      const az = -0.1 + 0.17 * Math.sin(f.time * 0.085) * f.speed + f.px * 0.16 + f.sp * 0.4;
      const el = 0.045 + 0.018 * Math.sin(f.time * 0.061) * f.speed - f.py * 0.05 + f.sp * 0.14;
      camera.position.set(look.x + distance * Math.sin(az) * Math.cos(el), look.y + distance * Math.sin(el), look.z + distance * Math.cos(az) * Math.cos(el));
      camera.lookAt(look);
      for (const s of sheets) {
        s.mesh.quaternion.copy(camera.quaternion);
        s.mesh.position.x = s.x + f.px * s.mesh.position.z * 0.05;
      }
    },
    resize(w, h) {
      // Fit the whole city: 6.35 tall, 4.6 wide.
      const t = Math.tan((FOV * Math.PI) / 360);
      distance = Math.max(6.35 / 2 / t, 4.6 / 2 / t / (w / h));
    },
    degrade() {
      sheets[1].mesh.visible = false;
    },
    dispose() {
      geometry.dispose();
      stone.dispose();
      sheet.dispose();
      sheets.forEach((s) => s.mesh.material.dispose());
      moon.shadow.dispose();
      sky.dispose();
    },
  };
}
