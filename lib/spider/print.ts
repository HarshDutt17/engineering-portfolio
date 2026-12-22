/**
 * How the city is printed. The scene is drawn once into two plates (flat colour + light,
 * and identity + distance); `print` then puts them on paper: ink lines where identities
 * meet, halftone where light falls off, colour a hair off-register from the line, and
 * comic panels that look onto the same city in another dimension's inks.
 */

/** Screen coordinates used by the print pass: the 1440 by 931 drawing, origin on the axis. */
export const plateVertex = /* glsl */ `
  in vec2 aWall; in vec3 aColor; in vec2 aInfo; in vec2 aId;
  out vec2 vWall; out vec3 vAt; out float vFar;
  flat out vec3 vColor; flat out vec2 vInfo; flat out vec2 vId; flat out vec3 vN;
  void main() {
    vWall = aWall; vColor = aColor; vInfo = aInfo; vId = aId; vN = normal; vAt = position;
    vec4 p = viewMatrix * vec4(position, 1.0);
    vFar = -p.z;
    gl_Position = projectionMatrix * p;
  }`;

const OUT = /* glsl */ `
  layout(location = 0) out vec4 oColor; // flat colour, light
  layout(location = 1) out vec4 oPlate; // identity, distance`;

export const plateFragment = /* glsl */ `
  ${OUT}
  in vec2 vWall; in vec3 vAt; in float vFar;
  flat in vec3 vColor; flat in vec2 vInfo; flat in vec2 vId; flat in vec3 vN;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  // Coverage of a slot of half-width h centred on each cell, softened by the pixel.
  float slot(float x, float h, float px) { return 1.0 - smoothstep(h - px, h + px, abs(fract(x) - 0.5)); }
  void main() {
    // Lit from the disc behind the city: walls that face the avenue catch it.
    vec3 sun = normalize(vec3(0.0, 13.0, -34.0) - vAt);
    float light = 0.13 + 0.78 * max(dot(vN, sun), 0.0) + 0.42 * max(dot(vN, normalize(vec3(-0.75, 0.35, 0.55))), 0.0);
    // It drains away towards the street.
    light *= mix(0.45, 1.0, smoothstep(-1.0, 5.0, vAt.y + (vFar < 9.0 ? 5.0 : 0.0)));
    vec3 c = vColor;
    float skin = floor(vInfo.x + 0.5), cell = vFar > 24.0 ? 0.34 : vFar > 10.0 ? 0.42 : 0.4;
    if (skin >= 1.0 && skin <= 3.0) {
      vec2 g = vWall / vec2(cell, cell * 1.5);
      g.x += 0.5;
      g.y -= 0.5;
      vec2 px = max(fwidth(g) * 0.7, 1e-4);
      float w = skin == 1.0 ? slot(g.x, 0.25, px.x) * slot(g.y, 0.29, px.y)
              : skin == 2.0 ? slot(g.x, 0.24, px.x) * (0.55 + 0.45 * slot(g.y, 0.36, px.y))
              : slot(g.y, 0.25, px.y);
      // Too small to draw: settle to a flat tone instead of shimmering.
      w = mix(w, 0.35, smoothstep(0.35, 0.9, max(px.x, px.y)));
      vec2 room = floor(g) + 80.0 + floor(vId * 97.0) * 3.0;
      float r = hash(room);
      // No lamps in the nearest blocks: they stand behind the words.
      float on = step(r, 0.075) * step(max(px.x, px.y), 0.6) * step(14.5, vFar);
      c = mix(c, c * 0.24 + vec3(0.01, 0.012, 0.05), w * (1.0 - on));
      c = mix(c, r < 0.02 ? vec3(0.91, 0.14, 0.23) : vec3(0.95, 0.92, 0.87), w * on);
      light = mix(light, 0.95, w * on);
    }
    if (skin == 4.0) {
      vec2 b = vWall / vec2(0.34, 0.12);
      b.x += 0.5 * mod(floor(b.y), 2.0);
      vec2 px = fwidth(b);
      float gap = max(1.0 - smoothstep(0.03, 0.03 + px.x * 1.5, fract(b.x)), 1.0 - smoothstep(0.09, 0.09 + px.y * 1.5, fract(b.y)));
      float some = step(0.62, hash(floor(b) + 9.0));
      c = mix(c, c * 0.35, gap);
      light = 0.1 + 0.16 * some * (1.0 - gap);
    }
    if (skin == 5.0) light = 1.0;
    oColor = vec4(c, clamp(light, 0.0, 1.0));
    oPlate = vec4(vId, sqrt(min(vFar, 64.0) / 64.0), 1.0);
  }`;

