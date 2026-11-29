import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

// Crawling is open everywhere, including CSS, JS and images. Indexing is controlled
// per deployment with the robots meta tag (see isIndexable in lib/seo.ts), so a
// preview's `noindex` stays visible to crawlers instead of being hidden by a Disallow.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
