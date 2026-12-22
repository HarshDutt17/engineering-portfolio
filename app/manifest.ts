import type { MetadataRoute } from 'next';
import { site } from '@/content/portfolio';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name}, ${site.headline}`,
    short_name: site.name,
    description: site.description,
    start_url: '/',
    display: 'browser',
    background_color: '#f1eee7',
    theme_color: '#f1eee7',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  };
}
