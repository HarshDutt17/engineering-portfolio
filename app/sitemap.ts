import type { MetadataRoute } from 'next';
import { offTheClock } from '@/content/profile';
import { site } from '@/content/site';
import { work } from '@/content/work';
import { absoluteUrl, workPath } from '@/lib/seo';

// Every public, canonical, indexable URL. Case studies are added automatically
// from content/work.ts. lastModified comes from the content's own `updated` dates,
// never from the build time.
export default function sitemap(): MetadataRoute.Sitemap {
  const latest = [site.updated, ...work.map((cs) => cs.updated)].sort().at(-1)!;

  return [
    {
      url: absoluteUrl('/'),
      lastModified: latest,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: absoluteUrl('/off-the-clock'),
      lastModified: offTheClock.updated,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    ...work.map((cs) => ({
      url: absoluteUrl(workPath(cs.id)),
      lastModified: cs.updated,
      changeFrequency: 'yearly' as const,
      priority: 0.8,
    })),
  ];
}
