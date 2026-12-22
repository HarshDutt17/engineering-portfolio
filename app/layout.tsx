import type { Metadata, Viewport } from 'next';
import { Caveat, Instrument_Sans, JetBrains_Mono, Newsreader, Saira } from 'next/font/google';
import { site } from '@/content/portfolio';
import { Curtain } from '@/components/Curtain';
import { Cursor } from '@/components/Cursor';
import { Bats } from '@/components/gotham/Bats';
import { SpiderLayer } from '@/components/spider/SpiderLayer';
import { ThemeDiscovery } from '@/components/ThemeDiscovery';
import { MotionController } from '@/components/MotionController';
import { Nav } from '@/components/Nav';
import { ScrollEffects } from '@/components/ScrollEffects';
import { bootScript } from '@/lib/boot';
import { isIndexable } from '@/lib/seo';
import './globals.css';
import './rose.css';
import './gotham.css';
import './spider.css';
import './gallery.css';
import './monolith.css';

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

// Dark's display face: squared curves, as if milled. Not preloaded: only that theme uses it.
const saira = Saira({
  subsets: ['latin'],
  variable: '--font-saira',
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
    { media: '(prefers-color-scheme: dark)', color: '#101112' },
  ],
  width: 'device-width',
  initialScale: 1,
};



export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${instrument.variable} ${jetbrains.variable} ${caveat.variable} ${saira.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Curtain />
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
