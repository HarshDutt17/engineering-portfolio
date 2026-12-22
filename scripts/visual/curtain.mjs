// Film the loading curtain: a first load, then a theme switch made in the header
// mid-page. Real GPU, and an ordinary user agent (crawlers never get the curtain).
//   npm run -s curtain
import { chromium } from 'playwright-core';
import { BASE, CHROME, ensure, OUT, sheet } from './lib.mjs';

const browser = await chromium.launch({ executablePath: CHROME, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const files = [];
const film = async (name, n, gap) => {
  for (let i = 0; i < n; i++) {
    const path = ensure(`${OUT}/curtain-${name}-${i}.png`);
    await page.screenshot({ path });
    files.push(path);
    await page.waitForTimeout(gap);
  }
};
const lifted = async (what) => {
  const t = Date.now();
  await page.waitForFunction(() => !document.documentElement.dataset.curtain, null, { timeout: 10_000 });
  const s = await page.evaluate(() => {
    const r = document.documentElement;
    const el = document.querySelector(r.dataset.theme === 'dark' ? '[data-environment]' : '[data-sculpture]');
    return { theme: r.dataset.theme, ready: el.dataset.state === 'ready' };
  });
  console.log(`${s.ready ? 'PASS' : 'FAIL'}  ${what}: lifts on a finished ${s.theme} scene (${Date.now() - t} ms after filming)`);
};

await page.goto(`${BASE}/?theme=dark`, { waitUntil: 'commit' });
await page.waitForSelector('main', { state: 'attached' });
await film('load', 4, 250);
await lifted('first load');
await page.evaluate(() => {
  document.querySelector('#on-call').scrollIntoView({ behavior: 'instant' });
  window.scrollBy({ top: 300, behavior: 'instant' });
});
await page.waitForTimeout(1200);
const section = () => page.evaluate(() => [...document.querySelectorAll('main > section')].find((s) => s.getBoundingClientRect().bottom > innerHeight / 2)?.id);
const before = await section();
await page.evaluate(() => window.scrollBy({ top: -60, behavior: 'instant' })); // brings the header back
await page.waitForTimeout(600);
for (const [name, theme] of [['Gallery', 'light'], ['Gotham Noir', 'gotham'], ['Dark', 'dark']]) {
  await page.evaluate((t) => document.querySelector(`header [data-opt="${t}"]`).click(), theme);
  await film(theme, 4, 180);
  await lifted(`switch to ${name}`);
  await page.waitForTimeout(700);
}
const after = await section();
console.log(`${before === after ? 'PASS' : 'FAIL'}  switching keeps the reader's place (${before} → ${after})`);
await browser.close();
console.log(await sheet(files, `${OUT}/curtain.png`, { cols: 4, width: 400 }));
for (const e of new Set(errors)) console.log('ERROR', e);
