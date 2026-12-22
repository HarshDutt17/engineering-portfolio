/**
 * Render a theme's resting frame to its poster images (shown before WebGL loads,
 * and in place of it on phones).
 *
 *   npm run poster -- --theme light --name counterpoise
 *   (--quality 60 for a busy drawing; --view 1000x1100 for another layout; --sizes 1700)
 */

import sharp from 'sharp';
import { args, launch, open, sceneReady } from './lib.mjs';

const { theme, name, quality = 84, view = '1700x1000', sizes = '520,1040' } = args();
if (!theme || !name) throw new Error('usage: npm run poster -- --theme <id> --name <file-name>');

const browser = await launch();
const { page } = await open(browser, { theme, view, dsf: 2 });
if (!(await sceneReady(page))) throw new Error('no live scene');
const url = await page.evaluate(() => {
  window.__sculpture.stop();
  window.__sculpture.still();
  return document.querySelector('[data-sculpture] canvas').toDataURL('image/png');
});
await browser.close();

const png = Buffer.from(url.split(',')[1], 'base64');
for (const size of sizes.split(',').map(Number)) {
  const file = `public/images/sculpture/${name}-${size}.webp`;
  const info = await sharp(png).resize(size).webp({ quality: +quality, alphaQuality: +quality, effort: 6 }).toFile(file);
  console.log(file, `${Math.round(info.size / 1024)} KB`);
}
