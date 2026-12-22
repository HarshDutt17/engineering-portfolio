/**
 * The portfolio's single source of truth, and the only content module components
 * import from. Every theme renders this same data; themes may rearrange or restyle
 * it, never restate it. (Photographs are separate, in photos.ts, because they carry
 * image files.)
 *
 *   site.ts      identity, contact, links, navigation
 *   sections.ts  headings, introductions and short phrases
 *   profile.ts   experience, education, reliability, about, skills, achievements
 *   work.ts      case studies            diagrams.ts  their architecture diagrams
 *
 * There are no certifications in the source material, so there is no such field.
 */

import { about, achievements, education, experience, expertise, offTheClock, reliability, skills } from './profile';
import { hero, intro, sections, themesOfWork } from './sections';
import { chapters, links, navLinks, site, vscodeEdition } from './site';
import { work } from './work';

export * from './profile';
export * from './sections';
export * from './site';
export * from './work';

export const portfolio = {
  profile: site,
  hero,
  intro,
  about,
  experience,
  projects: work,
  skills,
  expertise,
  education,
  achievements,
  reliability,
  contact: { email: site.email, resume: site.resume, availability: site.availability, links, otherEdition: vscodeEdition },
  navigation: { chapters, primary: navLinks },
  sections,
  themesOfWork,
  offTheClock,
} as const;

export type Portfolio = typeof portfolio;
