'use client';

import { useEffect, useRef, useState } from 'react';

const SECTIONS = [
  { id: 'top', label: 'Hero', path: '/' },
  { id: 'work', label: 'Selected Work', path: '/' },
  { id: 'vendor-credential-platform-architecture', label: 'Engineering', path: '/' },
  { id: 'on-call', label: 'On Call', path: '/' },
  { id: 'contact', label: 'Contact', path: '/' },
  { id: '', label: 'Case study page', path: '/work/vendor-credential-platform' },
];
const THEMES = [
  { id: 'light', label: 'Gallery' },
  { id: 'dark', label: 'Dark' },
  { id: 'rose', label: 'Rose Riot' },
  { id: 'gotham', label: 'Gotham Noir' },
];
const SIZES = [
  { w: 1440, h: 900, label: 'Desktop' },
  { w: 1280, h: 800, label: 'Laptop' },
  { w: 820, h: 1180, label: 'Tablet' },
  { w: 390, h: 844, label: 'Mobile' },
];

/** One page frame, rendered at its real width and scaled down to fit the column. */
function Frame({ src, w, h }: { src: string; w: number; h: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} style={{ width: '100%', aspectRatio: `${w} / ${h}`, overflow: 'hidden', outline: '1px solid var(--rule)' }}>
      <iframe
        src={src}
        title={src}
        width={w}
        height={h}
        style={{ border: 0, transform: `scale(${k})`, transformOrigin: '0 0', display: 'block' }}
      />
    </div>
  );
}

export function ThemePreview() {
  const [section, setSection] = useState(SECTIONS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const btn = (on: boolean): React.CSSProperties => ({
    padding: '0.35rem 0.7rem',
    border: '1px solid var(--fg)',
    background: on ? 'var(--fg)' : 'transparent',
    color: on ? 'var(--bg)' : 'var(--fg)',
    fontSize: '0.8rem',
  });
  return (
    <main id="main" className="wrap" style={{ paddingTop: '6rem', paddingBottom: '4rem', display: 'grid', gap: '1.25rem' }}>
      <p className="label">Theme preview · development only</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {SECTIONS.map((s) => (
          <button key={s.label} type="button" style={btn(s === section)} onClick={() => setSection(s)}>
            {s.label}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {SIZES.map((s) => (
          <button key={s.label} type="button" style={btn(s === size)} onClick={() => setSize(s)}>
            {s.label} {s.w}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))', gap: '1rem', alignItems: 'start' }}>
        {THEMES.map((t) => (
          <figure key={t.id} style={{ display: 'grid', gap: '0.5rem' }}>
            <figcaption className="label">{t.label}</figcaption>
            <Frame
              key={`${section.label}-${size.w}`}
              src={`${section.path}?theme=${t.id}${section.id ? `#${section.id}` : ''}`}
              w={size.w}
              h={size.h}
            />
          </figure>
        ))}
      </div>
    </main>
  );
}
