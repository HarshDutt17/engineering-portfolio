import { education, experience } from '@/content/profile';
import { links, site } from '@/content/site';
import type { CaseStudy } from '@/content/work';
import portrait from '@/public/images/harsh-dutt-portrait.jpg';

/**
 * Only the production deployment may be indexed. On Vercel, preview and
 * development builds get `noindex` through metadata (robots.txt stays open,
 * because blocking crawling would stop crawlers from ever seeing the noindex).
 * Off Vercel (local `next build` and other hosts) production builds are indexable.
 */
export const isIndexable = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === 'production'
  : process.env.NODE_ENV === 'production';

/**
 * Absolute URL on the canonical production host. The homepage is written without a
 * trailing slash everywhere (canonical, sitemap, JSON-LD), matching Next's output.
 */
export const absoluteUrl = (path = '/') =>
  path === '/' ? site.url : `${site.url}${path.startsWith('/') ? path : `/${path}`}`;

export const workPath = (slug: string) => `/work/${slug}`;

const ids = {
  person: absoluteUrl('/#person'),
  website: absoluteUrl('/#website'),
  profile: absoluteUrl('/#profilepage'),
};

const sameAs = links.filter((l) => l.href.startsWith('https://')).map((l) => l.href);

const currentRole = experience[0].roles[0];

/** Skills listed on the résumé. Nothing here goes beyond it. */
const knowsAbout = [
  'Backend engineering',
  'Distributed systems',
  'Event-driven architecture',
  'Microservices',
  'Java',
  'Spring Boot',
  'Python',
  'PostgreSQL',
  'Kafka',
  'Redis',
  'Elasticsearch',
  'AWS',
];

function personNode() {
  return {
    '@type': 'Person',
    '@id': ids.person,
    name: site.name,
    givenName: 'Harsh',
    familyName: 'Dutt',
    url: absoluteUrl('/'),
    image: absoluteUrl(portrait.src),
    jobTitle: currentRole.title,
    description: site.description,
    worksFor: { '@type': 'Organization', name: 'Arcesium', url: 'https://www.arcesium.com' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: education.school },
    address: { '@type': 'PostalAddress', addressLocality: 'Gurugram', addressRegion: 'Haryana', addressCountry: 'IN' },
    knowsAbout,
    sameAs,
  };
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': ids.website,
    url: absoluteUrl('/'),
    name: site.name,
    description: site.description,
    inLanguage: 'en',
    publisher: { '@id': ids.person },
  };
}

/** Homepage: a ProfilePage about the Person, inside the WebSite. */
export function homeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode(),
      websiteNode(),
      {
        '@type': 'ProfilePage',
        '@id': ids.profile,
        url: absoluteUrl('/'),
        name: site.title,
        description: site.description,
        inLanguage: 'en',
        isPartOf: { '@id': ids.website },
        mainEntity: { '@id': ids.person },
        about: { '@id': ids.person },
        dateModified: site.updated,
        primaryImageOfPage: { '@type': 'ImageObject', url: absoluteUrl(portrait.src) },
      },
    ],
  };
}

/** Case-study page: a TechArticle by the Person, plus breadcrumbs. */
export function caseStudyJsonLd(cs: CaseStudy) {
  const url = absoluteUrl(workPath(cs.id));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${url}#article`,
        url,
        headline: cs.title,
        name: cs.seoTitle,
        description: cs.seoDescription,
        inLanguage: 'en',
        dateModified: cs.updated,
        image: `${url}/opengraph-image`,
        author: { '@type': 'Person', '@id': ids.person, name: site.name, url: absoluteUrl('/') },
        isPartOf: { '@type': 'WebSite', '@id': ids.website, url: absoluteUrl('/'), name: site.name },
        mainEntityOfPage: url,
        keywords: cs.stack.join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: cs.short, item: url },
        ],
      },
    ],
  };
}

/** A plain page about the Person (e.g. /off-the-clock), with breadcrumbs. */
export function simplePageJsonLd({ path, name, description, crumb }: { path: string; name: string; description: string; crumb: string }) {
  const url = absoluteUrl(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name,
        description,
        inLanguage: 'en',
        about: { '@type': 'Person', '@id': ids.person, name: site.name, url: absoluteUrl('/') },
        isPartOf: { '@type': 'WebSite', '@id': ids.website, url: absoluteUrl('/'), name: site.name },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: crumb, item: url },
        ],
      },
    ],
  };
}

/** Serialise JSON-LD safely for a <script> tag. */
export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
