// Experience, reliability, about and personal content.
// Sources: résumé (Nov 2026) and the refined questionnaire answers (Nov 2026).
// {{braces}} = unconfirmed draft copy (see work.ts).

export type Role = {
  title: string;
  start: string;
  end: string;
  startISO: string;
  endISO?: string;
  scope: string;
  /** Short, scannable contributions. `href` links to the fuller story (case study or chapter). */
  points: { text: string; href?: string }[];
};

export type Employer = {
  company: string;
  note?: string;
  location: string;
  roles: Role[];
};

export const experience: Employer[] = [
  {
    company: 'Arcesium',
    location: 'Gurugram',
    roles: [
      {
        title: 'Software Engineer II',
        start: 'Jul 2026',
        end: 'Present',
        startISO: '2026-07',
        scope: 'Vendor integrations, credential security and market-data ingestion. Mentors engineers and leads cross-team designs.',
        points: [
          {
            text: 'Designed and engineered a centralized vendor credential management platform with envelope encryption, connection-test-gated activation and version rollback. Rolled out 13 credential groups across 62 production namespaces and 100+ vendor accounts with zero fetch errors.',
            href: '/work/vendor-credential-platform',
          },
          {
            text: 'Architected an asynchronous, event-driven market data ingestion pipeline in Java and Spring Boot across 6+ vendor feeds, processing 5M+ daily securities and corporate actions. Replaced synchronous polling with Kafka queues, reducing ingestion latency to sub-second, cutting batch recovery to under 5 minutes, and decreasing data tickets by 80%.',
            href: '/work/asynchronous-ingestion',
          },
          {
            text: 'Mentored 2 junior engineers through onboarding, production debugging and design reviews, and led the technical design of cross-team platform initiatives.',
          },
        ],
      },
      {
        title: 'Software Engineer',
        start: 'Jul 2024',
        end: 'Jul 2026',
        startISO: '2024-07',
        endISO: '2026-07',
        scope: 'Job scheduling, LLM-assisted operations and production reliability.',
        points: [
          {
            text: 'Designed and built a distributed, multi-tenant job orchestration platform with dynamic scheduling. Migrated 2,200+ production workflows with zero downtime, enabling clients to manage jobs independently and reducing engineering support tickets by 38%.',
            href: '/work/job-scheduling',
          },
          {
            text: 'Built an LLM-assisted operations workflow with Claude and MCP that prepares routine changes for review and triages investigations. Adopted by 7 teams.',
            href: '/work/llm-assisted-operations',
          },
          {
            text: 'Incident response and production reliability: recovering fast, then making the fix permanent.',
            href: '/#on-call',
          },
          {
            text: 'Migrated legacy feed pipelines to Bloomberg Data License Plus with feature-flagged traffic shifting and client-level rollback, with zero production downtime.',
          },
        ],
      },
    ],
  },
  {
    company: 'STGI Technologies',
    location: 'Panchkula',
    roles: [
      {
        title: 'Software Engineer Intern',
        start: 'Jul 2023',
        end: 'Apr 2024',
        startISO: '2023-07',
        endISO: '2024-04',
        scope: 'Applied machine learning for a US SBA loan origination system.',
        points: [
          { text: 'Engineered an automated document classification pipeline (YOLO + SVM) with scalable inference endpoints on AWS SageMaker, eliminating 1,250+ hours a year of manual document processing.' },
        ],
      },
    ],
  },
  {
    company: 'Arcesium',
    note: 'Internship',
    location: 'Gurugram',
    roles: [
      {
        title: 'Software Engineer Intern',
        start: 'May 2023',
        end: 'Jul 2023',
        startISO: '2023-05',
        endISO: '2023-07',
        scope: 'Caching and database performance for a high-throughput financial rules engine.',
        points: [
          { text: 'Built a distributed look-aside cache on Hazelcast with partitioned cluster lookups, cutting API latency by 64% (200 ms to under 90 ms) at 160+ TPS peak load.' },
          { text: 'Eliminated N+1 query amplification and introduced transactional batching, reducing peak PostgreSQL CPU by 21% without scaling out.' },
        ],
      },
    ],
  },
];

export const education = {
  school: 'Punjab Engineering College',
  degree: 'B.Tech, Computer Science and Engineering',
  location: 'Chandigarh',
  detail: 'CGPA 8.79 / 10',
  startISO: '2020-12',
  endISO: '2024-05',
  start: 'Dec 2020',
  end: 'May 2024',
};

