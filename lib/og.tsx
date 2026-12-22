import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { site } from '@/content/portfolio';
import type { CaseStudy } from '@/content/portfolio';

// Shared renderer for Open Graph / Twitter images. Everything is generated at
// build time in the site's palette and typefaces (static TTF cuts in /og/fonts).

export const ogSize = { width: 1200, height: 630 };

const c = {
  bone: '#f1eee7',
  ink: '#1d1b18',
  muted: '#6b665e',
  rule: '#cfc9bd',
  rust: '#9a5a45',
};

const dir = join(process.cwd(), 'og');

async function fonts() {
  const [light, italic, sans] = await Promise.all([
    readFile(join(dir, 'fonts/Newsreader-Light.ttf')),
    readFile(join(dir, 'fonts/Newsreader-LightItalic.ttf')),
    readFile(join(dir, 'fonts/InstrumentSans-Medium.ttf')),
  ]);
  return [
    { name: 'Newsreader', data: light, weight: 300 as const, style: 'normal' as const },
    { name: 'Newsreader', data: italic, weight: 300 as const, style: 'italic' as const },
    { name: 'Instrument Sans', data: sans, weight: 500 as const, style: 'normal' as const },
  ];
}

const label = {
  fontFamily: 'Instrument Sans',
  fontSize: 20,
  letterSpacing: 3,
  textTransform: 'uppercase' as const,
  color: c.muted,
};

const host = site.url.replace(/^https?:\/\//, '');

export async function homeOgImage() {
  const portrait = await readFile(join(dir, 'portrait.jpg'));
  const src = `data:image/jpeg;base64,${portrait.toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: c.bone, color: c.ink }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '56px 64px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...label }}>
            <div style={{ width: 9, height: 9, borderRadius: 9, background: c.rust }} />
            {`${site.role} · ${site.company}`}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Newsreader', fontSize: 168, lineHeight: 0.86, letterSpacing: -7 }}>
            <div style={{ display: 'flex' }}>Harsh</div>
            <div style={{ display: 'flex', paddingLeft: 150 }}>
              Dutt<span style={{ color: c.rust }}>.</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: 40, letterSpacing: -0.8 }}>
              Software Engineer
              <span style={{ color: c.rust, margin: '0 16px' }}>|</span>
              <span style={{ fontStyle: 'italic' }}>Backend &amp; Distributed Systems</span>
            </div>
            <div style={{ display: 'flex', ...label, fontSize: 18 }}>{host}</div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={400} height={630} alt="" style={{ objectFit: 'cover' }} />
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}

export async function caseStudyOgImage(cs: CaseStudy) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: c.bone,
          color: c.ink,
          padding: '56px 64px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', ...label }}>
          <div style={{ display: 'flex' }}>{`Case study ${cs.no} · ${cs.kicker}`}</div>
          <div style={{ display: 'flex', color: c.ink }}>{site.name}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 48 }}>
          <div
            style={{
              display: 'flex',
              fontFamily: 'Newsreader',
              fontSize: 96,
              lineHeight: 0.98,
              letterSpacing: -3.5,
              maxWidth: 900,
            }}
          >
            {cs.title}
          </div>
          <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: 150, lineHeight: 0.8, color: c.rule, letterSpacing: -6 }}>
            {cs.no}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            borderTop: `1.5px solid ${c.ink}`,
            paddingTop: 22,
          }}
        >
          <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: 32 }}>
            Software Engineer
            <span style={{ color: c.rust, margin: '0 14px' }}>|</span>
            <span style={{ fontStyle: 'italic' }}>Backend &amp; Distributed Systems</span>
          </div>
          <div style={{ display: 'flex', ...label, fontSize: 18 }}>{host}</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
