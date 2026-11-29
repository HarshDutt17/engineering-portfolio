import { homeOgImage, ogSize } from '@/lib/og';

export const alt = 'Harsh Dutt, Software Engineer: Backend & Distributed Systems';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return homeOgImage();
}
