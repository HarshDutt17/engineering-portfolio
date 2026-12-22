/**
 * "Interlock": a kinetic sculpture of three brushed-metal ribbons in a Borromean
 * arrangement: no two are linked, yet none can be removed without the other two
 * falling apart. Three ellipses in mutually perpendicular planes, each swept by a
 * thin ribbon with one full twist that slowly folds and breathes.
 *
 * Plain WebGL2, no dependencies. The whole surface is computed in the vertex
 * shader from (t, s, h) parameters, so the folding costs nothing on the CPU.
 * Shading: anisotropic GGX for the brushed metals, an analytic studio environment
 * tinted by the page colour, cheap analytic contact occlusion, ACES tone mapping.
 */

import type { ThemeId } from './themes';

const VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP;   // t (0..1), s (-1..1 across), h (-1..1 through), ring
layout(location = 1) in float aEdge;
uniform mat4 uProj, uView, uModel;
uniform float uTime, uLive;
out vec3 vWorld, vNormal, vTangent, vObj, vNObj;
out vec2 vST;
out float vEdge, vH;
flat out int vRing;

const float TAU = 6.28318530718;
const float A = 1.0, B = 0.56, W = 0.13, T = 0.016;

vec3 perm(vec3 v, float r) { return r < 0.5 ? v : (r < 1.5 ? v.zxy : v.yzx); }

vec3 surf(float t, float s, float h, float r) {
  float u = t * TAU;
  float ph = r * 2.0944;
  float tm = uTime * uLive;
  float br = 1.0 + 0.022 * uLive * sin(3.0 * u + tm * 0.55 + ph);
  vec3 c = vec3(A * cos(u) * br, B * sin(u) * br, 0.03 * uLive * sin(2.0 * u - tm * 0.42 + ph));
  vec3 N = normalize(vec3(B * cos(u), A * sin(u), 0.0));
  vec3 Bn = vec3(0.0, 0.0, 1.0);
  // One full twist per loop, plus a slow fold that travels along the ribbon.
  float th = ph * 0.5 + u + 0.42 * sin(2.0 * u + tm * 0.33 + ph) * (0.6 + 0.4 * uLive);
  vec3 d = cos(th) * N + sin(th) * Bn;
  vec3 n = -sin(th) * N + cos(th) * Bn;
  return perm(c + s * W * d + h * T * n, r);
}

