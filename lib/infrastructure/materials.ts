/** Dark's materials and studio. Matte to satin: nothing here is a mirror or a lamp. */

import {
  AdditiveBlending,
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  UniformsLib,
  UniformsUtils,
  type WebGLRenderer,
} from 'three';
import { brushedTexture, concreteTexture } from '../three/textures';

export const OBSIDIAN = '#101112';

export function createMaterials() {
  const brushed = brushedTexture();
  const cast = concreteTexture();
  const all = {
    concrete: new MeshStandardMaterial({ color: '#6b6e70', roughness: 0.94, metalness: 0, map: cast, bumpMap: cast, bumpScale: 0.8 }),
    distant: new MeshStandardMaterial({ color: '#4c5052', roughness: 1, metalness: 0 }),
    graphite: new MeshStandardMaterial({ color: '#34393b', roughness: 0.6, metalness: 0.7, roughnessMap: brushed }),
    // Under text: the same casting, darker, so ivory and grey type hold on it.
    basalt: new MeshStandardMaterial({ color: '#33373a', roughness: 0.96, metalness: 0, map: cast, bumpMap: cast, bumpScale: 0.6 }),
    titanium: new MeshPhysicalMaterial({ color: '#8b8f8e', roughness: 0.55, metalness: 1, roughnessMap: brushed, anisotropy: 0.35 }),
    gunmetal: new MeshStandardMaterial({ color: '#555e60', roughness: 0.52, metalness: 0.9, roughnessMap: brushed }),
    chrome: new MeshStandardMaterial({ color: '#1c1f21', roughness: 0.28, metalness: 1 }),
    copper: new MeshStandardMaterial({ color: '#a17c5b', roughness: 0.46, metalness: 1, roughnessMap: brushed }),
  };
  return {
    ...all,
    flow: flowMaterial(),
    dispose() {
      [...Object.values(all), this.flow, brushed, cast].forEach((x) => x.dispose());
    },
  };
}

export type Materials = ReturnType<typeof createMaterials>;

/** Recessed channels: barely lit copper, with a slow, soft passage of light. */
function flowMaterial() {
  return new ShaderMaterial({
    fog: true,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      attribute vec2 aFlow;
      varying vec2 vFlow;
      void main() {
        vFlow = aFlow;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      varying vec2 vFlow;
      void main() {
        float x = fract(vFlow.x * 0.11 - uTime * 0.045 + vFlow.y);
        float pulse = smoothstep(0.0, 0.12, x) * (1.0 - smoothstep(0.12, 0.3, x));
        gl_FragColor = vec4(vec3(0.085, 0.052, 0.031) + vec3(0.36, 0.23, 0.14) * pulse, 1.0);
        #include <fog_fragment>
      }`,
  });
}

/** A dim room with a few very large, soft panels, for reflections and fill. */
export function buildEnvironment(renderer: WebGLRenderer) {
  const room = new Scene();
  const sphere = new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: new Color(0.018, 0.019, 0.02), side: BackSide }));
  room.add(sphere);
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  const panel = (w: number, h: number, x: number, y: number, z: number, c: [number, number, number]) => {
    const m = new MeshBasicMaterial({ color: new Color(...c), blending: AdditiveBlending });
    materials.push(m);
    const mesh = new Mesh(plane, m);
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(16, 8, 0, 14, 3, [0.75, 0.74, 0.71]); // overhead
  panel(5, 14, -13, 2, 6, [0.42, 0.4, 0.37]); // key side
  panel(2.5, 12, 14, 0, -3, [0.26, 0.28, 0.29]); // side fill
  panel(14, 3, 3, -11, 8, [0.05, 0.045, 0.04]); // floor bounce
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.06);
  pmrem.dispose();
  plane.dispose();
  sphere.geometry.dispose();
  (sphere.material as MeshBasicMaterial).dispose();
  materials.forEach((m) => m.dispose());
  return target;
}
