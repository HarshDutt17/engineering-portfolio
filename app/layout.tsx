import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, JetBrains_Mono, Newsreader } from 'next/font/google';
import { site } from '@/content/site';
import { MotionController } from '@/components/MotionController';
import { Nav } from '@/components/Nav';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-newsreader',
  display: 'swap',
});

const instrument = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}, Software Engineer`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  authors: [{ name: site.name }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'profile',
    title: `${site.name}, Software Engineer`,
    description: site.description,
    siteName: site.name,
    locale: 'en_IN',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: site.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${site.name}, Software Engineer`,
    description: site.description,
    images: ['/og.jpg'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1eee7' },
    { media: '(prefers-color-scheme: dark)', color: '#272622' },
  ],
  width: 'device-width',
  initialScale: 1,
};

// Runs before first paint: enables JS-only styles, applies the theme (saved choice,
// else the OS preference), decides whether motion is allowed and skips the intro
// on repeat visits. Nothing flashes the wrong theme.
const boot = `(function(){try{var d=document.documentElement;d.classList.add('js');
var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.dataset.theme=t;
var off=localStorage.getItem('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
if(off){d.dataset.motion='off'}else{d.classList.add('motion')}
if(sessionStorage.getItem('seen')){d.classList.add('seen')}else{sessionStorage.setItem('seen','1')}}catch(e){}})();`;

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  jobTitle: site.role,
  worksFor: { '@type': 'Organization', name: site.company },
  url: site.url,
  sameAs: ['https://www.linkedin.com/in/harshdutt17/', 'https://github.com/HarshDutt17'],
  alumniOf: 'Punjab Engineering College',
  address: { '@type': 'PostalAddress', addressLocality: 'Gurugram', addressCountry: 'IN' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${instrument.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Nav />
        {children}
        <MotionController />
      </body>
    </html>
  );
}
