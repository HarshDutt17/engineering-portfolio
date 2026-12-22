/**
 * Render Spider-Verse's plates to the stills shown where there is no WebGL
 * (public/images/multiverse): once at a desktop size, once at a phone's (-m).
 *
 *   npm run plates                    (all)
 *   npm run plates -- --only vault    (names containing "vault")
 */

import sharp from 'sharp';
import { args, ensure, launch, open } from './lib.mjs';

const { only = '', quality = 58 } = args();
const browser = await launch({ gpu: true });

async function shoot(view, suffix, width) {
  // Motion off: every picture resolved. A phone-sized window, not a phone, so WebGL is on.
  const { page, context } = await open(browser, { theme: 'spider', view, dsf: 1.5, reducedMotion: 'reduce' });
  await page.waitForTimeout(2500);
  const names = await page.$$eval('[data-plate]', (els) => els.map((e) => e.dataset.still));
  for (const name of names.filter((n) => n.includes(only))) {
    await page.evaluate((n) => {
      const r = document.querySelector(`[data-still="${n}"]`).getBoundingClientRect();
      scrollTo({ top: scrollY + r.top + Math.min(0, (r.height - innerHeight) / 2), behavior: 'instant' });
    }, name);
    await page.waitForSelector(`[data-still="${name}"][data-state="ready"]`, { timeout: 15_000 });
    await page.waitForTimeout(250);
    const url = await page.evaluate((n) => document.querySelector(`[data-still="${n}"] canvas`).toDataURL(), name);
    const file = ensure(`public/images/multiverse/${name}${suffix}.webp`);
    const info = await sharp(Buffer.from(url.split(',')[1], 'base64'))
      .resize({ width: name.endsWith('-cover') ? Math.round(width / 2) : width, withoutEnlargement: true })
      .webp({ quality: +quality, effort: 6 })
      .toFile(file);
    console.log(file, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  }
  await context.close();
}

await Promise.all([shoot('1440x900', '', 1600), shoot('390x844', '-m', 780)]);
await browser.close();
