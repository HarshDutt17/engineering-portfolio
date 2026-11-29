import type { StaticImageData } from 'next/image';
import p01 from '@/public/images/otc/sunset-mountain-ridge.jpg';
import p02 from '@/public/images/otc/storm-clouds-snow-peaks.jpg';
import p03 from '@/public/images/otc/limestone-cove-turquoise-water.jpg';
import p04 from '@/public/images/otc/beach-at-sunset.jpg';
import p05 from '@/public/images/otc/harsh-dutt-mountain-trail.jpg';
import p06 from '@/public/images/otc/white-water-river.jpg';
import p07 from '@/public/images/otc/snowline-rocky-peak.jpg';

// Off the Clock plates. Captions describe only what is in the frame. Add a place
// in `place` once Harsh confirms where each was taken; it renders after the caption.
// Originals live in /assets/otc (git-ignored). The web copies have all metadata,
// including GPS, stripped.

export type Plate = {
  src: StaticImageData;
  alt: string;
  caption: string;
  place?: string;
};

export const plates: Plate[] = [
  {
    src: p05,
    alt: 'Harsh on a grassy mountainside with a trekking pole, forested ridges and snow peaks behind',
    caption: 'On the trail',
  },
  {
    src: p02,
    alt: 'Jagged snow-covered peaks half hidden in storm clouds',
    caption: 'Weather coming in',
  },
  {
    src: p01,
    alt: 'The sun setting behind a snow-streaked mountain ridge',
    caption: 'Last light on the ridge',
  },
  {
    src: p03,
    alt: 'Turquoise water between steep limestone cliffs, with boats moored in the cove',
    caption: 'Limestone and clear water',
  },
  {
    src: p04,
    alt: 'An empty beach of rippled sand at sunset, waves breaking under an orange sky',
    caption: 'Sand, sea, end of the day',
  },
  {
    src: p06,
    alt: 'White water rushing between boulders, seen from a wooden footbridge',
    caption: 'White water',
  },
  {
    src: p07,
    alt: 'A dark rocky peak rising from a snowfield into low cloud',
    caption: 'Snowline',
  },
];
