// Does Dark's structure stay locked to the text while scrolling, and how fast is it?
// Uses the machine's real GPU (not the software renderer the other scripts use).
//   npm run -s scroll
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { CHROME, ensure, open, OUT, sceneReady } from './lib.mjs';

const browser = await chromium.launch({ executablePath: CHROME, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
const errors = [];
const { page } = await open(browser, { theme: 'dark', errors });
await sceneReady(page);
console.log('GPU', await page.evaluate(() => {
  const g = document.createElement('canvas').getContext('webgl2');
  return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
}));

// Lock: freeze rendering, scroll on, and compare where the same plate now appears.
await page.evaluate(() => {
  const r = document.querySelector('[data-mount=relief]').getBoundingClientRect();
  window.scrollTo({ top: r.top + scrollY - 160, behavior: 'instant' });
});
await page.waitForTimeout(1500);
await page.evaluate(() => { window.__sculpture.stop(); window.__sculpture.still(); });
await page.waitForTimeout(400);
const STEP = 90;
const a = await page.screenshot({ path: ensure(`${OUT}/lock-a.png`) });
await page.evaluate((s) => window.scrollBy({ top: s, behavior: 'instant' }), STEP);
await page.waitForTimeout(400);
const b = await page.screenshot({ path: `${OUT}/lock-b.png` });
// Row-by-row edges, so a change in overall brightness doesn't count; then the
// vertical shift that fits best. 0 means the plates moved exactly as the text did.
const edges = async (img, top) => {
  const raw = await sharp(img).extract({ left: 60, top, width: 1200, height: 400 }).greyscale().raw().toBuffer();
  return Float32Array.from({ length: 1200 * 399 }, (_, i) => raw[i + 1200] - raw[i]);
};
const before = await edges(a, 250 + STEP);
let best = [Infinity, 0];
for (let s = -40; s <= 40; s++) {
  const after = await edges(b, 250 + s);
  let d = 0;
  for (let i = 0; i < before.length; i += 3) d += Math.abs(before[i] - after[i]);
  if (d < best[0]) best = [d, s];
}
console.log(`${best[1] === 0 ? 'PASS' : 'FAIL'}  structure stays locked to the text while no frame is drawn (slip ${best[1]} px)`);

// Speed: wheel down the whole page and time every frame.
await page.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); window.__sculpture.start(); });
await page.waitForTimeout(1500);
await page.evaluate(() => {
  window.__t = [];
  const f = (n) => { window.__t.push(n); window.__r = requestAnimationFrame(f); };
  requestAnimationFrame(f);
});
await page.mouse.move(700, 450);
for (let i = 0; i < 150; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(45); }
const t = await page.evaluate(() => window.__t.slice(1).map((x, i) => x - window.__t[i]).sort((x, y) => x - y));
const at = (f) => t[Math.floor(t.length * f)].toFixed(1);
console.log(`frames ${t.length}: median ${at(0.5)} ms, 95% ${at(0.95)} ms, 99% ${at(0.99)} ms, worst ${t.at(-1).toFixed(0)} ms, over 25 ms: ${t.filter((x) => x > 25).length}`);
for (const e of new Set(errors)) console.log('ERROR', e);
await browser.close();
