'use client';

import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { motionAllowed, onMotionChange } from '@/lib/motion';

/** A tiny sequencer for the crew: moves, waits, poses. Stops cleanly, mid-scene. */
export type Stage = {
  readonly dead: boolean;
  move(el: Element | null, x: number, y: number, ms: number, easing?: string): Promise<void>;
  wait(ms: number): Promise<void>;
  stop(): void;
};

const pos = new WeakMap<Element, [number, number]>();

export function place(el: Element | null, x: number, y: number) {
  if (!el) return;
  pos.set(el, [x, y]);
  (el as SVGElement).style.transform = `translate(${x}px, ${y}px)`;
}

function createStage(): Stage {
  const anims = new Set<Animation>();
  const timers = new Set<number>();
  let dead = false;
  return {
    get dead() {
      return dead;
    },
    async move(el, x, y, ms, easing = 'linear') {
      if (dead || !el) return;
      const [x0, y0] = pos.get(el) ?? [x, y];
      const a = el.animate(
        [{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x}px, ${y}px)` }],
        { duration: ms, easing, fill: 'forwards' },
      );
      anims.add(a);
      try {
        await a.finished;
      } catch {
        return;
      }
      anims.delete(a);
      if (dead) return;
      place(el, x, y);
      a.cancel();
    },
    wait(ms) {
      return new Promise((resolve) => {
        const t = window.setTimeout(() => {
          timers.delete(t);
          if (!dead) resolve();
        }, ms);
        timers.add(t);
      });
    },
    stop() {
      dead = true;
      anims.forEach((a) => a.cancel());
      timers.forEach((t) => clearTimeout(t));
    },
  };
}

type Options = {
  /** Put the scene in its opening state (only when it is going to play). */
  prepare: (root: SVGSVGElement) => void;
  /** The sequence. Check stage.dead after awaits if it matters. */
  play: (root: SVGSVGElement, stage: Stage) => Promise<void>;
  /** The resting, complete state: also what renders without JS or motion. */
  finish: (root: SVGSVGElement) => void;
  /** How much of the scene must be visible before it plays. */
  threshold?: number;
  /** Extra delay before playing, in ms (or a function of the page state). */
  delay?: number | (() => number);
};

/**
 * Runs a crew scene once, when it comes into view, if motion is allowed.
 * Pausing motion stops it and shows the finished state; it never restarts by itself.
 */
export function useScene(ref: RefObject<SVGSVGElement | null>, opts: Options) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (root && motionAllowed()) opts.prepare(root);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let stage: Stage | null = null;
    let done = !motionAllowed();
    if (done) opts.finish(root);

    const io = new IntersectionObserver(
      ([e]) => {
        root.toggleAttribute('data-live', e.isIntersecting);
        if (!e.isIntersecting || done || stage) return;
        stage = createStage();
        const s = stage;
        const d = typeof opts.delay === 'function' ? opts.delay() : (opts.delay ?? 0);
        (async () => {
          await s.wait(d);
          await opts.play(root, s);
          if (!s.dead) {
            done = true;
            opts.finish(root);
          }
        })();
      },
      { threshold: opts.threshold ?? 0.6 },
    );
    io.observe(root);

    const off = onMotionChange((on) => {
      if (on) return;
      stage?.stop();
      done = true;
      opts.finish(root);
    });

    return () => {
      io.disconnect();
      off();
      stage?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Helpers for scenes. */
export const $ = (root: Element, sel: string) => root.querySelector<SVGGElement>(sel);
export function pose(el: Element | null, p: string, extra?: { face?: 'r' | 'l'; carry?: boolean; look?: string | null }) {
  if (!el) return;
  const g = el as SVGGElement;
  g.dataset.pose = p;
  if (extra?.face) g.dataset.face = extra.face;
  if (extra && 'carry' in extra) g.toggleAttribute('data-carry', !!extra.carry);
  if (extra && 'look' in extra) {
    if (extra.look) g.dataset.look = extra.look;
    else delete g.dataset.look;
  }
}
