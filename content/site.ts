// Single source of truth for identity, links and navigation.
// Source: résumé (Harsh_SDE, Nov 2026) + answers given during discovery.

export const site = {
  name: 'Harsh Dutt',
  givenName: 'Harsh',
  familyName: 'Dutt',
  role: 'Software Engineer II',
  company: 'Arcesium',
  companyUrl: 'https://www.arcesium.com',
  location: 'Gurugram, India',
  address: { city: 'Gurugram', region: 'Haryana', country: 'IN' },
  timeZone: 'Asia/Kolkata',
  // Production URL (override with NEXT_PUBLIC_SITE_URL for previews).
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://hx4sh.vercel.app').replace(/\/+$/, ''),
  /** ISO date the homepage content last changed. Drives sitemap lastModified. */
  updated: '2026-11-29',
  title: 'Harsh Dutt | Software Engineer, Backend & Distributed Systems',
  headline: 'Software Engineer, Backend & Distributed Systems',
  email: 'harshdatt17@gmail.com',
  resume: '/resume.pdf',
  description:
    'Harsh Dutt is a software engineer at Arcesium building backend and distributed systems. Case studies on data ingestion, job scheduling and reliable platforms.',
  availability:
    'Open to backend and distributed systems engineering opportunities. Based in India, open to relocating.',
} as const;

export const links = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/harshdutt17/', handle: 'in/harshdutt17' },
  { label: 'GitHub', href: 'https://github.com/HarshDutt17', handle: 'HarshDutt17' },
  { label: 'LeetCode', href: 'https://leetcode.com/u/harshdutt', handle: 'u/harshdutt' },
  { label: 'Résumé', href: '/resume.pdf', handle: 'PDF, 1 page' },
] as const;

// The previous portfolio, styled as a VS Code workspace.
export const vscodeEdition = {
  label: 'VS Code edition',
  href: 'https://hx4sh-vs.vercel.app',
  note: 'The same résumé, as an IDE',
} as const;

export const chapters = [
  { id: 'ledger', no: '01', label: 'Experience' },
  { id: 'work', no: '02', label: 'Selected Work' },
  { id: 'on-call', no: '03', label: 'On Call' },
  { id: 'about', no: '04', label: 'About' },
  { id: 'contact', no: '05', label: 'Contact' },
] as const;

export const chapterNo = (id: (typeof chapters)[number]['id']) => chapters.find((c) => c.id === id)!.no;

export const navLinks = [
  { id: 'ledger', label: 'Experience' },
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
] as const;
