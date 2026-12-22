// Render Dark's environment at six places, in portrait, for devices without the
// live scene (components/Environment.module.css). Run after changing the formations.
//   npm run -s stills
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { launch, open, sceneReady } from './lib.mjs';

const DIR = 'public/images/environment';
// Element, and how far down it.
const PLACES = {
  crown: ['body', 0],
  terraces: ['#ledger', -0.1],
  bay: ['#work', 0.02],
  oncall: ['#on-call', 0.02],
  wall: ['#about', 0.03],
  whole: ['#contact', 1],
};

mkdirSync(DIR, { recursive: true });
const browser = await launch({ gpu: true });
const { page } = await open(browser, { theme: 'dark', view: '1000x1700' });
await sceneReady(page);
// Leave out what is fitted to this width's text: on a phone it would hold nothing.
await page.evaluate(() => {
  const l = window.__layout;
  window.__sculpture.rebuild({ ...l, mounts: l.mounts.filter((m) => !['plaque', 'sill', 'slab', 'loop'].includes(m.kind)) });
});
for (const [name, place] of Object.entries(PLACES)) {
  await page.evaluate(([selector, down]) => {
    const n = document.querySelector(selector);
    const y = selector === 'body' ? 0 : n.getBoundingClientRect().top + scrollY + n.getBoundingClientRect().height * down - innerHeight * 0.2;
    window.scrollTo({ top: y, behavior: 'instant' });
  }, place);
  await page.waitForTimeout(700);
  const url = await page.evaluate(() => {
    window.__sculpture.still();
    return document.querySelector('[data-environment] canvas').toDataURL('image/png');
  });
  const file = `${DIR}/${name}.webp`;
  await sharp(Buffer.from(url.split(',')[1], 'base64')).resize({ width: 900 }).webp({ quality: 74 }).toFile(file);
  console.log(file, Math.round(statSync(file).size / 1024), 'KB');
}
await browser.close();
