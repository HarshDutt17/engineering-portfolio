// Selected Work: editorial case studies.
//
// Sources: résumé (Nov 2026) and Harsh's refined questionnaire answers (Nov 2026).
// Where the two differ, the questionnaire wins because it is the more detailed account.
// Internal system, team and client names are kept generic on purpose.
//
// Text wrapped in {{double braces}} is unconfirmed draft copy. It renders with a dotted
// rust underline so it can't ship unnoticed. `pending` notes show in development only.

import {
  credentialsDiagram,
  ingestionDiagram,
  operationsDiagram,
  schedulingDiagram,
  type Diagram,
} from './diagrams';

export type CaseStudy = {
  /** URL slug: /work/<id>. Also the in-page anchor on the homepage. */
  id: string;
  /** <title> for the case-study page (the site name is appended by the template). */
  seoTitle: string;
  /** Meta description, at most ~160 characters. */
  seoDescription: string;
  /** ISO date this case study's content last changed. Drives sitemap lastModified. */
  updated: string;
  no: string;
  title: string;
  short: string;
  kicker: string;
  period: string;
  layout: 'left' | 'right' | 'split' | 'centre';
  thesis: string;
  problem: string;
  stakes: string;
  role: string;
  approach: string[];
  diagram: Diagram;
  decisions: { title: string; body: string }[];
  hardest?: { title: string; body: string[] };
  outcomes: { value: string; label: string }[];
  outcomeNote?: string;
  stack: string[];
  pending: string[];
};

