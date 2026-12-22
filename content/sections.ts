// The words around the content: section headings, introductions and short phrases.
// *asterisks* mark emphasis; each theme decides what emphasis looks like.

export const hero = {
  /** Set line by line; each word animates on its own. */
  statement: ['Making complex', 'systems work,', '*seamlessly.*'],
  portraitAlt: 'Portrait of Harsh Dutt on a terrace in Mehrauli, Delhi, at night',
  portraitPlace: 'Mehrauli, Delhi, at night.',
} as const;

export const intro = {
  lede: 'Software engineer at Arcesium. I work across backend engineering, distributed systems and platform architecture, turning complex problems into dependable software.',
  primaryAction: 'Explore selected work',
  resumeAction: 'Download résumé',
} as const;

export const sections = {
  ledger: {
    title: ['Experience'],
    lead: 'Where I’ve worked, and what I’ve built.',
    note: 'A progression through backend engineering, platform development, and increasingly complex engineering challenges.',
  },
  work: {
    title: ['Four systems,', 'told *properly.*'],
    note: 'Most engineering work disappears into a bullet point. These are the longer versions: what was broken, what I built, the decisions that mattered, and what changed.',
  },
  'on-call': {
    title: ['Software that', 'holds up at', '*3 a.m.*'],
    incidents: 'Three incidents, recovered and prevented',
    safeguards: 'Safeguards built into the services I work on',
  },
  about: {
    title: ['“I try to understand how', 'a system can *fail* before', 'deciding how it should work.”'],
    workingSet: 'Working set',
    offTheClock: 'Mountains, beaches, islands, music, running and the gym.',
    offTheClockLink: 'Photographs and the rest',
    skills: 'Technical collection',
    achievements: 'Distinctions',
  },
  contact: {
    title: ['Let’s build', 'something *durable.*'],
  },
  offTheClock: {
    title: ['Away from *the*', 'terminal.'],
  },
} as const;

/** Short phrases for decorative bands. */
export const themesOfWork = [
  'Built for complexity',
  'Designed for reliability',
  'Engineered to scale',
  'Systems thinking',
  'Backend engineering',
  'Distributed architecture',
  'Production reliability',
] as const;
