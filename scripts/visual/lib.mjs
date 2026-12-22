/**
 * Shared by the visual scripts: launch the installed Chrome (software WebGL, so it
 * works headless), open the site, and gather errors. Needs `npm run dev` running.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

export const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
export const OUT = '.visual';
export const THEMES = ['light', 'dark', 'rose', 'gotham', 'spider'];

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 720 },
  wide: { width: 1920, height: 1080 },
  tablet: { width: 900, height: 1100, isMobile: true },
  mobile: { width: 390, height: 844, isMobile: true },
};

export const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));

export function launch({ webgl = true, gpu = false } = {}) {
  return chromium.launch({
    executablePath: CHROME,
    args: gpu
      ? ['--ignore-gpu-blocklist', '--enable-gpu']
      : webgl
      ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl']
      : ['--disable-webgl', '--disable-3d-apis'],
  });
}

/** `--key value` and `--flag` arguments as an object. */
export function args() {
  const out = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const next = a[i + 1];
    out[a[i].slice(2)] = next === undefined || next.startsWith('--') ? true : a[++i];
  }
  return out;
}

const NOISE = /GL Driver|parallel_shader|404|Download the React DevTools|\[HMR\]|Fast Refresh/;

/**
 * Open the home page. `capture` exposes window.__sculpture (development only) and
 * keeps the drawing buffer so canvases can be read back.
 */
export async function open(browser, { theme = 'light', view = 'desktop', dsf = 1, capture = true, errors = [], reducedMotion } = {}) {
  const v = VIEWPORTS[view] ?? Object.fromEntries(['width', 'height'].map((k, i) => [k, +String(view).split('x')[i]]));
  const context = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: dsf,
    isMobile: !!v.isMobile,
    hasTouch: !!v.isMobile,
    reducedMotion,
  });
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' && !NOISE.test(m.text())) errors.push(m.text().slice(0, 200));
  });
  // A missing image is always an error (other 404s are filtered above as noise).
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/images/')) errors.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await page.goto(`${BASE}/?theme=${theme}${capture ? '&capture' : ''}`, { waitUntil: 'load', timeout: 120_000 });
  return { page, context, errors };
}

/** Wait for the live scene (or give up quietly where only the poster is shown). */
export async function sceneReady(page, timeout = 60_000) {
  const gl = await page.evaluate(() => document.documentElement.classList.contains('gl'));
  if (!gl) return false;
  const dark = await page.evaluate(() => document.documentElement.dataset.theme === 'dark');
  await page.waitForSelector(`[${dark ? 'data-environment' : 'data-sculpture'}][data-state="ready"]`, { timeout });
  await page.waitForTimeout(2500); // the canvas cross-fade
  return true;
}

export const sculptureState = (page) =>
  page.evaluate(() => {
    const dark = document.documentElement.dataset.theme === 'dark';
    const el = document.querySelector(dark ? '[data-environment]' : '[data-sculpture]');
    return {
      canvases: document.querySelectorAll('[data-sculpture] canvas, [data-environment] canvas').length,
      ready: el?.dataset.state === 'ready',
      gl: document.documentElement.classList.contains('gl'),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });

/** Lay images out on one contact sheet, so a whole run is reviewed in one look. */
export async function sheet(files, out, { cols = 3, width = 720 } = {}) {
  const tiles = await Promise.all(files.map((f) => sharp(f).resize({ width }).png().toBuffer({ resolveWithObject: true })));
  const height = Math.max(...tiles.map((t) => t.info.height));
  const rows = Math.ceil(tiles.length / cols);
  ensure(out);
  await sharp({ create: { width: width * Math.min(cols, tiles.length), height: height * rows, channels: 3, background: '#808080' } })
    .composite(tiles.map((t, i) => ({ input: t.data, left: (i % cols) * width, top: Math.floor(i / cols) * height })))
    .png()
    .toFile(out);
  return out;
}

export function ensure(file) {
  mkdirSync(dirname(file), { recursive: true });
  return file;
}