void main() {
  float t = aP.x, s = aP.y, h = aP.z, r = aP.w;
  vec3 p = surf(t, s, h, r);
  float e = 0.0012;
  vec3 dt = surf(t + e, s, h, r) - surf(t - e, s, h, r);
  vec3 dx = aEdge > 0.5
    ? surf(t, s, h + 0.05, r) - surf(t, s, h - 0.05, r)
    : surf(t, s + 0.05, h, r) - surf(t, s - 0.05, h, r);
  vec3 n = normalize(cross(dt, dx));
  if (dot(n, p - surf(t, 0.0, 0.0, r)) < 0.0) n = -n;

  vec4 w = uModel * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(uModel) * n);
  vTangent = normalize(mat3(uModel) * dt);
  vObj = p;
  vNObj = n;
  vST = vec2(t, s);
  vEdge = aEdge;
  vH = h;
  vRing = int(r + 0.5);
  gl_Position = uProj * uView * w;
}`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec3 vWorld, vNormal, vTangent, vObj, vNObj;
in vec2 vST;
in float vEdge, vH;
flat in int vRing;
uniform vec3 uCam, uKey, uEnvTint, uKeyCol, uRimCol;
uniform float uEnvLevel, uExposure, uRose, uGotham, uSpider;
out vec4 outColor;

const float PI = 3.14159265;
const float A = 1.0, B = 0.56;

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float vnoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }

// Studio: a large overhead softbox, a narrow strip on the right, a soft horizon,
// all on walls tinted by the page colour so the metal belongs to the page.
vec3 env(vec3 R, float rough) {
  vec3 base = uEnvTint * uEnvLevel;
  vec3 col = mix(base * 0.1, base, smoothstep(-0.55, 0.6, R.y));
  // Black flags either side give the metal its edges, as in product photography.
  float soft = 1.0 + rough * 2.0;
  col *= 1.0 - 0.8 * exp(-pow((R.x + 0.78) * 2.6 / soft, 2.0)) * smoothstep(-0.2, 0.5, -R.z + 0.2);
  col *= 1.0 - 0.6 * exp(-pow((R.x - 0.55) * 3.0 / soft, 2.0)) * smoothstep(0.1, -0.4, R.y);
  float w = mix(0.05, 0.3, rough);
  float k = smoothstep(1.0 - w * 1.6, 1.0 - w * 0.25, dot(R, normalize(vec3(-0.45, 0.82, 0.38))));
  col += mix(vec3(1.0, 0.94, 0.85), uKeyCol, max(max(uRose, uGotham), uSpider)) * 2.0 * k;
  vec3 Rs = normalize(vec3(R.x, R.y * 0.3, R.z));
  float k2 = smoothstep(0.84 - rough * 0.35, 0.985, dot(Rs, normalize(vec3(0.92, 0.0, 0.4))));
  col += mix(vec3(0.93, 0.94, 0.95), uRimCol, max(max(uRose, uGotham), uSpider)) * 0.7 * k2;
  col += vec3(1.0, 0.92, 0.82) * 0.16 * exp(-pow((R.y + 0.05) * 5.0, 2.0));
  return col;
}

float Dan(vec3 H, vec3 N, vec3 Tn, vec3 Bn, float at, float ab) {
  float x = dot(Tn, H) / at, y = dot(Bn, H) / ab, z = dot(N, H);
  float d = x * x + y * y + z * z;
  return 1.0 / (PI * at * ab * d * d);
}

vec3 light(vec3 N, vec3 V, vec3 L, vec3 Tn, vec3 Bn, vec3 f0, float rough, vec3 c) {
  float nl = max(dot(N, L), 0.0);
  if (nl <= 0.0) return vec3(0.0);
  float nv = max(dot(N, V), 1e-3);
  vec3 H = normalize(L + V);
  float a = rough * rough;
  float D = Dan(H, N, Tn, Bn, max(a * 0.75, 0.07), max(a * 1.6, 0.12));
  float k = a * 0.5;
  float G = (nl / (nl * (1.0 - k) + k)) * (nv / (nv * (1.0 - k) + k));
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  return D * G * F / (4.0 * nv) * c;
}

// Distance from a point to ring r's centre line (nearest point approximated by angle).
float ringDist(vec3 p, int r) {
  vec3 q = r == 0 ? p : (r == 1 ? p.yzx : p.zxy);
  float u = atan(q.y / B, q.x / A);
  return length(q - vec3(A * cos(u), B * sin(u), 0.0));
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCam - vWorld);
  if (dot(N, V) < 0.0) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 Tn = normalize(vTangent - N * dot(vTangent, N));
  vec3 Bn = cross(N, Tn);

  // Materials: champagne, brushed titanium, satin aluminium. One ribbon carries a
  // muted olive anodised inner face; all three are edged in oxidised copper.
  vec3 f0; float rough;
  bool inner = vH < 0.0 && vEdge < 0.5;
  if (vEdge > 0.5) {
    float ox = smoothstep(0.55, 0.85, vnoise(vST.x * 26.0 + float(vRing) * 7.3));
    f0 = mix(vec3(0.80, 0.50, 0.37), vec3(0.42, 0.52, 0.44), ox * 0.7);
    // Rose Riot: hot-pink anodised edges, bruising to berry where the copper oxidised.
    f0 = mix(f0, mix(vec3(0.98, 0.36, 0.62), vec3(0.42, 0.06, 0.2), ox * 0.8), uRose);
    rough = 0.42 + ox * 0.2;
  } else if (vRing == 0) {
    // Champagne; in Rose Riot a pinker champagne with a deep berry inner face.
    f0 = inner ? mix(vec3(0.4, 0.43, 0.32), vec3(0.36, 0.05, 0.17), uRose)
               : mix(vec3(0.82, 0.65, 0.4), vec3(0.9, 0.7, 0.6), uRose);
    rough = inner ? 0.46 : 0.3;
  } else if (vRing == 1) {
    // Titanium; in Rose Riot darkened to a smoked charcoal for the deep shadows.
    f0 = mix(vec3(0.54, 0.5, 0.45), vec3(0.3, 0.26, 0.28), uRose) * (inner ? 0.86 : 1.0);
    rough = 0.34;
  } else {
    f0 = mix(vec3(0.76, 0.73, 0.68), vec3(0.84, 0.74, 0.74), uRose) * (inner ? 0.88 : 1.0);
    rough = 0.4;
  }

  // Gotham Noir: gunmetal and blackened steel, edged in gold; one inner face
  // carries a deep oxblood anodising, the only red on the object.
  if (uGotham > 0.5) {
    if (vEdge > 0.5) { f0 = vec3(1.0, 0.77, 0.33); rough = 0.3; }
    else if (vRing == 0) { f0 = inner ? vec3(0.22, 0.09, 0.1) : vec3(0.5, 0.51, 0.55); rough = inner ? 0.42 : 0.26; }
    else if (vRing == 1) { f0 = vec3(0.26, 0.27, 0.3) * (inner ? 0.86 : 1.0); rough = 0.3; }
    else { f0 = vec3(0.6, 0.61, 0.64) * (inner ? 0.88 : 1.0); rough = 0.36; }
  }

  // Spider-Verse: candy-red lacquered metal, a deep navy titanium and polished
  // silver, edged in electric blue.
  if (uSpider > 0.5) {
    if (vEdge > 0.5) { f0 = vec3(0.3, 0.6, 1.0); rough = 0.28; }
    else if (vRing == 0) { f0 = inner ? vec3(0.12, 0.16, 0.45) : vec3(0.95, 0.18, 0.24); rough = inner ? 0.4 : 0.24; }
    else if (vRing == 1) { f0 = vec3(0.16, 0.2, 0.42) * (inner ? 0.86 : 1.0); rough = 0.3; }
    else { f0 = vec3(0.8, 0.82, 0.88) * (inner ? 0.88 : 1.0); rough = 0.3; }
  }

  // Brushing: fine lines along the ribbon, varying across its width.
  float g = vEdge > 0.5 ? 0.5 : hash(floor((vST.y * 0.5 + 0.5) * 70.0) + float(vRing) * 31.0 + (inner ? 97.0 : 0.0));
  rough = clamp(rough * (0.92 + 0.16 * g), 0.08, 1.0);
  float streak = 0.97 + 0.05 * g;

  // Contact occlusion from the other two ribbons, and the crowded centre.
  float ao = 1.0;
  for (int j = 0; j < 3; j++) {
    if (j == vRing) continue;
    float d = ringDist(vObj, j);
    ao *= 1.0 - 0.5 * exp(-d * d / 0.05);
  }
  ao *= mix(0.68, 1.0, smoothstep(-0.85, 0.4, dot(normalize(vNObj), normalize(vObj + 1e-4))));

  vec3 R = reflect(-V, N);
  float nv = max(dot(N, V), 1e-3);
  vec3 Fr = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  vec3 col = env(R, rough) * Fr * streak * ao;
  col += light(N, V, normalize(uKey), Tn, Bn, f0, rough, mix(vec3(1.0, 0.95, 0.88), uKeyCol, max(max(uRose, uGotham), uSpider)) * 3.4) * streak * mix(0.55, 1.0, ao);
  col += light(N, V, normalize(vec3(0.85, -0.1, 0.6)), Tn, Bn, f0, rough, mix(vec3(0.86, 0.88, 0.9), uRimCol, max(max(uRose, uGotham), uSpider)) * 0.9) * ao;
  col += light(N, V, normalize(vec3(-0.2, 0.55, -0.85)), Tn, Bn, f0, rough, vec3(1.0, 0.93, 0.84) * 1.8) * ao;
  col += f0 * 0.035 * ao;

  col = aces(col * uExposure);
  outColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

type Mat = Float32Array;

function perspective(fovy: number, aspect: number, near: number, far: number): Mat {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

function mul(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}

function rotX(a: number): Mat {
  const c = Math.cos(a), s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}
function rotY(a: number): Mat {
  const c = Math.cos(a), s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}
function rotZ(a: number): Mat {
  const c = Math.cos(a), s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}
function scale(k: number): Mat {
  return new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]);
}

/** Vertices for three ribbons: front and back faces plus both edges, as triangle strips joined by indices. */
function buildMesh(seg: number) {
  const verts: number[] = [];
  const edge: number[] = [];
  const idx: number[] = [];
  const grid = (ring: number, cols: [number, number][], isEdge: number) => {
    const base = verts.length / 4;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      for (const [s, h] of cols) {
        verts.push(t, s, h, ring);
        edge.push(isEdge);
      }
    }
    const n = cols.length;
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j;
        idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
  };
  const across = (h: number): [number, number][] => [-1, -0.5, 0, 0.5, 1].map((s) => [s, h]);
  for (let r = 0; r < 3; r++) {
    grid(r, across(1), 0);
    grid(r, across(-1), 0);
    grid(r, [[1, -1], [1, 1]], 1);
    grid(r, [[-1, -1], [-1, 1]], 1);
  }
  return { verts: new Float32Array(verts), edge: new Float32Array(edge), idx: new Uint32Array(idx) };
}

// Statuses are checked only once compilation has finished (see createSculpture):
// asking straight away makes the main thread wait for the GPU driver.
function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return sh;
}

export type Sculpture = {
  /** Continuous animation. */
  start(): void;
  stop(): void;
  /** One frame in the resting pose: used when motion is paused or reduced. */
  still(): void;
  /** Pointer position relative to the sculpture, each roughly -1..1, and closeness 0..1. */
  pointer(x: number, y: number, near: number): void;
  /** Pointer position within the canvas, each -1..1 (y up), or null when it has left. Used by scenes with hover. */
  aim?(nx: number | null, ny: number | null): void;
  /** Scroll progress through the hero, 0..1. */
  scroll(p: number): void;
  /** Draw the animation as it is at time t (seconds). For capturing frames. */
  seek?(t: number): void;
  theme(mode: SculptureTheme): void;
  resize(): void;
  destroy(): void;
};

export type SculptureTheme = ThemeId;

type Options = { theme: SculptureTheme; preserve?: boolean; onFirstFrame?: () => void; onLost?: () => void };

export function createSculpture(canvas: HTMLCanvasElement, opts: Options): Sculpture | null {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: !!opts.preserve,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  // Compile and link without waiting. With KHR_parallel_shader_compile the driver
  // works in the background and we check once per frame whether it has finished;
  // only then is anything drawn. The sculpture still fades in on its first frame,
  // exactly as before, but the page is never frozen while the GPU compiles.
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  const prog = gl.createProgram()!;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  let ready = false;
  let wantRun = false;

  const mesh = buildMesh(420);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const eb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, eb);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.edge, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

  const NAMES = {
    proj: 'uProj', view: 'uView', model: 'uModel', time: 'uTime', live: 'uLive',
    cam: 'uCam', key: 'uKey', tint: 'uEnvTint', level: 'uEnvLevel', exposure: 'uExposure',
    keyCol: 'uKeyCol', rimCol: 'uRimCol', rose: 'uRose', gotham: 'uGotham', spider: 'uSpider',
  } as const;
  type Uniforms = Record<keyof typeof NAMES, WebGLUniformLocation | null>;
  let U = {} as Uniforms;
  const CAM_Z = 5.3;

  let mode = opts.theme;
  const applyTheme = () => {
    // Walls take the page colour: bone by day, a lifted charcoal at night, blush
    // for Rose Riot, where the softbox warms to rose and the strip light turns pink.
    if (mode === 'dark') {
      gl.uniform3f(U.tint, 0.62, 0.58, 0.53);
      gl.uniform1f(U.level, 0.34);
      gl.uniform1f(U.exposure, 0.95);
    } else if (mode === 'spider') {
      // Night city: navy walls, a red key, a blue rim.
      gl.uniform3f(U.tint, 0.42, 0.46, 0.7);
      gl.uniform1f(U.level, 0.36);
      gl.uniform1f(U.exposure, 1.2);
    } else if (mode === 'gotham') {
      // A dark street: cold walls, a hard cool key and a gold rim from below.
      gl.uniform3f(U.tint, 0.5, 0.54, 0.62);
      gl.uniform1f(U.level, 0.4);
      gl.uniform1f(U.exposure, 1.3);
    } else if (mode === 'rose') {
      gl.uniform3f(U.tint, 0.95, 0.8, 0.87);
      gl.uniform1f(U.level, 0.46);
      gl.uniform1f(U.exposure, 0.8);
    } else {
      gl.uniform3f(U.tint, 0.88, 0.85, 0.8);
      gl.uniform1f(U.level, 0.5);
      gl.uniform1f(U.exposure, 0.78);
    }
    const rose = mode === 'rose';
    gl.uniform1f(U.rose, rose ? 1 : 0);
    // Only read by the shader in Rose Riot and Gotham Noir; Gallery and Dark keep their own lights.
    gl.uniform1f(U.gotham, mode === 'gotham' ? 1 : 0);
    gl.uniform1f(U.spider, mode === 'spider' ? 1 : 0);
    if (mode === 'spider') {
      gl.uniform3f(U.keyCol, 1.0, 0.78, 0.8);
      gl.uniform3f(U.rimCol, 0.35, 0.62, 1.0);
    } else if (mode === 'gotham') {
      gl.uniform3f(U.keyCol, 0.86, 0.91, 1.0);
      gl.uniform3f(U.rimCol, 1.0, 0.78, 0.38);
    } else {
      gl.uniform3f(U.keyCol, 1.0, 0.9, 0.92);
      gl.uniform3f(U.rimCol, 1.0, 0.46, 0.72);
    }
  };
  // Springs give natural acceleration and settling; nothing snaps.
  const state = { px: 0, py: 0, near: 0, sp: 0 };
  const target = { px: 0, py: 0, near: 0, sp: 0 };
  const vel = { px: 0, py: 0, near: 0, sp: 0 };
  let time = 0;
  let speed = 0; // eases in from rest so rotation accelerates rather than starts
  let raf = 0;
  let last = 0;
  let running = false;
  let first = true;
  let disposed = false;

  const resize = () => {
    if (!ready) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniformMatrix4fv(U.proj, false, perspective((27 * Math.PI) / 180, w / h, 0.1, 20));
  };

  const draw = (live: boolean) => {
    if (!ready) return;
    const sp = live ? state.sp : 0;
    const px = live ? state.px : 0;
    const py = live ? state.py : 0;
    const t = live ? time : 0;
    const yaw = 0.62 + t * 0.11 + px * 0.34 + sp * 1.1;
    const pitch = -0.5 + 0.1 * Math.sin(t * 0.21) + py * 0.24 + sp * 0.55;
    const roll = 0.18 + 0.07 * Math.sin(t * 0.17 + 1.3);
    const k = 1 + (live ? state.near : 0) * 0.025;
    gl.uniformMatrix4fv(U.model, false, mul(rotX(pitch), mul(rotY(yaw), mul(rotZ(roll), scale(k)))));
    gl.uniform1f(U.time, t);
    gl.uniform1f(U.live, live ? speed : 0);
    // The key light swings a little as the page scrolls.
    const az = -0.75 + sp * 1.4;
    gl.uniform3f(U.key, Math.sin(az) * 0.8, 0.75, Math.cos(az) * 0.8);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);
    if (first) {
      first = false;
      opts.onFirstFrame?.();
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
    if (last && now - last < 14) return; // cap near 60 fps on high-refresh screens
    last = now;
    speed += (1 - speed) * Math.min(dt * 0.8, 1);
    time += dt * speed;
    for (const key of ['px', 'py', 'near', 'sp'] as const) {
      // Critically damped spring towards the target.
      const stiffness = key === 'sp' ? 40 : 14;
      const damping = 2 * Math.sqrt(stiffness);
      vel[key] += (stiffness * (target[key] - state[key]) - damping * vel[key]) * dt;
      state[key] += vel[key] * dt;
    }
    draw(true);
  };

  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    running = false;
    opts.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  // Runs once the program has finished linking: check it, then set everything up
  // and do whatever was asked for in the meantime (a still frame or the animation).
  let poll = 0;
  const setup = () => {
    if (disposed) return;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog) || 'link';
      console.warn('Sculpture unavailable:', log);
      opts.onLost?.();
      return;
    }
    gl.useProgram(prog);
    U = Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, gl.getUniformLocation(prog, n)])) as Uniforms;
    gl.uniformMatrix4fv(U.view, false, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -CAM_Z, 1]));
    gl.uniform3f(U.cam, 0, 0, CAM_Z);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    ready = true;
    applyTheme();
    resize();
    if (wantRun) {
      wantRun = false;
      api.start();
    } else draw(false);
  };
  const waitForLink = () => {
    poll = 0;
    if (disposed) return;
    if (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
      poll = requestAnimationFrame(waitForLink);
      return;
    }
    setup();
  };
  // Without the extension there is nothing to wait for asynchronously; give the
  // page one frame first, as before, then link status is read once.
  poll = requestAnimationFrame(waitForLink);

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
      cancelAnimationFrame(raf);
    },
    still() {
      if (disposed) return;
      wantRun = false;
      this.stop();
      time = 0;
      speed = 0;
      for (const key of ['px', 'py', 'near', 'sp'] as const) state[key] = vel[key] = 0;
      draw(false);
    },
    pointer(x, y, near) {
      target.px = Math.max(-1, Math.min(1, x));
      target.py = Math.max(-1, Math.min(1, y));
      target.near = near;
    },
    scroll(p) {
      target.sp = Math.max(0, Math.min(1, p));
    },
    theme(m) {
      mode = m;
      if (!ready) return;
      applyTheme();
      if (!running) draw(false);
    },
    resize() {
      resize();
      if (!running) draw(false);
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(poll);
      this.stop();
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.deleteBuffer(vb);
      gl.deleteBuffer(eb);
      gl.deleteBuffer(ib);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
  return api;
}
