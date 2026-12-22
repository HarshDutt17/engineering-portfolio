import { work } from '@/content/portfolio';
import { caseStudyOgImage, ogSize } from '@/lib/og';

export const alt = 'Case study by Harsh Dutt, Software Engineer: Backend & Distributed Systems';
export const size = ogSize;
export const contentType = 'image/png';

export function generateStaticParams() {
  return work.map((cs) => ({ slug: cs.id }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cs = work.find((w) => w.id === slug) ?? work[0];
  return caseStudyOgImage(cs);
}
