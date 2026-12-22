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
    vWall = aWall; vColor = aColor; vInfo = aInfo; vId = aId; vN = mat3(modelMatrix) * normal;
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vec4 p = viewMatrix * at;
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
  uniform vec3 uLight;     // where the light stands
  uniform vec3 uFall;      // the way down to the street
  uniform vec2 uDrain;     // where along it the light starts to fail, and where it has gone
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  // Coverage of a slot of half-width h centred on each cell, softened by the pixel.
  float slot(float x, float h, float px) { return 1.0 - smoothstep(h - px, h + px, abs(fract(x) - 0.5)); }
  void main() {
    // Lit from the disc behind the city: walls that face the avenue catch it.
    vec3 sun = normalize(uLight - vAt);
    float light = 0.13 + 0.78 * max(dot(vN, sun), 0.0) + 0.42 * max(dot(vN, normalize(vec3(-0.75, 0.35, 0.55))), 0.0);
    // It drains away towards the street.
    light *= mix(1.0, 0.42, smoothstep(uDrain.x, uDrain.y, dot(vAt, uFall) - (vFar < 9.0 && uFall.y < 0.0 ? 5.0 : 0.0)));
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
  uniform float uPixel, uSplit, uFade;
  out vec4 oFrag;
  void main() {
    if (uSplit > 0.0 && vFar > uSplit) discard;
    vec4 plate = texture(tPlate, gl_FragCoord.xy / uSize);
    if (plate.a > 0.5 && plate.b * plate.b * 64.0 < vFar - 0.4) discard;
    float s = abs(vSide);
    float thread = 1.0 - smoothstep(vHalf - 0.6, vHalf + 0.6, s);
    float ink = 1.0 - smoothstep(vHalf + 0.9 * uPixel - 0.6, vHalf + 0.9 * uPixel + 0.6, s);
    oFrag = vec4(mix(vec3(0.018, 0.02, 0.055), vec3(0.945, 0.925, 0.882), thread), max(thread, ink * 0.8) * uFade);
    oFrag.rgb *= oFrag.a;
  }`;

export const PANELS = 3;

export const printVertex = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** What every printed surface shares: inks, dots, line and sky. */
const PRINT = /* glsl */ `
  in vec2 vUv;
  out vec4 oFrag;
  uniform sampler2D tColor, tPlate;
  uniform vec2 uSize;      // device pixels
  uniform float uScale;    // device pixels to one pixel of the drawing
  uniform vec2 uOrigin;    // where the axis meets the horizon, device pixels from the top left
  uniform vec3 uSun;       // the disc, in drawing pixels from there, and its radius
  uniform float uTime;
  const vec3 NIGHT = vec3(0.063, 0.063, 0.078), BLACK = vec3(0.026, 0.026, 0.036);
  const vec3 RED = vec3(0.898, 0.169, 0.212), BLUE = vec3(0.157, 0.396, 0.847), PURPLE = vec3(0.333, 0.231, 0.529);
  const vec3 PAPER = vec3(0.945, 0.933, 0.91), GREY = vec3(0.522, 0.514, 0.541);

  /** One dimension's inks. 0 night, 1 paper, 2 red, 3 blue, 4 purple. */
  struct Inks { vec3 sky, glow, disc, shade, dark, cool, warm, light; };
  Inks inks(float n) {
    if (n == 1.0) return Inks(PAPER, GREY, RED, vec3(0.6, 0.08, 0.13), vec3(0.09, 0.15, 0.32), PAPER, RED, PAPER);
    if (n == 2.0) return Inks(RED, vec3(0.6, 0.07, 0.12), PAPER, GREY, NIGHT, PAPER, RED, PAPER);
    if (n == 3.0) return Inks(BLUE, vec3(0.08, 0.2, 0.5), PAPER, GREY, vec3(0.045, 0.085, 0.2), PAPER, RED, PAPER);
    if (n == 4.0) return Inks(PURPLE, vec3(0.17, 0.11, 0.3), RED, vec3(0.42, 0.07, 0.2), vec3(0.07, 0.055, 0.12), BLUE, RED, PAPER);
    return Inks(NIGHT, PURPLE, RED, vec3(0.36, 0.05, 0.14), NIGHT, BLUE, RED, PAPER);
  }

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
    Inks k = inks(ink);
    vec2 d = q - uSun.xy;
    float r = length(d), R = uSun.z;
    // The halo thins out in dots.
    float halo = smoothstep(R + 350.0, R - 20.0, r) * 0.46;
    vec3 c = mix(k.sky, mix(k.sky, k.glow, 0.7), dots(q, halo, 9.0, 0.6));
    if (R < 1.0) return k.sky;
    // The disc, its plates a little out of step.
    float edge = 1.0 / uScale;
    float disc = smoothstep(R + edge, R - edge, r);
    float ghost = smoothstep(R + edge, R - edge, length(d - vec2(7.0, -4.0)));
    c = mix(c, ink == 0.0 ? BLUE : BLACK, ghost * 0.85);
    c = mix(c, k.disc, disc);
    // Shaded from below, as if the city's own shadow climbed it.
    return mix(c, k.shade, disc * dots(q, smoothstep(-0.42 * R, R, d.y + d.x * 0.25), 8.0, 0.785));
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
    if (ink > 0.5) {
      // Another dimension: the same drawing, other inks.
      Inks k = inks(ink);
      float body = smoothstep(0.3, 0.42, max(hue.r, hue.b));
      vec3 lit = hue.r > 0.6 && hue.g > 0.6 ? k.light : hue.r > hue.b * 1.5 ? k.warm : k.cool;
      dark = mix(k.dark, k.sky, haze * 0.45);
      hue = mix(dark, mix(lit, k.sky, haze * 0.35), body);
      light = light * 1.25 + 0.05;
    }
    // Two flat tones, and dots between them.
    float k = smoothstep(0.16, 0.66, light);
    float size = far < 9.0 ? 6.5 : 5.0;
    vec3 c = mix(dark, hue, k > 0.93 ? 1.0 : dots(look, k, size, 0.785));
    float w = line(uv, plate.rg, mix(1.7, 0.85, smoothstep(6.0, 26.0, far)) * uScale);
    // Ink on light, and light scratched out of the dark.
    vec3 pen = mix(mix(dark, hue, 0.62), BLACK, smoothstep(0.14, 0.34, light));
    return mix(c, pen, w);
  }

