/**
 * The shards, on the GPU. One instanced prism, drawn SHARDS times in one call. Every
 * formation is stored in a texture: each shard's outline, place, turn and finish. A
 * second, tiny texture says how far along each shard is between two formations, and
 * the vertex shader blends them, so a splinter of a ring becomes part of a deck by
 * travelling there and changing shape on the way.
 */

import {
  BufferAttribute,
  DataTexture,
  DoubleSide,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  NearestFilter,
  RGBADepthPacking,
  RGBAFormat,
  type Material,
  type Texture,
} from 'three';
import { rng } from '../three/textures';
import { CORNERS } from './fracture';
import { buildFormations, SHARDS } from './formations';
import { SPAN, type Layout } from './layout';

/**
 * Texture rows per formation: corners (4), place + thickness, turn, colour + metal,
 * rough/loose/direct/tumble, ring centre + roll, ring axis + shade.
 */
const ROWS = 10;
/** `shade` where a piece has none. */
const UNSHADED = -99;

function prism() {
  // Three outlines (back, front edge, chamfered front) and a middle point for each end.
  const corner: number[] = [];
  const layer: number[] = [];
  for (let l = 0; l < 3; l++) {
    for (let c = 0; c < CORNERS; c++) {
      corner.push(c);
      layer.push(l);
    }
  }
  corner.push(CORNERS, CORNERS);
  layer.push(0, 2);
  const [back, front] = [CORNERS * 3, CORNERS * 3 + 1];
  const index: number[] = [];
  for (let c = 0; c < CORNERS; c++) {
    const n = (c + 1) % CORNERS;
    index.push(back, n, c, front, CORNERS * 2 + c, CORNERS * 2 + n);
    for (let l = 0; l < 2; l++) {
      const [a, b] = [l * CORNERS, (l + 1) * CORNERS];
      index.push(a + c, a + n, b + n, a + c, b + n, b + c);
    }
  }
  const g = new InstancedBufferGeometry();
  g.instanceCount = SHARDS;
  g.setIndex(index);
  g.setAttribute('position', new BufferAttribute(new Float32Array(corner.length * 3), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(corner.length * 3).fill(0.577), 3));
  g.setAttribute('aCorner', new BufferAttribute(new Float32Array(corner), 1));
  g.setAttribute('aLayer', new BufferAttribute(new Float32Array(layer), 1));
  const random = rng(7);
  g.setAttribute('aId', new InstancedBufferAttribute(Float32Array.from({ length: SHARDS }, (_, i) => i), 1));
  g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: SHARDS * 4 }, () => random()), 4));
  return g;
}

const DECLARE = /* glsl */ `
  attribute float aCorner, aLayer, aId;
  attribute vec4 aSeed;
  uniform sampler2D uForms, uState;
  uniform float uTime;
  varying vec3 vTint;
  varying vec2 vFinish, vSurface;
  vec4 form(int f, int row) { return texelFetch(uForms, ivec2(int(aId), f * ${ROWS} + row), 0); }
  vec2 cornerOf(int f, int c) {
    vec4 two = form(f, c / 2);
    return (c & 1) == 0 ? two.xy : two.zw;
  }
  // Corner c of a long skew-cut blade, in the order resample() puts corners.
  vec2 blade(int c) {
    float a = 3.14159265 + float(c) * 0.78539816;
    vec2 p = clamp(vec2(cos(a), sin(a)) * 1.42, -1.0, 1.0) * vec2(0.085, 0.42);
    return vec2(p.x, p.y + p.x * 1.3);
  }
  vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec4 spin(vec3 axis, float a) { return vec4(axis * sin(a * 0.5), cos(a * 0.5)); }
  vec4 mul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  // Where a piece stands in formation f now, with its ring's turning.
  void pose(int f, float tumble, out vec3 at, out vec4 q) {
    vec4 c = form(f, 8), a = form(f, 9);
    vec4 r = mul(spin(vec3(0.0, 1.0, 0.0), uTime * tumble), spin(a.xyz, uTime * c.w));
    at = turn(r, form(f, 4).xyz - c.xyz) + c.xyz;
    q = mul(r, form(f, 5));
  }
  vec3 about(vec3 axis, float a, vec3 v) {
    return v * cos(a) + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - cos(a));
  }`;

