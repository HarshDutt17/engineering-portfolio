import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ThemePreview } from './ThemePreview';

// Development only: the three themes side by side, section by section.
export const metadata: Metadata = { title: 'Theme preview', robots: { index: false, follow: false } };

export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <ThemePreview />;
}
