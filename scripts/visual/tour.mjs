// Screenshot every part of the home page, on one contact sheet.
//   npm run -s tour -- --theme dark --view desktop|mobile [--only work,contact]
import { args, ensure, launch, open, OUT, sceneReady, sheet } from './lib.mjs';

const a = args();
const theme = a.theme ?? 'dark';
const view = a.view ?? 'desktop';
const STOPS = {
  hero: ['body', 0],
  opening: ['body', 200],
  broken: ['body', 400],
  between: ['#ledger', -0.12],
  intro: ['section[aria-label="Introduction"]', 0],
  experience: ['#ledger', 0],
  'experience-body': ['#ledger', 0.55],
  work: ['#work', 0],
  case: ['#work article', 0],
  relief: ['[data-mount=relief]', 0],
  'case-body': ['#work article', 0.5],
  'on-call': ['#on-call', 0.12],
  loop: ['[data-mount=loop]', 0],
  incidents: ['[data-mount=slab]', 0],
  about: ['#about', 0],
  essay: ['[data-mount=wall]', 0],
  skills: ['section[aria-labelledby="collection-title"]', 0],
  contact: ['#contact', 0.2],
  end: ['#contact', 1],
};
const only = a.only ? String(a.only).split(',') : Object.keys(STOPS);

// --gpu: the machine's own GPU, faster than the software renderer.
const browser = await launch({ gpu: !!a.gpu });
const errors = [];
const { page } = await open(browser, { theme, view, errors, capture: true });
await sceneReady(page);
await page.waitForTimeout(1500); // let React hydrate before touching the DOM
// Reveal everything, so no section is caught mid-entrance.
await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-in')));
const files = [];
for (const name of only) {
  const [selector, down] = STOPS[name];
  await page.evaluate(([selector, down]) => {
    const n = document.querySelector(selector);
    const y = selector === 'body' ? down : n.getBoundingClientRect().top + scrollY + n.getBoundingClientRect().height * down - innerHeight * 0.2;
    window.scrollTo({ top: y, behavior: 'instant' });
  }, [selector, down]);
  await page.waitForTimeout(700);
  // Software rendering is far too slow to wait out the camera's glide: settle it.
  await page.evaluate((dark) => {
    const s = window.__sculpture;
    if (dark) {
      // A moving moment, not the resting pose.
      s?.stop();
      s?.seek(20);
    } else s?.still();
  }, theme === 'dark');
  await page.waitForTimeout(700);
  const file = ensure(`${OUT}/tour-${theme}-${view}-${name}.png`);
  await page.screenshot({ path: file });
  files.push(file);
}
await browser.close();
const phone = view === 'mobile';
console.log(await sheet(files, `${OUT}/tour-${theme}-${view}.png`, { cols: phone ? 5 : 2, width: phone ? 390 : 800 }));
for (const e of new Set(errors)) console.log('ERROR', e);
