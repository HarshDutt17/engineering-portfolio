/**
 * Screenshot the hero.
 *
 *   npm run shot -- --theme dark
 *   npm run shot -- --theme dark --times still,30,70 --clip sculpture --dsf 2
 *   npm run shot -- --theme light --view desktop,tablet,mobile --clip page
 *   npm run shot -- --theme dark --scroll 0,300,600 --clip page
 *
 * --times   animation times in seconds ("still" = resting frame)
 * --cursor  "x,y" viewport fractions to rest the pointer at, e.g. 0.8,0.3 (live scene)
 * Several shots are combined into one sheet. Prints the file path only, plus errors.
 */

import { args, launch, open, sceneReady, sheet, ensure, OUT } from './lib.mjs';

const a = args();
const theme = a.theme ?? 'light';
const views = String(a.view ?? 'desktop').split(',');
const times = String(a.times ?? 'still').split(',');
const scrolls = String(a.scroll ?? '0').split(',').map(Number);
const clip = a.clip ?? 'page';
const errors = [];
const files = [];
const browser = await launch();

for (const view of views) {
  const { page, context } = await open(browser, { theme, view, dsf: +(a.dsf ?? 1), errors });
  const live = await sceneReady(page);
  for (const scroll of scrolls) {
    await page.evaluate((y) => window.scrollTo(0, y), scroll);
    await page.waitForTimeout(scroll ? 2500 : 200);
    for (const t of times) {
      if (live && (a.cursor || scroll)) {
        const [x, y] = String(a.cursor ?? '0.02,0.5').split(',').map(Number);
        const v = page.viewportSize();
        await page.mouse.move(v.width * x, v.height * y, { steps: 6 });
        await page.waitForTimeout(3000);
      } else if (live) {
        await page.evaluate((t) => {
          const s = window.__sculpture;
          s.stop();
          if (t === 'still') s.still();
          else s.seek?.(+t);
        }, t);
        await page.waitForTimeout(500);
      }
      const file = ensure(`${OUT}/shot-${theme}-${view}-${t}-${scroll}.png`);
      const el = clip === 'sculpture' ? await page.$('[data-sculpture]') : null;
      await (el ?? page).screenshot({ path: file });
      files.push(file);
    }
  }
  await context.close();
}

await browser.close();
const cols = Math.min(3, files.length);
console.log(files.length > 1 ? await sheet(files, a.out ?? `${OUT}/sheet-${theme}.png`, { cols, width: clip === 'sculpture' ? 600 : 800 }) : files[0]);
for (const e of new Set(errors)) console.log('ERROR', e);
