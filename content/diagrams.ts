// Architecture diagrams for the case-study pages.
//
// Each diagram shows component responsibilities, data movement, dependencies,
// failure/recovery paths and system boundaries. Components and flows described in
// Harsh's résumé and questionnaire are drawn as stated. Where a diagram adds a
// typical supporting piece (an audit trail, metrics), the figure is marked
// illustrative: simplified and generalised, not the production design.
// Internal names are generic on purpose.

export type DiagramNode = {
  id: string;
  label: string;
  /** One-line responsibility, set in mono under the label. */
  sub?: string;
  x: number;
  y: number;
  w?: number;
  /** accent: the decisive component; external: outside the system; muted: legacy */
  tone?: 'accent' | 'external' | 'muted';
};

/** data: requests and data movement; dependency: reads, lookups, async; recovery: failure handling */
export type EdgeKind = 'data' | 'dependency' | 'recovery';

export type DiagramEdge = {
  from: string;
  to: string;
  fromSide?: 'r' | 'l' | 't' | 'b';
  toSide?: 'r' | 'l' | 't' | 'b';
  kind?: EdgeKind;
  label?: string;
  /** Which side of a vertical run the label sits on (default: right). */
  labelSide?: 'left' | 'right';
};

export type DiagramGroup = {
  label: string;
  nodes: string[];
  /** Put the label at the right edge when a connector crosses the left. */
  labelAlign?: 'start' | 'end';
};

