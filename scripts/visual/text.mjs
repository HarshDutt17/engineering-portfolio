/**
 * Is any text cut off, covered or outside the screen? Every line of text is brought into
 * view and probed: what is found at its ends and middle must be the text's own element
 * (hit-testing respects clip-path, overflow and anything on top).
 *
 *   npm run text:check -- --theme spider --view mobile,360x740 --path /,/off-the-clock
 */

import { args, BASE, launch, open } from './lib.mjs';

const { theme = 'spider', view = 'desktop,mobile', path = '/' } = args();
const browser = await launch({ webgl: false });
let bad = 0;

for (const t of theme.split(',')) {
  for (const v of view.split(',')) {
    const { page, context } = await open(browser, { theme: t, view: v, reducedMotion: 'reduce', capture: false });
    for (const p of path.split(',')) {
      if (p !== '/') await page.goto(`${BASE}${p}?theme=${t}`, { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const found = await page.evaluate(async () => {
        document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
        const out = new Map();
        const vh = innerHeight;
        const vw = document.documentElement.clientWidth;
        const nodes = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const n = walk.currentNode;
          const el = n.parentElement;
          if (!n.data.trim() || el.closest('script,style,noscript,.sr-only,header[class*="Nav"],[inert],[hidden],dialog:not([open])')) continue;
          if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) continue;
          // Labels kept for screen readers only, and lone separators, are not read on screen.
          if (el.offsetWidth <= 2 || n.data.trim().length < 2) continue;
          nodes.push([n, el]);
        }
        // The fixed header may lie over text; that is not a cut.
        const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed');
        fixed.forEach((e) => (e.style.pointerEvents = 'none'));
        const style = document.createElement('style');
        // Wordless decoration never counts as cover: the themes keep it clear of the text by design.
        document.querySelectorAll('[aria-hidden="true"]').forEach((e) => !e.textContent.trim() && e.setAttribute('data-wordless', ''));
        style.textContent = 'main *{pointer-events:auto!important} .sv-plate,.sv-plate *,.sv-over,.sv-over *,[data-wordless],[data-wordless] *,[class*="Thread"],[class*="Thread"] *{pointer-events:none!important}';
        document.head.append(style);
        const range = document.createRange();
        for (const [n, el] of nodes) {
          range.selectNodeContents(n);
          for (let i = 0; i < range.getClientRects().length; i++) {
            let r = range.getClientRects()[i];
            if (r.width < 3 || r.height < 5) continue;
            if (r.top < vh * 0.25 || r.bottom > vh * 0.75) {
              scrollTo({ top: scrollY + r.top - vh / 2, behavior: 'instant' });
              r = range.getClientRects()[i];
            }
            const say = (why) => {
              const key = `${why}: "${n.data.trim().slice(0, 44)}" (${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split('__').pop().slice(0, 18)})`;
              out.set(key, (out.get(key) ?? 0) + 1);
            };
            // A scrolling box may hold more than it shows.
            let scroller = false;
            for (let a = el; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX) && a.scrollWidth > a.clientWidth + 1 && a !== document.body && a !== document.documentElement) scroller = true;
            if (scroller) continue;
            if (r.left < -1 || r.right > vw + 1) { say(`off screen by ${Math.round(Math.max(-r.left, r.right - vw))}px`); continue; }
            const y0 = r.top + r.height * 0.26;
            const y1 = r.top + r.height * 0.74;
            let miss = null;
            for (const x of [r.left + 1.5, r.left + r.width / 2, r.right - 1.5]) {
              for (const y of [y0, y1]) {
                if (y < 0 || y > vh) continue;
                const hit = document.elementFromPoint(x, y);
                if (!hit || !(el.contains(hit) || hit.contains(el))) miss = hit ? `covered by ${hit.tagName.toLowerCase()}.${String(hit.className.baseVal ?? hit.className).split('__').pop().slice(0, 18)}` : 'clipped';
                else if (hit !== el && hit.contains(el)) {
                  // Falling through to an ancestor means the text's own box is not there: cut by a mask or a clip.
                  const own = el.getBoundingClientRect();
                  if (!(el instanceof SVGElement) && x > own.left && x < own.right && y > own.top && y < own.bottom) miss = 'clipped';
                }
              }
            }
            if (miss) say(miss);
          }
        }
        style.remove();
        return [...out.keys()];
      });
      bad += found.length;
      console.log(`${found.length ? 'LOOK' : 'ok  '} ${t} ${v} ${p}${found.map((f) => `\n       ${f}`).join('')}`);
    }
    await context.close();
  }
}
await browser.close();
process.exitCode = bad ? 1 : 0;
