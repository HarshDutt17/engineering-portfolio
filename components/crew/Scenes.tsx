'use client';

import { useRef } from 'react';
import { $, place, pose, useScene } from './useScene';
import { CeramicDefs, ItemShape, Toy } from './Toy';
import styles from './Crew.module.css';

/** A module of the little system: a ceramic block, larger than the ones they carry. */
function Module({ x, y, id, hidden }: { x: number; y: number; id: string; hidden?: boolean }) {
  return (
    <g className={styles.module} data-mod={id} style={{ transform: `translate(${x}px, ${y}px)`, opacity: hidden ? 0 : 1 }}>
      <g transform="scale(2.2)">
        <ItemShape item="block" />
      </g>
    </g>
  );
}

const seen = () => (document.documentElement.classList.contains('seen') ? 900 : 3400);

/* ==========================================================================
   Hero: the crew passes beneath the sculpture on its way to work, then leaves.
   Decorative only; nothing remains once they have gone.
   ========================================================================== */

export function HeroCrew({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const Y = 56;
  useScene(ref, {
    threshold: 0.9,
    delay: seen,
    prepare: (root) => {
      root.querySelectorAll('[data-actor]').forEach((a) => place(a, -40, Y));
    },
    finish: (root) => {
      root.querySelectorAll('[data-actor]').forEach((a) => place(a, -40, Y));
    },
    play: async (root, s) => {
      const a = $(root, '[data-actor="a"]'); // Claude, carrying a block
      const b = $(root, '[data-actor="b"]'); // Gemini, running with the blueprint
      const c = $(root, '[data-actor="c"]'); // ChatGPT, carrying a part
      pose(a, 'walk', { face: 'r', carry: true });
      pose(c, 'walk', { face: 'r', carry: true });
      pose(b, 'run', { face: 'r', carry: true });
      await Promise.all([
        (async () => {
          await s.move(a, 196, Y, 3600);
          pose(a, 'stand', { face: 'l' }); // looks back as Gemini hurries past
          await s.wait(1100);
          pose(a, 'walk', { face: 'r' });
          await s.move(a, 470, Y, 3800);
        })(),
        (async () => {
          await s.wait(900);
          await s.move(c, 130, Y, 3000);
          pose(c, 'stand', { look: 'up' }); // a glance up at the sculpture
          await s.wait(1500);
          pose(c, 'walk', { look: null });
          await s.move(c, 470, Y, 4600);
        })(),
        (async () => {
          await s.wait(2600);
          await s.move(b, 470, Y, 3300);
        })(),
      ]);
    },
  });

  return (
    <svg ref={ref} viewBox="0 0 420 64" className={`${styles.scene} ${styles.heroStrip} ${className ?? ''}`} aria-hidden="true">
      <CeramicDefs id="crew-hero" />
      <Toy who="chatgpt" id="crew-hero" x={-40} y={Y} item="part" carrying actor="c" />
      <Toy who="claude" id="crew-hero" x={-40} y={Y} item="block" carrying actor="a" />
      <Toy who="gemini" id="crew-hero" x={-40} y={Y} item="roll" carrying actor="b" />
    </svg>
  );
}

/* ==========================================================================
   On Call: a module comes loose; one of them notices and signals; together
   they push it back and reconnect it; an olive light confirms recovery.
   ========================================================================== */

const G = 104; // ground line
const MOD_Y = G - 13;

export function RepairScene({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const settled = (root: SVGSVGElement) => {
    place($(root, '[data-mod="m3"]'), 250, MOD_Y);
    $(root, '[data-link="2"]')?.removeAttribute('data-broken');
    const st = $(root, '[data-status]');
    if (st) st.dataset.state = 'ok';
    place($(root, '[data-actor="a"]'), 236, G);
    place($(root, '[data-actor="b"]'), 173, G);
    place($(root, '[data-actor="c"]'), 314, G);
    pose($(root, '[data-actor="a"]'), 'stand', { face: 'r', carry: false, look: null });
    pose($(root, '[data-actor="b"]'), 'stand', { face: 'r', carry: false, look: null });
    pose($(root, '[data-actor="c"]'), 'stand', { face: 'l', carry: false, look: null });
  };

  useScene(ref, {
    threshold: 0.7,
    delay: 500,
    prepare: (root) => {
      place($(root, '[data-mod="m3"]'), 250, MOD_Y);
      place($(root, '[data-actor="a"]'), 56, G);
      place($(root, '[data-actor="b"]'), 88, G);
      place($(root, '[data-actor="c"]'), 336, G);
      pose($(root, '[data-actor="c"]'), 'stand', { face: 'l' });
    },
    finish: settled,
    play: async (root, s) => {
      const a = $(root, '[data-actor="a"]');
      const b = $(root, '[data-actor="b"]');
      const c = $(root, '[data-actor="c"]');
      const m3 = $(root, '[data-mod="m3"]');
      const link = $(root, '[data-link="2"]');
      const status = $(root, '[data-status]');
      const ring = $(root, '[data-ring]');

      // The fault: a module drifts loose and its link drops.
      await s.move(m3, 268, MOD_Y + 2, 900, 'cubic-bezier(0.65, 0, 0.35, 1)');
      link?.setAttribute('data-broken', '');
      if (status) status.dataset.state = 'fault';
      await s.wait(700);

      // ChatGPT is nearest: it notices and signals; the others look over.
      pose(c, 'signal');
      pose(a, 'stand', { look: 'up' });
      pose(b, 'stand', { look: 'up' });
      await s.wait(1100);
      pose(c, 'walk');
      pose(a, 'walk', { look: null });
      pose(b, 'walk', { look: null });
      await Promise.all([
        s.move(c, 314, G, 700),
        s.move(a, 236, G, 2200),
        (async () => {
          await s.wait(300);
          await s.move(b, 173, G, 1500);
        })(),
      ]);

      // Together: push it home, hold it, reconnect.
      pose(c, 'push');
      pose(a, 'stand', { carry: true });
      pose(b, 'stand', { carry: true });
      await s.wait(350);
      await Promise.all([s.move(m3, 250, MOD_Y, 1100, 'cubic-bezier(0.65, 0, 0.35, 1)'), s.move(c, 296, G, 1100, 'cubic-bezier(0.65, 0, 0.35, 1)')]);
      link?.removeAttribute('data-broken');
      await s.wait(400);
      if (status) status.dataset.state = 'ok';
      ring?.setAttribute('data-ping', '');
      pose(a, 'stand', { carry: false, face: 'r' });
      pose(b, 'stand', { carry: false });
      pose(c, 'stand');
      await s.wait(900);
      // A look between the two who held it, then everyone settles.
      pose(c, 'walk');
      await s.move(c, 314, G, 500);
      pose(c, 'stand', { face: 'l' });
    },
  });

  return (
    <figure className={className}>
      <svg
        ref={ref}
        viewBox="0 0 380 118"
        className={styles.scene}
        role="img"
        aria-label="Illustration: three small figures, Claude, Gemini and ChatGPT, notice a module that has come loose, push it back into place and reconnect it. A small olive light confirms the recovery."
      >
        <CeramicDefs id="crew-fix" />
        <path d={`M120 ${G - 2} H312`} className={styles.link} data-link="0" opacity="0.35" />
        <path d={`M156 ${MOD_Y + 1} H190`} className={styles.link} data-link="1" />
        <path d={`M216 ${MOD_Y + 1} H250`} className={styles.link} data-link="2" />
        <Module x={130} y={MOD_Y} id="m1" />
        <Module x={190} y={MOD_Y} id="m2" />
        <Module x={250} y={MOD_Y} id="m3" />
        <circle cx={263} cy={MOD_Y - 24} r={6} className={styles.statusRing} data-ring="" />
        <circle cx={263} cy={MOD_Y - 24} r={2.6} className={styles.status} data-status="" data-state="ok" />
        <Toy who="gemini" id="crew-fix" x={173} y={G} actor="b" />
        <Toy who="claude" id="crew-fix" x={236} y={G} actor="a" />
        <Toy who="chatgpt" id="crew-fix" x={314} y={G} face="l" actor="c" />
      </svg>
    </figure>
  );
}

/* ==========================================================================
   Contact: the last module goes on; the crew sits down beside the finished
   structure, and one of them waves. The credits name them.
   ========================================================================== */

const TOP_Y = MOD_Y - 22;

export function FinaleScene({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const finished = (root: SVGSVGElement) => {
    const top = $(root, '[data-mod="top"]');
    place(top, 143, TOP_Y);
    if (top) top.style.opacity = '1';
    root.querySelector('[data-done]')?.setAttribute('data-on', '');
    place($(root, '[data-actor="b"]'), 66, G);
    place($(root, '[data-actor="a"]'), 110, G);
    place($(root, '[data-actor="c"]'), 226, G);
    pose($(root, '[data-actor="a"]'), 'sit', { face: 'r', carry: false });
    pose($(root, '[data-actor="b"]'), 'sit', { face: 'r' });
    pose($(root, '[data-actor="c"]'), 'sit', { face: 'l' });
    root.querySelectorAll<SVGTextElement>('[data-credit]').forEach((t) => (t.style.opacity = '1'));
  };

  useScene(ref, {
    threshold: 0.8,
    delay: 400,
    prepare: (root) => {
      const top = $(root, '[data-mod="top"]');
      place(top, 143, TOP_Y - 18);
      if (top) top.style.opacity = '0';
      root.querySelector('[data-done]')?.removeAttribute('data-on');
      place($(root, '[data-actor="a"]'), -30, G);
      place($(root, '[data-actor="b"]'), 66, G);
      place($(root, '[data-actor="c"]'), 226, G);
      pose($(root, '[data-actor="a"]'), 'walk', { face: 'r', carry: true });
      pose($(root, '[data-actor="b"]'), 'stand', { face: 'r' });
      pose($(root, '[data-actor="c"]'), 'stand', { face: 'l' });
      root.querySelectorAll<SVGTextElement>('[data-credit]').forEach((t) => (t.style.opacity = '0'));
    },
    finish: finished,
    play: async (root, s) => {
      const a = $(root, '[data-actor="a"]');
      const b = $(root, '[data-actor="b"]');
      const c = $(root, '[data-actor="c"]');
      const top = $(root, '[data-mod="top"]');

      // Claude brings the last piece; the others watch it arrive.
      pose(b, 'stand', { look: 'up' });
      await s.move(a, 122, G, 2600);
      pose(a, 'signal', { carry: false });
      pose(b, 'stand', { look: null });
      if (top) {
        top.style.transition = 'opacity 0.5s ease';
        top.style.opacity = '1';
      }
      await s.move(top, 143, TOP_Y, 800, 'cubic-bezier(0.22, 1, 0.36, 1)');
      root.querySelector('[data-done]')?.setAttribute('data-on', '');
      await s.wait(500);

      // Done. ChatGPT waves; then they sit down beside it.
      pose(a, 'walk', { face: 'l' });
      await s.move(a, 110, G, 500);
      pose(a, 'stand', { face: 'r' });
      pose(c, 'wave');
      await s.wait(2100);
      pose(b, 'sit');
      await s.wait(250);
      pose(a, 'sit');
      await s.wait(250);
      pose(c, 'sit');
      await s.wait(600);
      root.querySelectorAll<SVGTextElement>('[data-credit]').forEach((t, i) => {
        t.style.transition = `opacity 0.9s ease ${i * 0.15}s`;
        t.style.opacity = '1';
      });
      await s.wait(1400);
    },
  });

  return (
    <figure className={className}>
      <svg
        ref={ref}
        viewBox="0 0 320 128"
        className={styles.scene}
        role="img"
        aria-label="Illustration: Claude, Gemini and ChatGPT, three small figures, set the last module on a finished structure and sit down beside it."
      >
        <CeramicDefs id="crew-end" />
        <Module x={128} y={MOD_Y} id="b1" />
        <Module x={158} y={MOD_Y} id="b2" />
        <Module x={143} y={TOP_Y} id="top" />
        <g data-done="" className={styles.done}>
          <circle cx={156} cy={TOP_Y - 13} r={2.6} className={styles.status} />
        </g>
        <Toy who="gemini" id="crew-end" x={66} y={G} pose="sit" actor="b" />
        <Toy who="claude" id="crew-end" x={110} y={G} pose="sit" actor="a" />
        <Toy who="chatgpt" id="crew-end" x={226} y={G} pose="sit" face="l" actor="c" />
        <text x={66} y={G + 17} className={styles.credit} data-credit="">
          Gemini
        </text>
        <text x={110} y={G + 17} className={styles.credit} data-credit="">
          Claude
        </text>
        <text x={226} y={G + 17} className={styles.credit} data-credit="">
          ChatGPT
        </text>
      </svg>
    </figure>
  );
}

/* ==========================================================================
   Experience: Claude stands on the heading's baseline and hammers the full
   stop home, like a rivet. A few short bursts when the heading arrives, then
   the hammer rests, held over the work: still under construction.
   Sized in em, so it scales with the heading.
   ========================================================================== */

export function ExperienceBuilder() {
  const ref = useRef<SVGSVGElement>(null);

  useScene(ref, {
    threshold: 0.9,
    delay: 1100,
    prepare: () => {},
    finish: (root) => pose($(root, '[data-actor="a"]'), 'hammer', { face: 'l', look: null }),
    play: async (root, s) => {
      const a = $(root, '[data-actor="a"]');
      const arm = a?.querySelector(`.${styles.armA}`);
      const dust = $(root, '[data-dust]');
      const stop = root.previousElementSibling as HTMLElement | null;
      if (!a || !arm) return;

      const strike = async () => {
        arm.animate(
          [
            { rotate: '-112deg', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { rotate: '-168deg', offset: 0.42, easing: 'cubic-bezier(0.55, 0, 0.9, 0.45)' },
            { rotate: '-4deg', offset: 0.7 },
            { rotate: '-4deg', offset: 0.8, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { rotate: '-112deg' },
          ],
          { duration: 720 },
        );
        await s.wait(500);
        // The blow lands: a puff of dust, and the full stop gives a little.
        dust?.animate(
          [
            { opacity: 0, scale: '0.5' },
            { opacity: 0.9, scale: '1', offset: 0.25 },
            { opacity: 0, scale: '1.35' },
          ],
          { duration: 420, easing: 'ease-out' },
        );
        stop?.animate([{ translate: '0 0' }, { translate: '0 0.012em' }, { translate: '0 0' }], { duration: 170 });
        await s.wait(220);
      };

      for (let burst = 0; burst < 3; burst++) {
        pose(a, 'hammer', { look: null });
        for (let k = 0; k < 3; k++) await strike();
        // Step back, look the work over.
        pose(a, 'hammer', { look: 'up' });
        await s.wait(burst < 2 ? 1100 : 600);
      }
      pose(a, 'hammer', { look: null });
    },
  });

  return (
    <svg ref={ref} viewBox="-20 -60 60 60" className={`${styles.scene} ${styles.builder}`} aria-hidden="true">
      <CeramicDefs id="crew-build" />
      <g data-dust="" className={styles.dust} style={{ transformOrigin: '-13px -17px', transformBox: 'view-box' }}>
        <line x1={-13} y1={-20} x2={-13} y2={-25} />
        <line x1={-17} y1={-19} x2={-21} y2={-23} />
        <line x1={-9} y1={-19} x2={-5} y2={-22.5} />
      </g>
      <Toy who="claude" id="crew-build" x={1} y={0} face="l" pose="hammer" tool="hammer" actor="a" />
    </svg>
  );
}