export const webVertex = /* glsl */ `
  in vec4 aFrom; in vec4 aTo; in vec4 aRun; in vec2 aHang;
  uniform float uTime, uGust, uPixel;
  uniform vec2 uSize;
  out float vFar, vSide, vHalf;
  vec4 at(float t) {
    float bow = 4.0 * t * (1.0 - t);
    vec3 p = mix(aFrom.xyz, aTo.xyz, t);
    p.y -= aHang.x * bow;
    float give = mix(aFrom.w, aTo.w, t) + aHang.y * bow;
    float s = sin(uTime * 0.9 + aRun.w * 5.0) * 0.6 + sin(uTime * 1.7 + aRun.w * 9.0) * 0.25;
    p += give * vec3(0.05 * s + 0.16 * uGust, 0.035 * s - 0.05 * abs(uGust), 0.0);
    vec4 v = viewMatrix * vec4(p, 1.0);
    vFar = -v.z;
    return projectionMatrix * v;
  }
  void main() {
    float t = aRun.x;
    vec4 a = at(max(t - 0.02, 0.0)), b = at(min(t + 0.02, 1.0)), p = at(t);
    vec2 dir = normalize((b.xy / b.w - a.xy / a.w) * uSize + 1e-5);
    // Room either side of the thread for its ink and a soft edge.
    vHalf = aRun.z * uPixel * 0.62;
    vSide = aRun.y * (vHalf + 1.1 * uPixel + 1.0);
    p.xy += vec2(-dir.y, dir.x) * vSide * 2.0 / uSize * p.w;
    gl_Position = p;
  }`;

/** Drawn over the print: off-white thread in a thin case of ink, hidden behind what is nearer. */
export const webFragment = /* glsl */ `
  in float vFar, vSide, vHalf;
  uniform sampler2D tPlate;
  uniform vec2 uSize;
  uniform float uPixel;
  out vec4 oFrag;
  void main() {
    vec4 plate = texture(tPlate, gl_FragCoord.xy / uSize);
    if (plate.a > 0.5 && plate.b * plate.b * 64.0 < vFar - 0.4) discard;
    float s = abs(vSide);
    float thread = 1.0 - smoothstep(vHalf - 0.6, vHalf + 0.6, s);
    float ink = 1.0 - smoothstep(vHalf + 0.9 * uPixel - 0.6, vHalf + 0.9 * uPixel + 0.6, s);
    oFrag = vec4(mix(vec3(0.018, 0.02, 0.055), vec3(0.945, 0.925, 0.882), thread), max(thread, ink * 0.8));
  }`;

export const PANELS = 3;

