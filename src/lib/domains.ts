import { parseSections } from './markdown';
import type { C4Graph, Domain, PackJson, UserState } from './types';

/**
 * Domain packs are discovered at build time from the `domains/` folder.
 * Dropping a new folder with a pack.json in it is all it takes to add a domain.
 */
const packs = import.meta.glob<PackJson>('/domains/*/pack.json', { eager: true, import: 'default' });
const graphs = import.meta.glob<C4Graph>('/domains/*/*.json', { eager: true, import: 'default' });
const markdown = import.meta.glob<string>('/domains/*/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const folderOf = (p: string) => p.split('/')[2];

function buildDomain(packPath: string, pack: PackJson): Domain {
  const folder = folderOf(packPath);
  const base = `/domains/${folder}`;
  const files = {
    xray: 'phase1-xray.md',
    graph: 'c4-graph.json',
    mocks: 'phase3-mocks.md',
    nodesDir: 'nodes',
    ...pack.files,
  };
  const warnings: string[] = [];

  const graph: C4Graph = (graphs[`${base}/${files.graph}`] as C4Graph | undefined) ?? { nodes: [], edges: [] };
  if (!graphs[`${base}/${files.graph}`]) warnings.push(`Missing ${files.graph}`);
  graph.nodes ??= [];
  graph.edges ??= [];

  const xrayRaw = markdown[`${base}/${files.xray}`];
  const mocksRaw = markdown[`${base}/${files.mocks}`];

  // Node docs: explicit `doc` field, else nodes/<id>.md
  const nodeDocs: Record<string, string> = {};
  const ids = new Set<string>();
  for (const n of graph.nodes) {
    if (ids.has(n.id)) warnings.push(`Duplicate node id "${n.id}"`);
    ids.add(n.id);
    const docPath = `${base}/${n.doc ?? `${files.nodesDir}/${n.id}.md`}`;
    const doc = markdown[docPath];
    if (doc != null) nodeDocs[n.id] = doc;
    else if (n.doc) warnings.push(`Node "${n.id}" references missing doc ${n.doc}`);
  }
  for (const n of graph.nodes) {
    if (n.parent && !ids.has(n.parent)) warnings.push(`Node "${n.id}" has unknown parent "${n.parent}"`);
  }
  for (const e of graph.edges) {
    if (!ids.has(e.source)) warnings.push(`Edge source "${e.source}" not found`);
    if (!ids.has(e.target)) warnings.push(`Edge target "${e.target}" not found`);
  }

  const seed = graphs[`${base}/user-state.json`] as Partial<UserState> | undefined;

  return {
    id: pack.id ?? folder,
    pack,
    graph,
    xray: xrayRaw != null ? parseSections(xrayRaw) : undefined,
    mocks: mocksRaw != null ? parseSections(mocksRaw) : undefined,
    nodeDocs,
    seedState: seed,
    warnings,
  };
}

export const DOMAINS: Domain[] = Object.entries(packs)
  .map(([p, pack]) => buildDomain(p, pack))
  .sort((a, b) => a.pack.name.localeCompare(b.pack.name));

export const getDomain = (id: string) => DOMAINS.find((d) => d.id === id);
