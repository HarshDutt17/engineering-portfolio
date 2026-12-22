import type { CaseStudy } from '@/content/portfolio';
import type { SetName } from '@/lib/spider/sets';

type Shot = { name: SetName; still?: string; zoom?: number; x?: number; y?: number };

/** Each case study's dimension: its splash, and how it is framed as a panel in the index. */
export const WORLDS: Record<CaseStudy['layout'], { splash: Shot; cover: Shot }> = {
  left: { splash: { name: 'vault', x: 0.765 }, cover: { name: 'vault', still: 'vault-cover', x: 0.66, y: 0.42, zoom: 0.95 } },
  right: { splash: { name: 'stream' }, cover: { name: 'stream', still: 'stream-cover', x: 0.4, y: 0.4, zoom: 1 } },
  split: { splash: { name: 'clock' }, cover: { name: 'clock', still: 'clock-cover', x: 0.6, y: 0.46, zoom: 0.82 } },
  centre: { splash: { name: 'gates', y: 0.66 }, cover: { name: 'gates', still: 'gates-cover', x: 0.62, y: 0.36, zoom: 1.15 } },
};