export const reliability = {
  lede: 'Reliability is the part of the job nobody sees until it fails. I’ve led investigations into more than 150 P0 and P1 production incidents, keeping mean time to recovery under 30 minutes. I treat each one as two jobs: recover now, then change the system so it can’t fail the same way again.',
  figures: [
    { value: '150+', label: 'P0/P1 incidents investigated' },
    { value: '< 30 min', label: 'MTTR' },
    { value: '−35%', label: 'recurring incidents' },
  ],
  incidents: [
    {
      title: 'Retries that made the throttling worse',
      symptom:
        'A vendor rate-limit event delayed a client’s reference-data load by several hours. Our authentication path retried without backoff and re-authenticated on every attempt, adding traffic while the vendor was already throttling us.',
      recovery:
        'Recovered the batch with the platform reliability team once the vendor came back, and told the client when it was safe to resume so they wouldn’t hit the limit again straight away.',
      prevention: 'Token caching and retry backoff, so retries stop compounding a vendor-side throttle.',
    },
    {
      title: 'Five hours instead of twenty-five minutes',
      symptom:
        'Monitoring flagged slow scheduled jobs in two environments. In one, an undersized worker pool had stretched a set of jobs from about 25 minutes to about five hours. The second alert turned out to be unrelated.',
      recovery: 'Separated the two problems, and used the execution evidence to justify a worker-pool increase.',
      prevention: 'Fixed the unrelated alert’s condition so it stopped paging falsely and only fired for what it was meant to catch.',
    },
    {
      title: 'The wrong credential, undone in one step',
      symptom: 'A vendor connection failed after an incorrect credential was activated for a client.',
      recovery:
        'Because credential versions are immutable, I reactivated the previous known-good version through the rollback path. Nobody had to edit the secret store by hand.',
      prevention: 'A connection-test gate, so no credential becomes active until the vendor connection is verified.',
    },
  ],
  safeguards: [
    'Feature-flagged rollouts, off by default, enabled one environment at a time',
    'Reconciliation mode that compares old and new values and alerts per environment',
    'Startup self-checks for required keys and secrets',
    'API-side schedule validation that rejects bad input with a clear 4xx',
    'Vendor connection tests before credential activation',
    'Retry policies with backoff, and monitoring on vendor interactions',
    'Monitoring defined as code and back-tested against historical data',
  ],
};

export const about = {
  lede: 'I’m a software engineer at Arcesium. I work on the market and reference data systems that investment managers rely on: vendor integrations, credentials, ingestion, and the scheduling that keeps recurring data workflows running.',
  body: [
    'In practice that means validation at the boundary, rollouts that can be reversed, and retries and recovery that are safe to run. When an operational workflow keeps repeating, I look for ways to automate the routine path and give people enough self-service control that they don’t need an engineer for every change.',
    'I like to own a problem through production: understand the operational pain, make the change, watch how it behaves under real conditions, and close the loop with the safeguards or tooling that stop it coming back.',
    'Before Arcesium I studied computer science at Punjab Engineering College, and spent a good share of it on competitive programming¹ and hackathons².',
  ],
  workingSet:
    'Java, Python, C++, JavaScript and SQL. Spring Boot, PostgreSQL, Redis, Kafka, Hazelcast and Elasticsearch/OpenSearch. AWS, GCP, Docker and Linux. React and Vue when the interface matters.',
  notes: [
    'LeetCode Knight (peak rating 1969). Global Rank 1 of 20,000+ in the CodeChef May Long Challenge.',
    'First place, J.P. Morgan Chase Code for Good 2023. Winner, Codeblooded 4.0 (24-hour hackathon). Finalist, Smart India Hackathon.',
  ],
};

// Off the Clock: interests confirmed by Harsh. Photographs live in content/photos.ts.
export const offTheClock = {
  updated: '2026-11-29',
  intro: 'Mountains, beaches and scenic islands whenever I can get to them. Music, the gym and running the rest of the time.',
  items: [
    { word: 'Mountains', meta: 'Hiking', align: 'start' },
    { word: 'Beaches', meta: 'Travel', align: 'end' },
    { word: 'Islands', meta: 'Travel, the scenic kind', align: 'centre' },
    { word: 'Music', meta: '', align: 'start' },
    { word: 'Running', meta: 'Endurance', align: 'end' },
    { word: 'The gym', meta: 'Strength', align: 'centre' },
  ] as const,
};

/** The working set, grouped. Same facts as about.workingSet and about.body; update them together. */
export type SkillGroup = { name: string; items: string[] };

export const skills: SkillGroup[] = [
  {
    name: 'Backend engineering',
    items: ['Validation at the boundary', 'Rollouts that can be reversed', 'Retries and recovery that are safe to run', 'Self-service tooling'],
  },
  { name: 'Distributed systems', items: ['Kafka', 'Hazelcast', 'Event-driven ingestion'] },
  { name: 'Data & storage', items: ['PostgreSQL', 'Redis', 'Elasticsearch / OpenSearch', 'SQL'] },
  { name: 'Infrastructure & cloud', items: ['AWS', 'GCP', 'Docker', 'Linux'] },
  { name: 'Languages & frameworks', items: ['Java', 'Python', 'C++', 'JavaScript', 'Spring Boot', 'React', 'Vue'] },
];

/** Skills listed on the résumé, for structured data. Nothing here goes beyond it. */
export const expertise = [
  'Backend engineering',
  'Distributed systems',
  'Event-driven architecture',
  'Microservices',
  'Java',
  'Spring Boot',
  'Python',
  'PostgreSQL',
  'Kafka',
  'Redis',
  'Elasticsearch',
  'AWS',
];

/** about.notes, one distinction per entry; update them together. */
export type Achievement = { title: string; detail: string; kind: string; year?: string };

export const achievements: Achievement[] = [
  { title: 'Global Rank 1', detail: 'CodeChef May Long Challenge, of 20,000+', kind: 'Competitive programming' },
  { title: 'LeetCode Knight', detail: 'Peak rating 1969', kind: 'Competitive programming' },
  { title: 'First place', detail: 'J.P. Morgan Chase Code for Good', kind: 'Hackathon', year: '2023' },
  { title: 'Winner', detail: 'Codeblooded 4.0, a 24-hour hackathon', kind: 'Hackathon' },
  { title: 'Finalist', detail: 'Smart India Hackathon', kind: 'Hackathon' },
];
