/**
 * The survey. Elements that the structure holds are marked data-mount="…" in the
 * markup; this measures them, in page pixels, and plans the camera's moves between
 * them. The world is then built to these measurements (world.ts), at one scale, so
 * structure and content are registered to each other and travel together.
 */

export type Rect = { x: number; y: number; w: number; h: number };

export type Mount = Rect & {
  kind: string;
  /** Child boxes the structure answers to: plates, cells, columns. */
  parts: (Rect & { tone?: string })[];
  /** relief: which case study. */
  id?: string;
  /** loop: centre and radius, in page pixels. */
  circle?: { x: number; y: number; r: number };
};

export type Layout = {
  w: number;
  h: number;
  vh: number;
  mounts: Mount[];
  sections: { id: string; top: number; label: number }[];
};

/** Width of the page in world units. */
export const SPAN = 10;

/** Position from the offset chain, which ignores reveal transforms still in progress. */
function box(el: HTMLElement): Rect {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export function survey(): Layout {
  const root = document.documentElement;
  const mounts: Mount[] = [];
  for (const el of document.querySelectorAll<HTMLElement | SVGElement>('main [data-mount]')) {
    const kind = el.dataset.mount!;
    if (el instanceof SVGElement) {
      const parent = el.parentElement!;
      const a = parent.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const p = box(parent);
      const r = { x: p.x + b.left - a.left, y: p.y + b.top - a.top, w: b.width, h: b.height };
      const [cx, cy, cr] = (el.dataset.circle ?? '0.5,0.5,0.3').split(',').map(Number);
      mounts.push({ kind, ...r, parts: [], circle: { x: r.x + cx * r.w, y: r.y + cy * r.h, r: cr * r.w } });
      continue;
    }
    const r = box(el);
    if (!r.w || !r.h) continue;
    const parts =
      kind === 'pier' || kind === 'deck' || kind === 'wall'
        ? []
        : Array.from(el.children as HTMLCollectionOf<HTMLElement>, (c) => ({ ...box(c), tone: c.dataset.tone }));
    mounts.push({ kind, ...r, parts, id: el.dataset.case });
  }
  const sculpture = document.querySelector<HTMLElement>('[data-sculpture]');
  if (sculpture) mounts.unshift({ kind: 'aperture', ...box(sculpture), parts: [] });
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'), (el) => {
    const label = el.querySelector<HTMLElement>('.label');
    return { id: el.id, top: box(el).y, label: label ? box(label).y : box(el).y };
  });
  return { w: root.clientWidth, h: root.scrollHeight, vh: window.innerHeight, mounts, sections };
}

/** Where the camera stands for a scroll position. Square on (az 0) means registered. */
export type View = {
  scroll: number;
  /** Viewport height, and the canvas's top edge relative to the viewport's (px). */
  vh: number;
  offset: number;
  az: number;
  el: number;
  /** 1: the page's own scale. Larger: standing further back. */
  zoom: number;
  /** Page height (px) that stays put on screen while the camera backs away. */
  pin: number;
  shift: number;
  /** How strongly the environment shows. */
  light: number;
};

type Key = { s: number; az: number; el: number; light: number };

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function plan(l: Layout) {
  const { vh } = l;
  const max = Math.max(1, l.h - vh);
  const keys: Key[] = [
    { s: 0, az: 0.05, el: 0.02, light: 1 },
    { s: vh * 0.7, az: 0, el: 0, light: 0.8 },
  ];
  let dir = 1;
  for (const { id, top, label } of l.sections) {
    if (id === 'top') continue;
    dir = -dir;
    // Approach at an angle, across the empty threshold, then square up to the content.
    keys.push(
      { s: top - vh * 1.05, az: 0, el: 0, light: 0.8 },
      { s: top - vh * 0.45, az: dir * 0.36, el: 0.1, light: 1 },
      { s: label - vh * 0.34, az: dir * 0.1, el: 0.03, light: 1 },
      { s: label + vh * 0.12, az: 0, el: 0, light: 0.8 },
    );
  }
  for (const m of l.mounts) {
    if (m.kind !== 'relief') continue;
    dir = -dir;
    keys.push(
      { s: m.y - vh * 1.1, az: 0, el: 0, light: 0.8 },
      { s: m.y - vh * 0.72, az: dir * 0.24, el: 0.07, light: 1 },
      { s: m.y + m.h / 2 - vh * 0.62, az: 0, el: 0, light: 1 },
      { s: m.y + m.h - vh * 0.2, az: 0, el: 0, light: 0.8 },
    );
  }
  keys.sort((a, b) => a.s - b.s);

  const contact = l.sections.find((x) => x.id === 'contact');
  const ground = l.mounts.find((m) => m.kind === 'ground');
  const leave = contact ? contact.top - vh * 0.3 : max;

  return (scroll: number, still = false): Omit<View, 'offset'> => {
    let i = 0;
    while (i < keys.length - 2 && scroll >= keys[i + 1].s) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const t = smooth(clamp((scroll - a.s) / Math.max(1, b.s - a.s)));
    let back = clamp((scroll - leave) / Math.max(1, max - vh * 0.12 - leave));
    // Without motion the last view is a cut, not a move.
    back = still ? (back > 0.35 ? 1 : 0) : smooth(back);
    return {
      scroll,
      vh,
      az: still ? 0 : (a.az + (b.az - a.az) * t) * (1 - back) + back * 0.42,
      el: still ? 0 : (a.el + (b.el - a.el) * t) * (1 - back) + back * 0.05,
      zoom: Math.exp(back * Math.log(4.6)),
      pin: ground ? ground.y : l.h,
      shift: back * 0.5,
      light: a.light + (b.light - a.light) * t,
    };
  };
}
