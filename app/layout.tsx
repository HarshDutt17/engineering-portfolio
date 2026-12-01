import type { Metadata, Viewport } from 'next';
import { Caveat, Instrument_Sans, JetBrains_Mono, Newsreader } from 'next/font/google';
import { site } from '@/content/site';
import { Cursor } from '@/components/Cursor';
import { Bats } from '@/components/gotham/Bats';
import { SpiderLayer } from '@/components/spider/SpiderLayer';
import { ThemeDiscovery } from '@/components/ThemeDiscovery';
import { MotionController } from '@/components/MotionController';
import { Nav } from '@/components/Nav';
import { ScrollEffects } from '@/components/ScrollEffects';
import { isIndexable } from '@/lib/seo';
import './globals.css';
import './rose.css';
import './gotham.css';
import './spider.css';
import './gallery.css';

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
  // Only small captions use it, and its fallback is metric-matched, so it needn't
  // compete with the page's critical requests on a slow connection.
  preload: false,
});

// Rose Riot's handwriting. Not preloaded: only that theme uses it.
const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-hand',
  display: 'swap',
  preload: false,
});

const googleVerification = process.env.GOOGLE_SITE_VERIFICATION;
const bingVerification = process.env.BING_SITE_VERIFICATION;

// Site-wide defaults. Pages override title, description, canonical and Open Graph.
// Open Graph / Twitter images come from the opengraph-image / twitter-image files.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.title,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'profile',
    url: '/',
    title: site.title,
    description: site.description,
    siteName: site.name,
    locale: 'en_IN',
    firstName: 'Harsh',
    lastName: 'Dutt',
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
  },
  robots: isIndexable
    ? {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
      }
    : { index: false, follow: false },
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification ? { other: { 'msvalidate.01': bingVerification } } : {}),
        },
      }
    : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1eee7' },
    { media: '(prefers-color-scheme: dark)', color: '#272622' },
  ],
  width: 'device-width',
  initialScale: 1,
};

// Runs before first paint: enables JS-only styles, applies the theme (a ?theme=
// link for this page view, else the visitor's saved choice, else Gallery), and
// marks a first visit (no saved choice) with html.discover, which opens the
// theme discovery screen (never for ?theme= links or crawlers), decides whether motion is allowed and skips the intro
// on repeat visits. Nothing flashes the wrong theme.
// 'fine' = a mouse or trackpad (custom cursor); 'gl' = desktop that gets the live
// WebGL sculpture rather than its still image.
const boot = `(function(){try{var d=document.documentElement;d.classList.add('js');
var ok=function(v){return v==='light'||v==='dark'||v==='rose'||v==='gotham'||v==='spider'},q=new URLSearchParams(location.search).get('theme'),s=localStorage.getItem('theme'),t=ok(q)?q:ok(s)?s:'light';d.dataset.theme=t;
if(!ok(q)&&!ok(s)&&!/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent)){d.classList.add('discover')}
var off=localStorage.getItem('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
if(off){d.dataset.motion='off'}else{d.classList.add('motion')}
var fine=matchMedia('(hover: hover) and (pointer: fine)').matches,c=navigator.connection;
if(fine){d.classList.add('fine')}
if(fine&&window.WebGL2RenderingContext&&!(c&&c.saveData)&&!((navigator.deviceMemory||8)<4)){d.classList.add('gl')}
if(sessionStorage.getItem('seen')){d.classList.add('seen')}else{sessionStorage.setItem('seen','1')}
var skip=function(e){if(e.viewTransition&&localStorage.getItem('motion')==='off')e.viewTransition.skipTransition()};addEventListener('pageswap',skip);addEventListener('pagereveal',skip)}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${instrument.variable} ${jetbrains.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Nav />
        {children}
        <MotionController />
        <ScrollEffects />
        <Cursor />
        <Bats />
        <SpiderLayer />
        <ThemeDiscovery />
      </body>
    </html>
  );
}