export const work: CaseStudy[] = [
  {
    id: 'vendor-credential-platform',
    seoTitle: 'Vendor Credential Platform Case Study',
    seoDescription:
      'How vendor credentials moved from ticket-driven updates to versioned, self-service secrets with envelope encryption and connection-tested activation.',
    updated: '2026-11-29',
    no: '01',
    title: 'One place for every vendor secret',
    short: 'Vendor credential platform',
    kicker: 'Platform · Security',
    period: '2026 · Software Engineer II',
    layout: 'left',
    thesis:
      'Vendor credentials moved from engineer-run tickets to a versioned, self-service flow on a central secrets platform. Nothing goes live until it has actually connected to the vendor.',
    problem:
      'Client onboarding and every certificate or key renewal went through a support ticket. An engineer updated the credential by hand, then checked that the integration could still connect. In 2026 that added up to 70 setup and renewal tickets, about 8% of the team’s queue.',
    stakes:
      'Each ticket took roughly 2.7 engineer-hours. With every new client and vendor integration, credential handling was turning into a permanent operational dependency.',
    role:
      'I designed and delivered my team’s side of the integration end to end: the credential data model and versioning, the migration API, vendor connection tests, the self-service UI and the phased production rollout. The central secrets service itself is owned by a platform team.',
    approach: [
      'Every update becomes a new, immutable version in a central secrets store. Secrets use envelope encryption: a data key encrypts the secret, and a cloud key-management service protects that key. Input is checked against vendor-specific templates before anything is stored.',
      'Before a version can go live, the service runs a connection test against the real vendor endpoint. Activation is an atomic state transition, so an account can never have two active versions. At runtime, workloads fetch credentials on demand through short-lived, role-based access and cache them in memory. Each client environment gets its own namespaces and keys.',
      'The rollout was phased and reversible. It ran in pre-production first, then in production in waves, behind feature flags that defaulted to off. During migration, reads fell back to the legacy store, and the migration itself was idempotent, so it could be re-run safely.',
    ],
    diagram: credentialsDiagram,
    decisions: [
      {
        title: 'Envelope encryption and isolation',
        body: 'The application stores only encrypted secret material, and the cloud key service protects the data key. Each environment has its own keys and namespaces, which limits the scope of access across client environments.',
      },
      {
        title: 'Load on demand',
        body: 'Workloads fetch only the credentials a job actually needs, at runtime. Startup never depends on unrelated vendor credentials.',
      },
      {
        title: 'Verify before activation',
        body: 'Passing input validation isn’t enough. The service proves the vendor connection works first, so a bad credential is caught before it affects a scheduled job.',
      },
      {
        title: 'Immutable versions, real rollback',
        body: 'Updates never overwrite. When an incorrect credential was configured in production, we recovered by reactivating the known-good version from the UI, without touching the secret store by hand.',
      },
    ],
    hardest: {
      title: 'When a missing version looked like a broken credential',
      body: [
        'Right after migration, one vendor integration’s health check started failing. A credential group had been enabled before it had an active version. The integration treated that gap as an invalid credential for all four of its connections, not just the affected group.',
        'I traced it through the connection initialisation path and made three changes. A group with no active version now falls back to the legacy store. Credential bundles load as a single unit, so no connection can run on a partial set. Connections marked invalid are retried once their state is refreshed.',
        'One rule carried through the rest of the rollout: a partially migrated system must keep a working fallback. A value missing from the new store must never take down an integration whose legacy value still works.',
      ],
    },
    outcomes: [
      { value: '13', label: 'vendor credential groups rolled out' },
      { value: '62', label: 'production namespaces' },
      { value: '100+', label: 'vendor accounts' },
      { value: '0', label: 'credential-fetch errors' },
      { value: '65+', label: 'on-call hours a year, projected' },
    ],
    outcomeNote:
      'The 65+ hours is a projection of on-call time saved on credential renewals alone, based on the 2026 baseline of setup and renewal tickets. It is not yet a measured saving.',
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Envelope encryption (cloud KMS)'],
    pending: [],
  },
  {
    id: 'asynchronous-ingestion',
    seoTitle: 'Asynchronous Data Ingestion Case Study',
    seoDescription:
      'An asynchronous, event-driven market data pipeline on Kafka across 6+ vendor feeds: sub-second ingestion, recovery under 5 minutes, 80% fewer data tickets.',
    updated: '2026-11-29',
    no: '02',
    title: 'Market data, without the waiting',
    short: 'Asynchronous ingestion pipeline',
    kicker: 'Distributed systems · Data',
    period: '2026 · Software Engineer II',
    layout: 'right',
    thesis:
      'An asynchronous, event-driven market data ingestion pipeline across 6+ vendor feeds, with Kafka queues in place of synchronous polling.',
    problem:
      'Ingestion relied on synchronous polling of vendor feeds. Each call blocked until the vendor responded, so slow vendors and long-running batches held up everything behind them.',
    stakes:
      'The pipeline carries more than five million securities and corporate actions a day into the market and reference data systems that investment managers rely on.',
    role:
      'I architected the pipeline and built it to production in Java and Spring Boot: the ingestion API, the Kafka-based processing path, retry and recovery behaviour, schedule validation, and vendor metrics and alerting.',
    approach: [
      'Requests are accepted immediately and published to Kafka queues, so the ingestion API responds in under a second while processing happens asynchronously.',
      'Processors consume from the queues and handle each batch independently. Retries are idempotent, so a failed batch can be re-run without duplicating data, and recovery takes under five minutes instead of re-running a whole load. Polling and retry behaviour is tuned per vendor, and every vendor interaction is instrumented with metrics and alerts.',
    ],
    diagram: ingestionDiagram,
    decisions: [
      {
        title: 'Accept now, process later',
        body: 'Separating acceptance from processing is what brought ingestion latency down to sub-second.',
      },
      {
        title: 'Queues as the shock absorber',
        body: 'Kafka decouples slow or bursty vendors from the processing path, so one vendor’s delay no longer blocks the rest.',
      },
      {
        title: 'Retries that are safe by construction',
        body: 'Idempotent processing makes a retry harmless, and batch boundaries mean a failure costs one batch, not an entire load.',
      },
      {
        title: 'One policy doesn’t fit every vendor',
        body: 'Integrations have different response patterns and limits, so polling and retry behaviour is tuned per vendor rather than one aggressive policy everywhere.',
      },
    ],
    outcomes: [
      { value: '< 1 s', label: 'ingestion latency' },
      { value: '< 5 min', label: 'batch recovery' },
      { value: '−80%', label: 'data tickets' },
      { value: '5M+', label: 'securities and corporate actions daily' },
    ],
    stack: ['Java', 'Spring Boot', 'Kafka'],
    pending: [],
  },
  {
    id: 'job-scheduling',
    seoTitle: 'Multi-Tenant Job Scheduling Case Study',
    seoDescription:
      'Migrating 2,200+ legacy jobs to a multi-tenant scheduling platform with schema-driven configuration, two-sided validation and zero downtime.',
    updated: '2026-11-29',
    no: '03',
    title: 'Letting clients run their own jobs',
    short: 'Multi-tenant job scheduling',
    kicker: 'Platform engineering',
    period: '2024–2026 · Software Engineer',
    layout: 'split',
    thesis:
      'Client jobs moved from engineer-maintained configuration onto a multi-tenant scheduling platform, with validation strong enough that routine changes no longer need an engineer.',
    problem:
      'Client jobs were defined in engineer-maintained configuration and scheduled through a legacy execution service. Adding or changing a job type usually meant editing configuration and coordinating a release.',
    stakes:
      'Routine scheduling changes were slower than they needed to be, and each one added to the engineering team’s operational load.',
    role:
      'I designed and built the self-service platform end to end: job configuration in the UI, reusable presets with tenant-specific overrides, schedule validation in the API and UI, role-based permissions by schedule type, pre-schedule dependency checks, and the migration tooling that moved 2,200+ legacy jobs onto it.',
    approach: [
      'The configuration UI is server-driven. The backend supplies schedule-type definitions and parameter schemas, and the frontend renders fields from them, so form logic stays consistent across job types and a new job type needs no bespoke UI code.',
      'Validation runs on both sides of the boundary. The UI gives immediate feedback, and the API independently enforces the same rules before accepting a schedule.',
    ],
    diagram: schedulingDiagram,
    decisions: [
      {
        title: 'Server-driven configuration',
        body: 'Forms are rendered from backend schemas, so supporting a new job type is a definition change, not new UI code.',
      },
      {
        title: 'Validate on both sides',
        body: 'The UI catches mistakes early for the user, and the API enforces the rules regardless of where a request comes from.',
      },
      {
        title: 'A migration that can’t double-run',
        body: '2,200+ legacy jobs were converted by idempotent tooling. Every invocation carries an idempotency key, and sanity-checker jobs compare expected runs with actual ones so a missed execution is detected and recovered.',
      },
      {
        title: 'Presets with overrides',
        body: 'Reusable job presets cover the common case, and tenant-specific overrides cover the rest, without forking configuration per client.',
      },
    ],
    hardest: {
      title: 'Valid isn’t the same as runnable',
      body: [
        'A schedule can be syntactically perfect and still never run correctly. Calendar rules, weekday and weekend behaviour, time zones and prerequisite jobs all decide whether it will actually execute.',
        'I handled this at the configuration boundary: schedules are validated before they are created, and dependencies are checked before execution is scheduled. Users get actionable feedback straight away, instead of finding out later from a missed or delayed job.',
      ],
    },
    outcomes: [
      { value: '2,200+', label: 'legacy jobs migrated' },
      { value: '0', label: 'downtime during migration' },
      { value: '−38%', label: 'engineering support tickets' },
    ],
    stack: ['Java', 'Spring Boot', 'PostgreSQL'],
    pending: [],
  },
  {
    id: 'llm-assisted-operations',
    seoTitle: 'LLM-Assisted Operations Case Study',
    seoDescription:
      'An LLM-assisted workflow built with Claude and MCP that prepares routine changes for engineer review and triages investigations, adopted by seven teams.',
    updated: '2026-11-29',
    no: '04',
    title: 'Automating the routine, not the judgement',
    short: 'LLM-assisted operations',
    kicker: 'Applied AI · Operations',
    period: '2024–2026 · Software Engineer',
    layout: 'centre',
    thesis:
      'An LLM-assisted workflow, built with Claude and the Model Context Protocol, that prepares routine changes for review and gathers evidence for investigations. Engineers keep every decision.',
    problem:
      'Much of on-call work repeated itself: add a client to an existing feed, enable or disable a job, renew a vendor certificate. Each one meant finding a similar old ticket, locating the configuration, making the change and opening a review, about 5–8 minutes a time, 5–10 times a week. Investigations were harder, and started with correlating logs, configuration, runbooks and past resolutions.',
    stakes:
      'Routine changes crowded out the investigations that genuinely need an engineer, and each investigation began by rebuilding context someone had already found once.',
    role:
      'I developed the workflow, introduced it through an internal engineering post, and worked with teams to onboard it and tune it to the way they operate.',
    approach: [
      'Incoming tickets are classified as either a routine change or an investigation. For a routine request, the agent retrieves similar resolved tickets or the relevant runbook, prepares the configuration change, and opens a review request with the proposed diff.',
      'Investigations go to a separate triage agent that runs only on demand, with read-only access to the relevant repositories, logs and about a year of historical resolutions. It gathers evidence, identifies likely causes and suggests a fix for an engineer to review.',
    ],
    diagram: operationsDiagram,
    decisions: [
      {
        title: 'Write access ends at a review request',
        body: 'The change agent can open a review request, but it can’t approve or merge its own work. An engineer reviews every diff.',
      },
      {
        title: 'Read-only for investigations',
        body: 'The triage agent runs only when asked and can’t change anything. It assembles evidence; it never acts on it.',
      },
      {
        title: 'Two agents, two blast radii',
        body: 'Keeping change preparation and investigation separate limits what an incorrect model suggestion can do. Neither agent can deploy to production.',
      },
      {
        title: 'Retrieval before generation',
        body: 'Routine changes start from similar resolved tickets and runbooks, so the model works from how the team actually solved the problem before.',
      },
    ],
    outcomes: [
      { value: '7', label: 'engineering teams adopted it' },
      { value: '15+ h', label: 'returned each week, per team' },
      { value: '70%+', label: 'less manual effort across the workflow' },
    ],
    outcomeNote:
      'Engineer review and merge remain the final correctness gate. The workflow is judged by how useful its proposed changes and investigation notes turn out to be in that review.',
    stack: ['Claude', 'Model Context Protocol', 'GitLab', 'Confluence', 'Elasticsearch / OpenSearch'],
    pending: [],
  },
];