const PLACE = /* glsl */ `
  vec2 state = texelFetch(uState, ivec2(int(aId), 0), 0).xy;
  int from = int(state.x);
  int to = from + 1;
  float t = state.y;
  // The outline settles late, so pieces arrive as shards and close up as parts.
  float shape = smoothstep(0.25, 0.95, t);
  vec2 outline = vec2(0.0);
  if (aCorner < ${CORNERS}.0) outline = mix(cornerOf(from, int(aCorner)), cornerOf(to, int(aCorner)), shape);
  vec4 c0 = form(from, 6), c1 = form(to, 6);
  vec4 r0 = form(from, 7), r1 = form(to, 7);
  vec3 p0, p1;
  vec4 q0, q1;
  pose(from, r0.w, p0, q0);
  pose(to, r1.w, p1, q1);
  float thick = mix(form(from, 4).w, form(to, 4).w, shape);
  // In transit every piece draws out into the same slim blade.
  float rank = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.76, 1.0, t)) * (1.0 - r1.z);
  if (aCorner < ${CORNERS}.0) outline = mix(outline, blade(int(aCorner)) * (0.7 + aSeed.y * 0.8), rank);
  thick = mix(thick, 0.03, rank);
  float reach = length(outline);
  float chamfer = min(0.01, thick * 0.3);
  if (aLayer > 1.5 && reach > 0.0) outline *= max(0.5, 1.0 - chamfer / reach);
  vec3 local = vec3(outline, aLayer < 0.5 ? -thick : aLayer < 1.5 ? -chamfer : 0.0);
  vec4 q = normalize(mix(q0, dot(q0, q1) < 0.0 ? -q1 : q1, smoothstep(0.0, 1.0, t)));
  float loose = mix(r0.y, r1.y, t);
  vec3 axis = normalize(aSeed.xyz - 0.5 + vec3(0.001));
  float drift = loose * 0.1 * sin(uTime * (0.16 + aSeed.w * 0.12) + aSeed.x * 6.28);
  // The way there: out to the margins, clear of the text, where the pieces fall into
  // rank as two long louvres turning with height, then in to their next place.
  float side = aSeed.x < 0.5 ? -1.0 : 1.0;
  vec3 centre = mix(p0, p1, smoothstep(0.0, 1.0, t));
  float twist = side * (0.95 + 0.5 * sin(centre.y * 0.42)) + (aSeed.w - 0.5) * 0.3;
  vec4 louvre = vec4(0.0, sin(twist * 0.5), 0.0, cos(twist * 0.5));
  if (dot(q, louvre) < 0.0) louvre = -louvre;
  q = normalize(mix(q, louvre, rank));
  float back = 0.3 + aSeed.z * 1.7;
  // Held to the page's gutters as seen, however far back a piece is.
  vec3 column = vec3(side * (4.86 + aSeed.y * 0.5) * (1.0 + back / 11.7), centre.y + (aSeed.w - 0.5) * 0.8, -back);
  centre = mix(centre, column, rank);
  vec3 transformed = about(axis, drift, turn(q, local));
  centre += loose * vec3(0.03, 0.05, 0.03) * sin(uTime * (0.2 + aSeed.y * 0.15) + aSeed.xyz * 6.28);
  transformed += centre;
  float edge = mix(form(from, 9).w, form(to, 9).w, step(0.5, t));
  vTint = mix(c0.rgb, c1.rgb, t) * mix(0.22, 1.0, smoothstep(edge - 0.5, edge + 0.6, centre.x));
  vFinish = vec2(mix(c0.a, c1.a, t), mix(r0.x, r1.x, t));
  vSurface = local.xy * 0.42 + aSeed.xy;`;