export type Diagram = {
  width: number;
  height: number;
  caption: string;
  illustrative?: boolean;
  groups?: DiagramGroup[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Plain-language reading of the diagram, for screen readers and small screens. */
  steps: string[];
};

// A four-column, three-row grid keeps every diagram aligned and the routing clean:
// edges run straight between neighbours or turn once in an empty cell.
export const NODE_W = 196;
export const NODE_H = 72;
const col = [0, 268, 536, 804];
const row = [44, 214, 384];
const at = (c: number, r: number) => ({ x: col[c], y: row[r], w: NODE_W });

export const credentialsDiagram: Diagram = {
  width: 1000,
  height: 470,
  illustrative: true,
  caption: 'Fig. 1.1: Credential lifecycle, from a self-service update to a running job',
  groups: [
    { label: 'Self-service integration · my team', nodes: ['ui', 'api', 'test'] },
    { label: 'Central secrets platform', nodes: ['audit', 'store', 'kms'] },
    { label: 'Client environment', nodes: ['job', 'cache'] },
  ],
  nodes: [
    { id: 'ui', label: 'Self-service UI', sub: 'update · roll back', ...at(0, 0) },
    { id: 'api', label: 'Credential API', sub: 'vendor templates', ...at(1, 0) },
    { id: 'test', label: 'Connection test', sub: 'proves it works', tone: 'accent', ...at(2, 0) },
    { id: 'audit', label: 'Audit trail', sub: 'version history', ...at(3, 0) },
    { id: 'vendor', label: 'Vendor endpoint', sub: 'external', tone: 'external', ...at(2, 1) },
    { id: 'store', label: 'Versioned store', sub: 'immutable versions', ...at(3, 1) },
    { id: 'legacy', label: 'Legacy store', sub: 'migration only', tone: 'muted', ...at(0, 2) },
    { id: 'job', label: 'Scheduled job', sub: 'short-lived access', ...at(1, 2) },
    { id: 'cache', label: 'In-memory cache', sub: 'loaded on demand', ...at(2, 2) },
    { id: 'kms', label: 'Key management', sub: 'wraps data keys', ...at(3, 2) },
  ],
  edges: [
    { from: 'ui', to: 'api', label: 'submit' },
    { from: 'api', to: 'test', label: 'checked' },
    { from: 'test', to: 'vendor', fromSide: 'b', toSide: 't', kind: 'dependency', label: 'live probe', labelSide: 'left' },
    { from: 'test', to: 'store', fromSide: 'r', toSide: 'l', label: 'activate' },
    { from: 'store', to: 'audit', fromSide: 't', toSide: 'b', kind: 'dependency', label: 'record' },
    { from: 'store', to: 'kms', fromSide: 'b', toSide: 't', kind: 'dependency', label: 'envelope' },
    { from: 'job', to: 'cache', label: 'on use' },
    { from: 'cache', to: 'store', fromSide: 'r', toSide: 'l', label: 'miss' },
    { from: 'job', to: 'legacy', fromSide: 'l', toSide: 'r', kind: 'recovery', label: 'fallback' },
  ],
  steps: [
    'A user creates or updates a credential in the self-service UI. The credential API checks it against the vendor’s template.',
    'A connection test probes the real vendor endpoint with the proposed credential.',
    'Only a passing test activates the new version, as an atomic state change in the central versioned store. Earlier versions stay available for rollback, and every change is recorded.',
    'Secret values use envelope encryption: data keys are wrapped by a key-management service.',
    'At runtime a scheduled job loads the credential on demand through short-lived, role-based access and keeps it in an in-memory cache.',
    'Recovery: during migration, a credential group with no active version falls back to the legacy store instead of failing.',
  ],
};

export const ingestionDiagram: Diagram = {
  width: 1000,
  height: 470,
  illustrative: true,
  caption: 'Fig. 2.1: Accept fast, queue, process asynchronously, recover per batch',
  groups: [{ label: 'Event-driven pipeline', nodes: ['kafka', 'processors', 'store'] }],
  nodes: [
    { id: 'feeds', label: 'Vendor feeds', sub: '6+ sources', tone: 'external', ...at(0, 0) },
    { id: 'intake', label: 'Ingestion API', sub: 'accepts in < 1 s', ...at(1, 0) },
    { id: 'kafka', label: 'Kafka queues', sub: 'decouple · buffer', tone: 'accent', ...at(2, 0) },
    { id: 'metrics', label: 'Metrics & alerts', sub: 'per-vendor signals', ...at(1, 1) },
    { id: 'processors', label: 'Async processors', sub: 'Java · Spring Boot', ...at(2, 1) },
    { id: 'retry', label: 'Retry path', sub: 'failed batches', ...at(3, 1) },
    { id: 'store', label: 'Data store', sub: '5M+ records daily', ...at(2, 2) },
  ],
  edges: [
    { from: 'feeds', to: 'intake', label: 'deliver' },
    { from: 'intake', to: 'kafka', label: 'publish' },
    { from: 'kafka', to: 'processors', fromSide: 'b', toSide: 't', label: 'consume' },
    { from: 'processors', to: 'store', fromSide: 'b', toSide: 't', label: 'idempotent write' },
    { from: 'processors', to: 'metrics', fromSide: 'l', toSide: 'r', kind: 'dependency', label: 'emit' },
    { from: 'processors', to: 'retry', kind: 'recovery', label: 'on fail' },
    { from: 'retry', to: 'kafka', fromSide: 't', toSide: 'r', kind: 'recovery', label: 'replay < 5 min' },
  ],
  steps: [
    '6+ vendor feeds deliver securities and corporate actions to an ingestion API that accepts each request in under a second.',
    'Accepted work is published to Kafka queues, which replaced synchronous polling and decouple acceptance from processing.',
    'Asynchronous processors in Java and Spring Boot consume and process the data, writing more than five million securities and corporate actions a day.',
    'Every vendor interaction emits metrics and alerts.',
    'Recovery: a failed batch goes to a retry path and is replayed idempotently, recovering in under five minutes.',
  ],
};

export const schedulingDiagram: Diagram = {
  width: 1000,
  height: 470,
  illustrative: true,
  caption: 'Fig. 3.1: From schema-driven configuration to a run that cannot execute twice',
  groups: [
    { label: 'Configuration', nodes: ['ui', 'schemas'] },
    { label: 'Scheduling platform', nodes: ['api', 'scheduler', 'migrate', 'deps', 'checker', 'run'] },
  ],
  nodes: [
    { id: 'client', label: 'Client team', sub: 'owns its workflows', ...at(0, 0) },
    { id: 'ui', label: 'Schema-driven UI', sub: 'backend-defined forms', ...at(1, 0) },
    { id: 'api', label: 'Scheduling API', sub: 'validation · RBAC', tone: 'accent', ...at(2, 0) },
    { id: 'scheduler', label: 'Scheduler', sub: 'tenant-aware triggers', ...at(3, 0) },
    { id: 'schemas', label: 'Schedule types', sub: 'schemas · presets', ...at(1, 1) },
    { id: 'migrate', label: 'Migration tool', sub: '2,200+ legacy jobs', ...at(2, 1) },
    { id: 'deps', label: 'Dependency check', sub: 'prerequisites ready?', ...at(3, 1) },
    { id: 'checker', label: 'Sanity checker', sub: 'expected vs. actual', ...at(2, 2) },
    { id: 'run', label: 'Job run', sub: 'idempotency key', ...at(3, 2) },
  ],
  edges: [
    { from: 'client', to: 'ui' },
    { from: 'ui', to: 'api', label: 'schedule' },
    { from: 'api', to: 'scheduler', label: 'accepted' },
    { from: 'schemas', to: 'ui', fromSide: 't', toSide: 'b', kind: 'dependency', label: 'definitions' },
    { from: 'migrate', to: 'api', fromSide: 't', toSide: 'b', label: 'import' },
    { from: 'scheduler', to: 'deps', fromSide: 'b', toSide: 't', label: 'due' },
    { from: 'deps', to: 'run', fromSide: 'b', toSide: 't', label: 'ready' },
    { from: 'checker', to: 'run', kind: 'recovery', label: 'recover' },
  ],
  steps: [
    'A client team configures its own jobs in a UI rendered from schedule-type schemas and presets supplied by the backend.',
    'The scheduling API validates every schedule again, independently of the UI, and enforces role-based permissions per schedule type. Invalid input is rejected with a clear error.',
    'Migration: idempotent tooling converted 2,200+ legacy job definitions through the same API.',
    'The tenant-aware scheduler triggers due jobs, and a dependency check confirms prerequisites are ready first.',
    'Each run carries an idempotency key, so it can never execute twice.',
    'Recovery: a sanity checker compares expected runs with actual runs and recovers anything missed.',
  ],
};

export const operationsDiagram: Diagram = {
  width: 1000,
  height: 470,
  illustrative: true,
  caption: 'Fig. 4.1: Two agents, two levels of trust. Engineers keep every decision',
  groups: [
    { label: 'Write path · review only', nodes: ['change', 'review'] },
    { label: 'Read-only path', nodes: ['triage', 'findings'], labelAlign: 'end' },
  ],
  nodes: [
    { id: 'ticket', label: 'Incoming ticket', sub: 'on-call queue', ...at(0, 0) },
    { id: 'classify', label: 'Classifier', sub: 'routine or not?', ...at(1, 0) },
    { id: 'change', label: 'Change agent', sub: 'past fixes, runbooks', ...at(2, 0) },
    { id: 'review', label: 'Review request', sub: 'engineer merges', tone: 'accent', ...at(3, 0) },
    { id: 'mcp', label: 'MCP tool layer', sub: 'scoped per agent', ...at(2, 1) },
    { id: 'sources', label: 'Repos, docs, logs', sub: '~1 year of history', tone: 'external', ...at(3, 1) },
    { id: 'triage', label: 'Triage agent', sub: 'on demand only', ...at(2, 2) },
    { id: 'findings', label: 'Findings + fix', sub: 'engineer decides', tone: 'accent', ...at(3, 2) },
  ],
  edges: [
    { from: 'ticket', to: 'classify' },
    { from: 'classify', to: 'change', label: 'routine' },
    { from: 'classify', to: 'triage', fromSide: 'b', toSide: 'l', label: 'investigate' },
    { from: 'change', to: 'review', label: 'diff' },
    { from: 'triage', to: 'findings', label: 'evidence' },
    { from: 'mcp', to: 'change', fromSide: 't', toSide: 'b', kind: 'dependency' },
    { from: 'mcp', to: 'triage', fromSide: 'b', toSide: 't', kind: 'dependency' },
    { from: 'mcp', to: 'sources', kind: 'dependency', label: 'read' },
  ],
  steps: [
    'An incoming on-call ticket is classified as a routine change or an investigation.',
    'Routine: the change agent retrieves similar resolved tickets or the relevant runbook and prepares the configuration change.',
    'Its write access ends at opening a review request with the proposed diff. An engineer approves and merges it, or sends it back.',
    'Investigation: a separate triage agent runs only on demand, with read-only access, and returns evidence, likely causes and a suggested fix.',
    'Both agents reach repositories, documentation, logs and about a year of past resolutions through an MCP tool layer scoped to what each may do.',
  ],
};