`;

/** The hero: the city, its panels, and room for the words. */
export const printFragment = /* glsl */ `
  ${PRINT}
  uniform float uGlitch;
  uniform vec2 uCorner[${PANELS * 4}];
  uniform vec3 uShift[${PANELS}];  // where a panel looks (x, y) and how close
  uniform float uInk[${PANELS}];
  uniform float uDepth[${PANELS}];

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

/**
 * A plate anywhere else on the page. `uMode` 0 is one picture; 1 opens it like jaws, strip by
 * strip, on whatever lies behind; 2 draws its strips together from as many dimensions.
 * With `uSplit` only what stands nearer than that is printed, to go in front of type.
 */
export const plainFragment = /* glsl */ `
  ${PRINT}
  uniform float uInk, uMode, uSpread, uSplit, uStrip;
  uniform vec2 uHush; // how far down (drawing pixels) the picture sinks into the dark, and by how much

  float strips(float n) { float k = mod(n + 40.0, 5.0); return k == 0.0 ? 2.0 : k == 1.0 ? 1.0 : k == 2.0 ? 3.0 : k == 3.0 ? 4.0 : 0.0; }

  void main() {
    vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;
    vec2 q = (px - uOrigin) / uScale;
    float aa = 0.7 / uScale;
    if (uSplit > 0.0) {
      float near = 0.0;
      for (int i = 0; i < 5; i++) {
        vec2 o = i == 0 ? vec2(0.0) : vec2(i < 3 ? 0.6 : -0.6, i == 1 || i == 3 ? 0.6 : -0.6);
        vec4 p = texture(tPlate, vUv + o / uSize);
        near += p.a > 0.5 && p.b * p.b * 64.0 < uSplit ? 0.2 : 0.0;
      }
      if (near < 0.05) { oFrag = vec4(0.0); return; }
      oFrag = vec4(page(q, q, uInk) * near, near);
      return;
    }
    if (uMode < 0.5) {
      vec3 c = page(q, q, uInk);
      c = mix(c, inks(uInk).dark, smoothstep(uHush.x - 260.0, uHush.x, q.y) * uHush.y);
      oFrag = vec4(c, 1.0);
      return;
    }
    // Strips on a slant, each with inks of its own.
    float s = (q.x + q.y * 0.16) / uStrip;
    float n = floor(s);
    float side = min(fract(s), 1.0 - fract(s)) * uStrip;
    if (uMode < 1.5) {
      float mid = (hash(n + 3.0) - 0.5) * 90.0;
      float up = uSpread * (200.0 + 110.0 * hash(n + 9.0)), down = uSpread * (200.0 + 110.0 * hash(n + 5.0));
      float gap = min(q.y - (mid - up), (mid + down) - q.y); // positive inside the opening
      bool above = q.y < mid + (down - up) * 0.5;
      vec2 look = vec2(q.x, above ? q.y + up : q.y - down);
      vec3 c = page(q, look, strips(above ? n : n + 2.0));
      float ink = max(smoothstep(-5.0 - aa, -5.0 + aa, gap), 1.0 - smoothstep(2.0 - aa, 2.0 + aa, side));
      c = mix(c, BLACK, ink);
      float a = 1.0 - smoothstep(-aa, aa, gap) * step(0.001, uSpread);
      oFrag = vec4(c * a, a);
      return;
    }
    // Drawn together: the strips slide level while their own inks give way, dot by dot.
    float slide = (mod(n, 2.0) < 0.5 ? 1.0 : -1.0) * (90.0 + 130.0 * hash(n + 2.0)) * uSpread;
    vec2 look = q + vec2(0.0, slide);
    float own = smoothstep(0.02, 0.55, uSpread);
    vec3 c = page(q, look, 0.0);
    if (own > 0.0) c = mix(c, page(q, look, strips(n)), own > 0.97 ? 1.0 : dots(q, own, 14.0, 0.785));
    float gutter = 5.0 * smoothstep(0.0, 0.3, uSpread);
    c = mix(c, PAPER, (1.0 - smoothstep(gutter - aa, gutter + aa, side)) * step(0.01, uSpread));
    c = mix(c, BLACK, (smoothstep(gutter - aa, gutter + aa, side) - smoothstep(gutter + 2.5 - aa, gutter + 2.5 + aa, side)) * step(0.01, uSpread));
    c = mix(c, NIGHT, smoothstep(uHush.x - 260.0, uHush.x, q.y) * uHush.y);
    oFrag = vec4(c, 1.0);
  }`;
