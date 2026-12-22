/**
 * Regression check for the hero across themes. One line per check; exit code 1 on
 * any failure. Writes .visual/themes.png with every theme side by side.
 *
 *   npm run visual:check
 *   npm run visual:check -- --only switch|chooser|light|dark   (parts can run side by side)
 */

import { args, launch, open, sceneReady, sculptureState, sheet, ensure, OUT, THEMES } from './lib.mjs';

const { only, gpu } = args(); // --gpu: the machine's own GPU, much faster
const part = (name) => !only || only === name;
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  ${detail}`}`);
};
const setTheme = (page, t) => page.evaluate((t) => (document.documentElement.dataset.theme = t), t);
const still = async (page) => {
  // The canvas's own pixels: the page above it has a ticking clock.
  const read = () => page.evaluate(() => document.querySelector(':is([data-sculpture], [data-environment]) canvas').toDataURL());
  const a = await read();
  await page.waitForTimeout(2000);
  return a === (await read());
};

const browser = await launch({ gpu: !!gpu });

if (part('switch')) {
  const { page, context, errors } = await open(browser);
  await sceneReady(page);
  const shots = [];
  for (const t of THEMES) {
    await setTheme(page, t);
    await page.waitForTimeout(4000);
    const s = await sculptureState(page);
    check(`switch to ${t}: one live canvas`, s.canvases === 1 && s.ready, JSON.stringify(s));
    shots.push(ensure(`${OUT}/theme-${t}.png`));
    await page.screenshot({ path: shots.at(-1) });
  }
  await page.evaluate(async (themes) => {
    for (let i = 0; i < 15; i++) {
      document.documentElement.dataset.theme = themes[i % themes.length];
      await new Promise((r) => setTimeout(r, 30));
    }
  }, THEMES);
  await setTheme(page, 'dark');
  await page.waitForTimeout(5000);
  const s = await sculptureState(page);
  check('rapid switching settles on one canvas', s.canvases === 1 && s.ready, JSON.stringify(s));
  await page.getByRole('button', { name: /pause motion/i }).first().click();
  await page.waitForTimeout(1500);
  check('pause motion freezes the scene', await still(page));
  check('no console errors', errors.length === 0, [...new Set(errors)].join(' | '));
  await sheet(shots, `${OUT}/themes.png`);
  await context.close();
}

if (part('chooser')) {
  // The first-visit chooser: every card has its picture.
  const { page, context, errors } = await open(browser, { capture: false });
  // Ask until the page is hydrated and answers.
  await page.waitForFunction(() => {
    window.dispatchEvent(new Event('themediscover'));
    return document.querySelector('[role="dialog"][data-open] img');
  }, null, { polling: 500, timeout: 30_000 });
  await page.waitForTimeout(1000);
  const blank = await page.evaluate(async () => {
    const cards = [...document.querySelectorAll('[role="dialog"] button[data-t]')];
    const bad = [];
    for (const c of cards) {
      c.scrollIntoView({ inline: 'center', block: 'nearest' });
      const img = c.querySelector('img');
      await img?.decode().catch(() => undefined);
      if (!img?.naturalWidth) bad.push(c.dataset.t);
    }
    return cards.length ? bad : ['no cards'];
  });
  check('theme chooser: every card has its picture', !blank.length && !errors.length, [...blank, ...errors].join(' | '));
  await context.close();
}

for (const theme of ['light', 'dark'].filter(part)) {
  const reduced = await open(browser, { theme, reducedMotion: 'reduce' });
  await sceneReady(reduced.page);
  check(`${theme}: reduced motion holds still`, await still(reduced.page));
  await reduced.context.close();

  for (const view of ['mobile', 'tablet', 'laptop', 'wide']) {
    const { page, context, errors } = await open(browser, { theme, view, capture: false });
    await page.waitForTimeout(3000);
    const s = await sculptureState(page);
    check(`${theme} ${view}: no sideways scroll, no errors`, !s.overflowX && !errors.length, errors.join(' | '));
    await context.close();
  }
}
await browser.close();

if (!only || part('light') || part('dark')) {
  const off = await launch({ webgl: false });
  for (const theme of ['light', 'dark'].filter(part)) {
    const { page, context, errors } = await open(off, { theme });
    await page.waitForTimeout(4000);
    const s = await sculptureState(page);
    check(`${theme}: without WebGL the poster remains`, s.canvases === 0 && !s.gl && !errors.length, errors.join(' | '));
    await context.close();
  }
  await off.close();
}

console.log(failed ? `${failed} failed` : `all passed${only ? `: ${only}` : ''} (${OUT}/themes.png)`);
process.exit(failed ? 1 : 0);
