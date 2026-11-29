// Selected Work: editorial case studies.
//
// Sources: résumé (Nov 2026) and Harsh's refined questionnaire answers (Nov 2026).
// Where the two differ, the questionnaire wins because it is the more detailed account.
// Internal system, team and client names are kept generic on purpose.
//
// Text wrapped in {{double braces}} is unconfirmed draft copy. It renders with a dotted
// rust underline so it can't ship unnoticed. `pending` notes show in development only.

export type DiagramNode = {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w?: number;
  tone?: 'accent' | 'muted';
};

export type DiagramEdge = {
  from: string;
  to: string;
  fromSide?: 'r' | 'l' | 't' | 'b';
  toSide?: 'r' | 'l' | 't' | 'b';
  dashed?: boolean;
  label?: string;
};

export type Diagram = {
  width: number;
  height: number;
  caption: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Plain-language reading of the diagram, used on small screens and for screen readers. */
  steps: string[];
};

export type CaseStudy = {
  id: string;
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

const W = 168; // default node width

export const work: CaseStudy[] = [
  {
    id: 'credentials',
    no: '01',
    title: 'One place for every vendor secret',
    short: 'Vendor credential platform',
    kicker: 'Platform · Security',
    period: '2026, Software Engineer II',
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
    diagram: {
      width: 1000,
      height: 300,
      caption: 'Fig. 1.1: How a credential reaches a workload (simplified)',
      nodes: [
        { id: 'ui', label: 'Self-service UI', sub: 'template-validated', x: 0, y: 30, w: W },
        { id: 'store', label: 'Versioned store', sub: 'envelope encryption', x: 264, y: 30, w: 200 },
        { id: 'gate', label: 'Connection test', sub: 'real vendor endpoint', x: 552, y: 30, w: W, tone: 'accent' },
        { id: 'active', label: 'Active version', sub: 'atomic, reversible', x: 808, y: 30, w: 192 },
        { id: 'cache', label: 'In-memory cache', sub: 'loaded on demand', x: 808, y: 200, w: 192 },
        { id: 'work', label: 'Client workloads', sub: 'isolated namespaces', x: 528, y: 200, w: 200 },
      ],
      edges: [
        { from: 'ui', to: 'store' },
        { from: 'store', to: 'gate' },
        { from: 'gate', to: 'active' },
        { from: 'active', to: 'cache', fromSide: 'b', toSide: 't', label: 'short-lived access' },
        { from: 'cache', to: 'work', fromSide: 'l', toSide: 'r' },
      ],
      steps: [
        'A user creates or updates a credential in the self-service UI. It is validated against a vendor-specific template.',
        'It is stored as a new immutable version, protected with envelope encryption.',
        'A connection test runs against the real vendor endpoint before activation.',
        'A passing test activates the version through an atomic state transition. Earlier versions stay available for rollback.',
        'Workloads load it on demand through short-lived, role-based access and cache it in memory. Each client environment is isolated.',
      ],
    },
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
      { value: '88', label: 'production namespaces migrated' },
      { value: '13', label: 'credential groups' },
      { value: '0', label: 'credential-fetch errors reported' },
      { value: '65+', label: 'engineer-hours a year, estimated' },
    ],
    outcomeNote:
      'The 65-hour figure is a conservative estimate, not a measured saving. It is based on the 2026 baseline of 70 setup and renewal tickets at about 2.7 hours each, roughly 190 hours a year, of which the 29 renewals alone were about 78 hours.',
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Envelope encryption (cloud KMS)'],
    pending: [],
  },
  {
    id: 'market-data',
    no: '02',
    title: 'Market data, without the waiting',
    short: 'Asynchronous ingestion framework',
    kicker: 'Distributed systems · Data',
    period: '2026, Software Engineer II',
    layout: 'right',
    thesis:
      'Vendor data loading moved from serial, job-level waiting to concurrent task execution, with explicit state, safe retries and a clear recovery path.',
    problem:
      'The earlier ingestion path was largely synchronous. A job waited on each vendor response and ran dependent steps one after another, so long vendor interactions held up everything behind them.',
    stakes:
      'This data feeds the market and reference data systems that investment managers rely on every day. Slow loads delay them, and opaque failures are hard to investigate.',
    role:
      'The framework was a shared engineering effort. My part was the vendor-facing operational path: polling and retry configuration for vendor requests, validation that rejects invalid schedules before execution, metrics and alerts on vendor interactions, and the pre-production and production release. After launch I helped teams onboard.',
    approach: [
      'A request is accepted, given an execution identifier, and split into independently executable tasks. Prioritised workers poll for eligible work and run independent tasks concurrently, and a relational database holds the coordination and execution state.',
      'Retries happen per task and are idempotent, so a failure re-runs one task instead of the whole load. Status tracking and lineage records show where a request is and what has completed. Sanity-checker jobs compare expected executions with completed work to catch missed or duplicate runs.',
    ],
    diagram: {
      width: 1000,
      height: 300,
      caption: 'Fig. 2.1: Before and after (simplified)',
      nodes: [
        { id: 'v0', label: 'Vendor request', x: 0, y: 20, w: W, tone: 'muted' },
        { id: 'sync', label: 'Synchronous job', sub: 'waits on every step', x: 400, y: 20, w: 200, tone: 'muted' },
        { id: 'd0', label: 'Loaded data', x: 832, y: 20, w: W, tone: 'muted' },
        { id: 'req', label: 'Request', sub: 'execution ID', x: 0, y: 190, w: W },
        { id: 'split', label: 'Task split', sub: 'independent tasks', x: 208, y: 190, w: W },
        { id: 'db', label: 'Coordination DB', sub: 'execution state', x: 416, y: 190, w: W, tone: 'accent' },
        { id: 'workers', label: 'Worker pollers', sub: 'prioritised', x: 624, y: 190, w: W },
        { id: 'd1', label: 'Loaded data', sub: 'status · lineage', x: 832, y: 190, w: W },
      ],
      edges: [
        { from: 'v0', to: 'sync', dashed: true },
        { from: 'sync', to: 'd0', dashed: true },
        { from: 'req', to: 'split' },
        { from: 'split', to: 'db' },
        { from: 'db', to: 'workers' },
        { from: 'workers', to: 'd1' },
      ],
      steps: [
        'Before: a synchronous job waited on each vendor response and ran dependent steps one after another.',
        'After: a request is accepted and tracked by an execution identifier.',
        'It is split into independently executable tasks.',
        'A relational database holds coordination and execution state.',
        'Prioritised worker pollers run independent tasks concurrently, with idempotent, task-level retries.',
        'Status tracking and lineage show what has completed. Sanity checkers catch missed or duplicate runs.',
      ],
    },
    decisions: [
      {
        title: 'Retries that are safe by construction',
        body: 'Idempotent execution makes a retry harmless. Task boundaries mean a failure costs one task, not an entire end-to-end load.',
      },
      {
        title: 'Reject bad schedules at the door',
        body: 'Invalid schedules are rejected before execution, rather than surfacing later as a failed or missing load.',
      },
      {
        title: 'Reconcile, don’t just trust',
        body: 'Sanity-checker jobs compare what should have run with what did. A single worker’s success or failure response isn’t treated as the whole truth.',
      },
      {
        title: 'One policy doesn’t fit every vendor',
        body: 'Integrations have different response patterns and limits. During onboarding I tuned polling and retry behaviour for each team’s vendor workflows instead of applying one aggressive policy everywhere.',
      },
    ],
    outcomes: [{ value: '−65%', label: 'data-loading time in the measured workload' }],
    outcomeNote:
      'The bigger change is structural. Loads now use worker capacity concurrently, failures stay contained to individual tasks, and execution status and lineage make investigation straightforward.',
    stack: ['Java', 'Spring Boot', 'PostgreSQL'],
    pending: [],
  },
  {
    id: 'orchestration',
    no: '03',
    title: 'Letting clients run their own jobs',
    short: 'Multi-tenant job scheduling',
    kicker: 'Platform engineering',
    period: '2024–2026, Software Engineer',
    layout: 'split',
    thesis:
      'Client jobs moved from engineer-maintained configuration onto a multi-tenant scheduling platform, with validation strong enough that routine changes no longer need an engineer.',
    problem:
      'Client jobs were defined in engineer-maintained configuration and scheduled through a legacy execution service. Adding or changing a job type usually meant editing configuration and coordinating a release.',
    stakes:
      'Routine scheduling changes were slower than they needed to be, and each one added to the engineering team’s operational load.',
    role:
      'I built the application and migration capabilities around the platform: migration tooling for legacy job definitions, reusable presets with tenant-specific overrides, schedule validation in the API and UI, role-based permissions by schedule type, the job-configuration steps in the UI, and pre-schedule dependency checks.',
    approach: [
      'The configuration UI is server-driven. The backend supplies schedule-type definitions and parameter schemas, and the frontend renders fields from them, so form logic stays consistent across job types and a new job type needs no bespoke UI code.',
      'Validation runs on both sides of the boundary. The UI gives immediate feedback, and the API independently enforces the same rules before accepting a schedule.',
    ],
    diagram: {
      width: 1000,
      height: 160,
      caption: 'Fig. 3.1: From client intent to a scheduled run (simplified)',
      nodes: [
        { id: 'client', label: 'Client teams', sub: 'self-serve setup', x: 0, y: 40, w: W },
        { id: 'ui', label: 'Schema-driven UI', sub: 'backend-defined forms', x: 208, y: 40, w: W },
        { id: 'validate', label: 'Validation', sub: 'in the UI and API', x: 416, y: 40, w: W, tone: 'accent' },
        { id: 'deps', label: 'Dependency check', sub: 'prerequisites ready', x: 624, y: 40, w: W },
        { id: 'runs', label: 'Scheduled runs', sub: 'idempotency keys', x: 832, y: 40, w: W },
      ],
      edges: [
        { from: 'client', to: 'ui' },
        { from: 'ui', to: 'validate' },
        { from: 'validate', to: 'deps' },
        { from: 'deps', to: 'runs' },
      ],
      steps: [
        'Client teams configure their own jobs, using presets with tenant-specific overrides.',
        'The UI renders forms from schedule-type definitions and parameter schemas supplied by the backend.',
        'Schedules are validated in the UI and independently in the API.',
        'Dependency checks confirm prerequisites are ready before a job is scheduled.',
        'Each scheduled invocation carries an idempotency key, so a run can never execute twice.',
      ],
    },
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
      { value: '−42%', label: 'BAU tickets from existing clients, Jan–Oct, year on year (531 → 309)' },
    ],
    stack: ['Java', 'Spring Boot', 'PostgreSQL'],
    pending: [],
  },
  {
    id: 'triage',
    no: '04',
    title: 'Automating the routine, not the judgement',
    short: 'LLM-assisted triage & changes',
    kicker: 'Applied AI · Operations',
    period: '2024–2026, Software Engineer',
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
    diagram: {
      width: 1000,
      height: 300,
      caption: 'Fig. 4.1: Two agents, two levels of trust (simplified)',
      nodes: [
        { id: 'ticket', label: 'Incoming ticket', x: 0, y: 114, w: W },
        { id: 'classify', label: 'Classifier', sub: 'routine or not', x: 208, y: 114, w: W },
        { id: 'change', label: 'Change agent', sub: 'similar fixes, runbooks', x: 440, y: 4, w: 220 },
        { id: 'mcp', label: 'Tools via MCP', sub: 'repos · docs · logs', x: 440, y: 114, w: 220, tone: 'muted' },
        { id: 'triage', label: 'Triage agent', sub: 'read-only, on demand', x: 440, y: 224, w: 220 },
        { id: 'mr', label: 'Review request', sub: 'engineer merges', x: 790, y: 4, w: 210, tone: 'accent' },
        { id: 'fix', label: 'Evidence + fix', sub: 'engineer decides', x: 790, y: 224, w: 210, tone: 'accent' },
      ],
      edges: [
        { from: 'ticket', to: 'classify' },
        { from: 'classify', to: 'change' },
        { from: 'classify', to: 'triage' },
        { from: 'mcp', to: 'change', fromSide: 't', toSide: 'b', dashed: true },
        { from: 'mcp', to: 'triage', fromSide: 'b', toSide: 't', dashed: true },
        { from: 'change', to: 'mr' },
        { from: 'triage', to: 'fix' },
      ],
      steps: [
        'An incoming ticket is classified as a routine change or an investigation.',
        'Routine: the change agent retrieves similar resolved tickets or runbooks and prepares the configuration change.',
        'It opens a review request with the diff. An engineer approves and merges it.',
        'Investigation: an on-demand triage agent with read-only access gathers evidence from repositories, logs and past resolutions.',
        'It suggests a likely cause and a fix. An engineer decides what to do.',
        'Both agents reach their tools through the Model Context Protocol.',
      ],
    },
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