export function createShards(brushed: Texture) {
  const uniforms = {
    uForms: { value: null as DataTexture | null },
    uState: { value: null as DataTexture | null },
    uTime: { value: 0 },
    uBrushed: { value: brushed },
  };
  const patch = (material: Material, lit: boolean) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${DECLARE}`)
        .replace('#include <begin_vertex>', PLACE);
      if (!lit) return;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTint;\nvarying vec2 vFinish, vSurface;\nuniform sampler2D uBrushed;')
        .replace('#include <color_fragment>', 'float grain = texture2D(uBrushed, vSurface).g;\ndiffuseColor.rgb = vTint * (0.93 + 0.12 * grain);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vFinish.y * (0.72 + 0.36 * grain), 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.x;');
    };
  };
  const material = new MeshStandardMaterial({ flatShading: true });
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  patch(material, true);
  patch(depth, false);

  const geometry = prism();
  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false; // placed by the shader

  const texture = (data: Float32Array<ArrayBuffer>, h: number) => {
    const t = new DataTexture(data, SHARDS, h, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  const state = new Float32Array(SHARDS * 4);
  uniforms.uState.value = texture(state, 1);

  let count = 0;
  /** Per shard: leave formation 0, reach 1, leave 1, reach 2, … as scroll positions. */
  let times = new Float32Array(0);
  const at = new Float32Array(SHARDS);
  let settled = false;

  return {
    mesh,
    build(l: Layout) {
      const forms = buildFormations(l);
      count = forms.length;
      const data = new Float32Array(SHARDS * 4 * ROWS * count);
      const put = (f: number, row: number, i: number, v: number[]) => data.set(v, ((f * ROWS + row) * SHARDS + i) * 4);
      forms.forEach((pieces, f) =>
        pieces.forEach((p, i) => {
          for (let r = 0; r < CORNERS / 2; r++) put(f, r, i, [...p.outline[r * 2], ...p.outline[r * 2 + 1]]);
          put(f, 4, i, [p.pos.x, p.pos.y, p.pos.z, p.thick]);
          put(f, 5, i, [p.quat.x, p.quat.y, p.quat.z, p.quat.w]);
          put(f, 6, i, [p.finish.color.r, p.finish.color.g, p.finish.color.b, p.finish.metal]);
          const o = p.turning;
          put(f, 7, i, [p.finish.rough, p.loose, p.direct ? 1 : 0, o?.tumble ?? 0]);
          put(f, 8, i, o ? [o.centre.x, o.centre.y, o.centre.z, o.roll] : [0, 0, 0, 0]);
          put(f, 9, i, o ? [o.axis.x, o.axis.y, o.axis.z, p.shade ?? UNSHADED] : [0, 0, 1, p.shade ?? UNSHADED]);
        }),
      );
      uniforms.uForms.value?.dispose();
      uniforms.uForms.value = texture(data, ROWS * count);

      // When each shard moves: it lets go as its place nears the top of the window, and
      // is home by the time its next place has risen to the lower part of it.
      const random = rng(23);
      const px = l.w / SPAN;
      const end = l.h - l.vh;
      times = new Float32Array(SHARDS * (count - 1) * 2);
      for (let i = 0; i < SHARDS; i++) {
        const lag = random();
        let last = -Infinity;
        for (let f = 0; f < count - 1; f++) {
          const here = -forms[f][i].pos.y * px;
          const there = -forms[f + 1][i].pos.y * px;
          let reach = there - l.vh * (0.92 - lag * 0.14);
          if (f === count - 2) reach = Math.min(reach, end - l.vh * (0.04 + lag * 0.12));
          if (forms[f + 1][i].direct) {
            // Let go where it stands, by the first scroll.
            last = l.vh * (0.34 + lag * 0.16);
            times[(i * (count - 1) + f) * 2] = 8 + lag * l.vh * 0.12;
            times[(i * (count - 1) + f) * 2 + 1] = last;
            continue;
          }
          let leave = here - l.vh * (0.04 + lag * 0.12);
          leave = Math.max(last, Math.min(leave, reach - l.vh * 0.45));
          reach = Math.max(reach, leave + l.vh * 0.18);
          times[(i * (count - 1) + f) * 2] = leave;
          times[(i * (count - 1) + f) * 2 + 1] = reach;
          last = reach;
        }
      }
      settled = false;
    },
    /** Pose for a scroll position. `dt` 0 places everything at once. */
    update(scroll: number, time: number, dt: number, live: boolean) {
      uniforms.uTime.value = time;
      const legs = count - 1;
      const follow = settled && live && dt > 0 ? 1 - Math.exp(-dt * 9) : 1;
      for (let i = 0; i < SHARDS; i++) {
        let f = 0;
        const o = i * legs * 2;
        while (f < legs - 1 && scroll >= times[o + f * 2 + 1]) f++;
        const t = Math.min(1, Math.max(0, (scroll - times[o + f * 2]) / (times[o + f * 2 + 1] - times[o + f * 2])));
        // Without motion there is no flight, only the nearer formation.
        const goal = f + (live ? t * t * (3 - 2 * t) : Math.round(t));
        // A little weight: pieces follow the scroll rather than being pinned to it.
        const gap = goal - at[i];
        at[i] = Math.abs(gap) > 1.2 || Math.abs(gap) < 0.0004 ? goal : at[i] + gap * follow;
        const whole = Math.min(legs - 1, Math.floor(at[i]));
        state[i * 4] = whole;
        state[i * 4 + 1] = at[i] - whole;
      }
      settled = true;
      uniforms.uState.value!.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      depth.dispose();
      uniforms.uForms.value?.dispose();
      uniforms.uState.value?.dispose();
    },
  };
}