export const printVertex = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export const printFragment = /* glsl */ `
  in vec2 vUv;
  out vec4 oFrag;
  uniform sampler2D tColor, tPlate;
  uniform vec2 uSize;      // device pixels
  uniform float uScale;    // device pixels to one pixel of the drawing
  uniform vec2 uOrigin;    // where the axis meets the horizon, device pixels from the top left
  uniform vec2 uSun;       // the disc, in drawing pixels from there
  uniform float uTime, uGlitch;
  uniform vec2 uCorner[${PANELS * 4}];
  uniform vec3 uShift[${PANELS}];  // where a panel looks (x, y) and how close
  uniform float uInk[${PANELS}];
  uniform float uDepth[${PANELS}];

  const vec3 NIGHT = vec3(0.039, 0.047, 0.122), BLACK = vec3(0.018, 0.02, 0.055);
  const vec3 RED = vec3(0.91, 0.137, 0.227), BLUE = vec3(0.184, 0.455, 0.941), PAPER = vec3(0.945, 0.925, 0.882), PURPLE = vec3(0.416, 0.271, 0.81);

  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

  /** Dots on a screen turned to its own angle; k is how much of the area they cover. */
  float dots(vec2 p, float k, float size, float angle) {
    float s = sin(angle), c = cos(angle);
    vec2 g = mat2(c, -s, s, c) * p / size;
    float r = length(fract(g) - 0.5);
    float aa = 0.75 / (size * uScale);
    float full = sqrt(clamp(k, 0.0, 1.0)) * 0.76;
    return k <= 0.01 ? 0.0 : 1.0 - smoothstep(full - aa, full + aa, r);
  }

  vec2 toUv(vec2 q) { vec2 d = uOrigin + q * uScale; return vec2(d.x, uSize.y - d.y) / uSize; }

  /** Ink: how much of a small ring round this point belongs to something else. */
  float line(vec2 uv, vec2 id, float r) {
    float n = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5236 + 0.26;
      vec2 other = texture(tPlate, uv + vec2(cos(a), sin(a)) * r / uSize).rg;
      n += smoothstep(0.02, 0.06, distance(other, id));
    }
    return smoothstep(0.04, 0.34, n / 12.0);
  }

  vec3 sky(vec2 q, float ink) {
    vec2 d = q - uSun;
    float r = length(d);
    vec3 night = ink == 1.0 ? PAPER : ink == 2.0 ? RED * 0.86 : ink == 3.0 ? BLUE * 0.8 : NIGHT;
    vec3 glow = ink == 1.0 ? RED : ink == 2.0 ? BLACK : ink == 3.0 ? NIGHT : PURPLE;
    // The halo thins out in dots.
    float halo = smoothstep(560.0, 190.0, r) * 0.46;
    vec3 c = mix(night, mix(night, glow, 0.62), dots(q, halo, 9.0, 0.6));
    // The disc, its plates a little out of step.
    float edge = 1.0 / uScale;
    float disc = smoothstep(212.0 + edge, 212.0 - edge, r);
    float ghost = smoothstep(212.0 + edge, 212.0 - edge, length(d - vec2(7.0, -4.0)));
    vec3 face = ink == 1.0 ? RED : ink == 2.0 ? PAPER : ink == 3.0 ? PAPER : RED;
    vec3 under = ink == 0.0 ? BLUE : BLACK;
    c = mix(c, mix(c, under, 0.85), ghost);
    c = mix(c, face, disc);
    // Shaded from below, as if the city's own shadow climbed it.
    vec3 shade = ink == 0.0 ? vec3(0.36, 0.05, 0.2) : mix(face, BLACK, 0.7);
    c = mix(c, shade, disc * dots(q, smoothstep(-90.0, 215.0, d.y + d.x * 0.25), 8.0, 0.785));
    return c;
  }

  vec3 page(vec2 q, vec2 look, float ink) {
    vec2 uv = toUv(look);
    vec4 plate = texture(tPlate, uv);
    float far = plate.b * plate.b * 64.0;
    if (plate.a < 0.5) {
      vec3 c = sky(look, ink);
      float w = line(uv, vec2(0.0), 1.1 * uScale);
      return mix(c, BLACK, w * 0.9);
    }
    // Colour printed a hair off the line.
    vec4 flat_ = texture(tColor, uv + vec2(1.1, -0.7) * uScale / uSize);
    if (texture(tPlate, uv + vec2(1.1, -0.7) * uScale / uSize).a < 0.5) flat_ = texture(tColor, uv);
    vec3 hue = flat_.rgb;
    float light = flat_.a;
    float haze = smoothstep(9.0, 44.0, far);
    vec3 dark = mix(BLACK, mix(NIGHT, hue, 0.2), 0.25 + 0.6 * haze);
    if (ink == 1.0) { dark = BLUE * 0.55; hue = mix(PAPER, hue, step(0.3, hue.r - hue.b)); light = light * 1.25 + 0.12; }
    if (ink == 2.0) { dark = BLACK; hue = mix(PAPER, RED, step(0.4, hue.r - hue.b)); }
    if (ink == 3.0) { dark = PURPLE * 0.35; hue = mix(vec3(0.97, 0.3, 0.42), PAPER, step(0.75, hue.g)); light *= 1.3; }
    // Two flat tones, and dots between them.
    float k = smoothstep(0.16, 0.66, light);
    float size = far < 9.0 ? 6.5 : 5.0;
    vec3 c = mix(dark, hue, k > 0.93 ? 1.0 : dots(look, k, size, 0.785));
    float w = line(uv, plate.rg, mix(1.7, 0.85, smoothstep(6.0, 26.0, far)) * uScale);
    // Ink on light, and light scratched out of the dark.
    vec3 pen = mix(mix(dark, hue, 0.62), BLACK, smoothstep(0.14, 0.34, light));
    return mix(c, pen, w);
  }

  /** Signed distance to a convex panel (negative inside). */
  float panel(vec2 q, int n) {
    float d = -1e5;
    for (int i = 0; i < 4; i++) {
      vec2 a = uCorner[n * 4 + i], b = uCorner[n * 4 + (i + 1) % 4];
      vec2 e = normalize(b - a);
      d = max(d, dot(q - a, vec2(e.y, -e.x)));
    }
    return d;
  }

  void main() {
    vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;
    vec2 q = (px - uOrigin) / uScale;
    float aa = 0.7 / uScale;

    // Now and then the tower slips out of register, in a few clean bands, and settles.
    vec2 look = q;
    float band = floor((q.y + 700.0) / 34.0);
    float near = smoothstep(170.0, 60.0, abs(q.x));
    float slip = uGlitch * near * step(0.55, hash(band + floor(uTime))) * (hash(band * 3.1) - 0.5) * 46.0;
    look.x += slip;

    vec3 c = page(q, look, 0.0);
    float front = texture(tPlate, toUv(q)).b;
    front = texture(tPlate, toUv(q)).a < 0.5 ? 64.0 : front * front * 64.0;

    for (int n = 0; n < ${PANELS}; n++) {
      if (front < uDepth[n]) continue; // the foreground stands before the panels
      float d = panel(q, n);
      float shadow = panel(q - vec2(7.0, 8.0), n);
      c = mix(c, BLACK, 0.8 * (1.0 - smoothstep(-aa, aa, shadow)));
      if (d > 1.0) continue;
      vec2 mid = (uCorner[n * 4] + uCorner[n * 4 + 2]) * 0.5;
      vec2 inside = mid + (q - mid) / uShift[n].z + uShift[n].xy;
      vec3 other = page(q, inside, uInk[n]);
      c = mix(c, BLACK, 1.0 - smoothstep(-aa, aa, d));
      c = mix(c, PAPER, 1.0 - smoothstep(-aa, aa, d + 1.6));
      c = mix(c, BLACK, 1.0 - smoothstep(-aa, aa, d + 5.2));
      c = mix(c, other, 1.0 - smoothstep(-aa, aa, d + 6.6));
    }

    // Room for the words: behind the name and the statement the city keeps to the dark.
    float words = smoothstep(-165.0, -300.0, q.x);
    float roof = smoothstep(48.0, 66.0, q.y);
    float label = smoothstep(188.0, 206.0, q.x) * smoothstep(16.0, 34.0, q.y) * 0.86;
    float hush = max(max(words * 0.62, label), roof * 0.8);
    // And it sinks into the page at the top bar and the foot.
    hush = max(hush, smoothstep(-505.0, -580.0, q.y) * 0.88);
    hush = max(hush, smoothstep(uSize.y - 60.0 * uScale, uSize.y, px.y));
    c = mix(c, NIGHT, hush);
    oFrag = vec4(c, 1.0);
  }`;
