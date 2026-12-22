import type { Metadata } from 'next';
import { Contact } from '@/components/Contact';
import { OffTheClock } from '@/components/OffTheClock';
import { site } from '@/content/portfolio';
import { jsonLdScript, simplePageJsonLd } from '@/lib/seo';
import styles from '../work/[slug]/page.module.css';

const title = 'Off the Clock: Mountains, Travel and Photographs';
const description =
  'Away from engineering: mountains, beaches and scenic islands, music, running and the gym. Photographs by Harsh Dutt.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/off-the-clock' },
  openGraph: {
    type: 'website',
    url: '/off-the-clock',
    title: `${title} | ${site.name}`,
    description,
    siteName: site.name,
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image', title: `${title} | ${site.name}`, description },
};

export default function OffTheClockPage() {
  return (
    <main id="main" className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(simplePageJsonLd({ path: '/off-the-clock', name: title, description, crumb: 'Off the Clock' })),
        }}
      />
      <nav className={`wrap ${styles.crumbs}`} aria-label="Breadcrumb">
        <ol>
          <li>
            <a href="/">{site.name}</a>
          </li>
          <li aria-current="page">Off the Clock</li>
        </ol>
      </nav>
      <OffTheClock />
      <Contact />
    </main>
  );
}
