/** Procedural textures shared by the hero scenes: seeded, so a surface looks the same on every visit. */

import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

/** Tiny seeded generator so the brushing is the same on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Brushed metal: long horizontal streaks of varying length and strength over a
 * slow mottling, a few faint scratches. Used as the roughness map (streaks catch
 * the light differently) and as a bump map (so highlights shimmer along the grain).
 */
export function brushedTexture(): CanvasTexture {
  const W = 1024;
  const H = 1024;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const r = rng(1729);
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, W, H);

  // Slow mottling: where the finish is a little more or less worked.
  for (let i = 0; i < 46; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = 120 + r() * 300;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const v = r() < 0.5 ? 255 : 40;
    gr.addColorStop(0, `rgba(${v},${v},${v},0.07)`);
    gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // The grain itself.
  for (let i = 0; i < 9000; i++) {
    const y = r() * H;
    const x = r() * W;
    const len = 60 + r() * r() * 700;
    const v = Math.round(60 + r() * 195);
    g.strokeStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.16})`;
    g.lineWidth = r() < 0.85 ? 1 : 2;
    for (const o of [0, -W, W]) {
      g.beginPath();
      g.moveTo(x + o, y);
      g.lineTo(x + o + len, y + (r() - 0.5) * 1.2);
      g.stroke();
    }
  }

  // A very few long, faint scratches at slight angles.
  for (let i = 0; i < 26; i++) {
    const y = r() * H;
    const x = r() * W;
    g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.09})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 200 + r() * 600, y + (r() - 0.5) * 40);
    g.stroke();
  }

  const tex = new CanvasTexture(cv);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Board-formed concrete, as a height map: fine grain, soft clouding, a few pour lines and pores. */
export function concreteTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const random = rng(53);
  g.fillStyle = '#b4b4b4';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    const x = random() * size;
    const y = random() * size;
    const r = 30 + random() * 90;
    const v = random() > 0.5 ? 255 : 60;
    // Drawn at every wrap, so the tile has no seam.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const cloud = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        cloud.addColorStop(0, `rgba(${v},${v},${v},0.1)`);
        cloud.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = cloud;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
  for (let i = 0; i < 9000; i++) {
    const v = 120 + random() * 110;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(random() * size, random() * size, 1.2, 1.2);
  }
  g.fillStyle = 'rgba(60,60,60,0.5)';
  for (let y = 0; y < size; y += size / 4) g.fillRect(0, y, size, 1.5);
  for (let i = 0; i < 70; i++) {
    g.beginPath();
    g.arc(random() * size, random() * size, 0.6 + random() * 1.3, 0, 7);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
