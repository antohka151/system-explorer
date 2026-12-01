// ---------- Domain pack schema (files under domains/<id>/) ----------

export interface GlossaryEntry {
  term: string;
  definition: string;
  tags?: string[];
}

export interface PackLink {
  label: string;
  url: string;
}

export interface PackJson {
  id?: string; // defaults to folder name
  name: string;
  subtitle?: string;
  description?: string;
  /** Hex colour used as the accent for this domain, e.g. "#7c8cff". */
  accent?: string;
  /** Short label shown on the domain switcher badge (2-3 chars). */
  badge?: string;
  tags?: string[];
  /** Target role / context, free-form. */
  target?: { company?: string; role?: string; team?: string; location?: string; notes?: string };
  /** File names relative to the pack folder. Defaults shown. */
  files?: { xray?: string; graph?: string; mocks?: string; nodesDir?: string };
  glossary?: GlossaryEntry[];
  links?: PackLink[];
  /** Optional ordered study plan (free text steps). */
  studyPlan?: string[];
  disclaimer?: string;
}

export type C4Level = 'L1' | 'L2' | 'L3';

export type NodeKind =
  | 'person'
  | 'system'
  | 'external'
  | 'container'
  | 'component'
  | 'datastore'
  | 'queue'
  | 'compute'
  | 'boundary';

export interface C4Node {
  id: string;
  label: string;
  level: C4Level;
  kind: NodeKind;
  /** Id of the node this one zooms out of (L2 -> its L1 system, L3 -> its L2 container). */
  parent?: string;
  tech?: string;
  description?: string;
  /** Markdown file relative to the pack folder (e.g. "nodes/feature-store.md"). Defaults to nodes/<id>.md if it exists. */
  doc?: string;
  tags?: string[];
  /** 1 (nice to know) .. 3 (core interview topic). */
  priority?: 1 | 2 | 3;
}

export interface C4Edge {
  id?: string;
  source: string;
  target: string;
  label?: string;
  tech?: string;
  /** Mark async/eventual flows (rendered dashed). */
  async?: boolean;
}

export interface C4Graph {
  title?: string;
  levels?: Partial<Record<C4Level, { name: string; description?: string }>>;
  nodes: C4Node[];
  edges: C4Edge[];
}

// ---------- Loaded domain (runtime) ----------

export interface MdSection {
  /** Stable key derived from heading text. */
  slug: string;
  title: string;
  /** Markdown body excluding the heading line. */
  body: string;
  /** Raw "## Title" line level (2 for sections). */
  depth: number;
  /** Optional metadata parsed from a leading "> key: value" block. */
  meta: Record<string, string>;
}

export interface MdDoc {
  raw: string;
  /** Content before the first H2 (often an H1 + intro). */
  preamble: string;
  title?: string;
  sections: MdSection[];
}

export interface Domain {
  id: string;
  pack: PackJson;
  xray?: MdDoc;
  mocks?: MdDoc;
  graph: C4Graph;
  /** Markdown docs keyed by node id. */
  nodeDocs: Record<string, string>;
  /** Initial user-state shipped with the pack (used as static fallback). */
  seedState?: Partial<UserState>;
  warnings: string[];
}

// ---------- User state (domains/<id>/user-state.json) ----------

export type Status = 'todo' | 'learning' | 'review' | 'mastered';

export const STATUSES: Status[] = ['todo', 'learning', 'review', 'mastered'];

export interface ChatLink {
  id: string;
  url: string;
  label: string;
  addedAt: string;
}

export interface ItemState {
  status?: Status;
  notes?: string;
  links?: ChatLink[];
  /** Confidence 1-5 self rating. */
  confidence?: number;
  updatedAt?: string;
  /** Mock-only: number of times practised. */
  attempts?: number;
  /** Prep: the 3–5 anchor points the answer is built around (one per line). */
  anchors?: string;
  /** Prep: free-form fields (call details, "why this company", debrief…). */
  meta?: Record<string, string>;
  lastPracticed?: string;
}

export interface UserState {
  version: 1;
  /** Keyed by "node:<id>", "xray:<slug>", "mock:<slug>". */
  items: Record<string, ItemState>;
  scratchpad?: string;
  updatedAt?: string;
}

export type ItemKind = 'node' | 'xray' | 'mock';
export const itemKey = (kind: ItemKind, id: string) => `${kind}:${id}`;
