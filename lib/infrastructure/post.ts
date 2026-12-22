/**
 * Post chain: scene (linear, multisampled) → ambient occlusion from its depth
 * (half resolution) → depth-aware blur and composite → output. The output curve leaves everything below 0.6 untouched, so
 * the backdrop stays exactly the page colour; only highlights roll off.
 */

import {
  DepthTexture,
  HalfFloatType,
  Matrix4,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const AO = /* glsl */ `
  uniform sampler2D tDepth;
  uniform mat4 uProj, uInv;
  varying vec2 vUv;
  vec3 viewAt(vec2 uv) {
    vec4 p = uInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  void main() {
    if (texture2D(tDepth, vUv).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
    vec3 P = viewAt(vUv);
    vec3 N = normalize(cross(dFdx(P), dFdy(P)));
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    const float R = 0.42;
    float occ = 0.0;
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.3999632 + turn;
      float r = sqrt((float(i) + 0.5) / 16.0) * R;
      vec2 off = vec2(cos(a) * uProj[0][0], sin(a) * uProj[1][1]) * r * 0.5 / -P.z;
      vec3 v = viewAt(vUv + off) - P;
      float d = length(v) + 1e-4;
      occ += max(dot(N, v / d) - 0.1, 0.0) * (1.0 - smoothstep(R, R * 2.0, d));
    }
    gl_FragColor = vec4(vec3(clamp(1.0 - occ / 16.0 * 2.6, 0.0, 1.0)), 1.0);
  }`;

const COMPOSITE = /* glsl */ `
  uniform sampler2D tColor, tDepth, tAO;
  uniform vec2 uTexel;
  uniform float uNear, uFar;
  varying vec2 vUv;
  float depthAt(vec2 uv) {
    float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
    return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
  }
  void main() {
    float d = depthAt(vUv), sum = 0.0, weight = 0.0;
    for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) {
      vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uTexel;
      float w = 1.0 / (0.02 + abs(depthAt(uv) - d));
      sum += texture2D(tAO, uv).r * w;
      weight += w;
    }
    gl_FragColor = vec4(texture2D(tColor, vUv).rgb * (sum / weight), 1.0);
  }`;

const OUTPUT = /* glsl */ `
  uniform sampler2D tColor;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tColor, vUv).rgb;
    c = mix(c, 0.6 + 0.4 * (1.0 - exp(-(c - 0.6) / 0.4)), step(0.6, c));
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createPost(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const depth = new DepthTexture(1, 1);
  const beauty = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: depth });
  const occlusion = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const merged = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

  const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
    new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const ao = pass(AO, { tDepth: { value: depth }, uProj: { value: new Matrix4() }, uInv: { value: new Matrix4() } });
  const composite = pass(COMPOSITE, {
    tColor: { value: beauty.texture },
    tDepth: { value: depth },
    tAO: { value: occlusion.texture },
    uTexel: { value: new Vector2() },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
  });
  const output = pass(OUTPUT, { tColor: { value: merged.texture as Texture } });
  const quad = new FullScreenQuad();
  let useAO = true;

  const run = (material: ShaderMaterial, target: WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  };

  return {
    render() {
      renderer.setRenderTarget(beauty);
      renderer.render(scene, camera);
      if (useAO) {
        (ao.uniforms.uProj.value as Matrix4).copy(camera.projectionMatrix);
        (ao.uniforms.uInv.value as Matrix4).copy(camera.projectionMatrixInverse);
        run(ao, occlusion);
      }
      run(composite, merged);
      run(output, null);
    },
    resize(width: number, height: number, dpr: number) {
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      beauty.setSize(w, h);
      merged.setSize(w, h);
      occlusion.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
      (composite.uniforms.uTexel.value as Vector2).set(2 / w, 2 / h);
    },
    degrade() {
      if (!useAO) return;
      useAO = false;
      renderer.setRenderTarget(occlusion);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
    },
    dispose() {
      for (const x of [beauty, occlusion, merged, depth, ao, composite, output, quad]) x.dispose();
    },
  };
}
