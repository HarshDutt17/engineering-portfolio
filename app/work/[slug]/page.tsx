import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CaseStudy } from '@/components/CaseStudy';
import { Contact } from '@/components/Contact';
import { site } from '@/content/site';
import { work } from '@/content/work';
import { caseStudyJsonLd, jsonLdScript, workPath } from '@/lib/seo';
import styles from './page.module.css';

type Params = { slug: string };

// Only the four case studies exist; anything else is a real 404.
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return work.map((cs) => ({ slug: cs.id }));
}

const find = (slug: string) => work.find((cs) => cs.id === slug);

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const cs = find((await params).slug);
  if (!cs) return {};
  const path = workPath(cs.id);
  return {
    title: cs.seoTitle,
    description: cs.seoDescription,
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      url: path,
      title: `${cs.seoTitle} | ${site.name}`,
      description: cs.seoDescription,
      siteName: site.name,
      locale: 'en_IN',
      authors: [site.url],
      modifiedTime: cs.updated,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cs.seoTitle} | ${site.name}`,
      description: cs.seoDescription,
    },
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const cs = find((await params).slug);
  if (!cs) notFound();

  const index = work.indexOf(cs);
  const others = work.filter((w) => w !== cs);
  const next = work[(index + 1) % work.length];

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(caseStudyJsonLd(cs)) }} />

      <nav className={`wrap ${styles.crumbs}`} aria-label="Breadcrumb">
        <ol>
          <li>
            <a href="/">{site.name}</a>
          </li>
          <li>
            <a href="/#work">Selected Work</a>
          </li>
          <li aria-current="page">{cs.short}</li>
        </ol>
      </nav>

      <CaseStudy cs={cs} variant="full" />

      <section className={`wrap ${styles.more}`} aria-labelledby="more-title">
        <h2 id="more-title" className="label">
          More case studies
        </h2>
        <a href={workPath(next.id)} className={styles.next} data-cursor="Next ↗">
          <span className={`num ${styles.nextNo}`}>Next · {next.no}</span>
          <span className={`display ${styles.nextTitle}`}>{next.title}</span>
          <span className={styles.nextKicker}>{next.kicker}</span>
        </a>
        <ul className={styles.list}>
          {others.map((o) => (
            <li key={o.id}>
              <a href={workPath(o.id)} data-cursor="View ↗">
                <span className={`num ${styles.listNo}`}>{o.no}</span>
                <span className={styles.listTitle}>{o.short}</span>
                <span className={styles.listKicker}>{o.kicker}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className={styles.back}>
          <a href="/#ledger" className="link-line">
            See the full experience ledger
          </a>
          <a href="/" className="link-line">
            Back to the homepage
          </a>
        </p>
      </section>

      <Contact />
    </main>
  );
}
