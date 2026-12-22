/**
 * The curtain: covers the page while a theme loads, so nobody watches it assemble.
 * Drawn by components/Curtain, in the incoming theme's colours.
 *
 *   html[data-curtain="<theme>"]  up, in that theme's colours
 *   html[data-curtain-state]      cover (closing over) | hold | lift
 *
 * On a first load the boot script raises it before first paint (state "hold").
 * If script fails, CSS lifts it by itself.
 */

import { motionAllowed } from './motion';
import { getTheme, setTheme, type ThemeId } from './themes';

export const COVER_MS = 480;
export const LIFT_MS = 760;
/** Never hold the page longer than this, whatever is still loading. */
const LIMIT_MS = 4500;

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/** The theme's scene has drawn its first frame (or there is none to wait for). */
async function sceneReady(id: ThemeId, limit: number) {
  const until = performance.now() + limit;
  const selector = id === 'dark' ? '[data-environment]' : '[data-sculpture]';
  await frame();
  while (performance.now() < until) {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el || !document.documentElement.classList.contains('gl') || el.dataset.state === 'ready') return;
    await wait(60);
  }
}

/** Where the reader is, as a share of a section: page heights differ between themes. */
function keepPlace() {
  const middle = window.innerHeight / 2;
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section'));
  const here = sections.find((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= middle && r.bottom >= middle;
  });
  if (!here || window.scrollY < 40) return () => undefined;
  const r = here.getBoundingClientRect();
  const share = (middle - r.top) / r.height;
  return () => {
    const now = here.getBoundingClientRect();
    window.scrollTo({ top: now.top + window.scrollY + share * now.height - middle, behavior: 'instant' });
  };
}

let turn = 0;

async function lift(mine: number) {
  const root = document.documentElement;
  if (mine !== turn) return;
  root.dataset.curtainState = 'lift';
  await wait(motionAllowed() ? LIFT_MS : 200);
  if (mine !== turn) return;
  delete root.dataset.curtain;
  delete root.dataset.curtainState;
}

/** Change theme behind the curtain. `covered` runs once nothing of the page is visible. */
export async function changeTheme(id: ThemeId, covered?: () => void) {
  if (id === getTheme() && !covered) return setTheme(id);
  const mine = ++turn;
  const root = document.documentElement;
  root.dataset.curtain = id;
  root.dataset.curtainState = 'cover';
  await wait(motionAllowed() ? COVER_MS : 160);
  if (mine !== turn) return covered?.();
  const restore = keepPlace();
  root.dataset.curtainState = 'hold';
  setTheme(id);
  covered?.();
  await frame();
  await frame();
  restore();
  // A beat of stillness reads as intended; a flicker of curtain does not.
  await Promise.all([sceneReady(id, LIMIT_MS), wait(420)]);
  await lift(mine);
}

/** First load: the boot script has the curtain up; lift it when the page is ready to be seen. */
export async function openCurtain() {
  const root = document.documentElement;
  if (!root.dataset.curtain) return;
  const mine = ++turn;
  await Promise.all([document.fonts.ready, sceneReady(getTheme(), LIMIT_MS)]);
  await lift(mine);
}
