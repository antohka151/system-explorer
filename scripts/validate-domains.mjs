#!/usr/bin/env node
// Validates every domain pack in domains/: JSON shape, ids, parents, edges, doc refs, mock metadata.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'domains');
const KINDS = new Set(['person', 'system', 'external', 'container', 'component', 'datastore', 'queue', 'compute', 'boundary']);
const LEVELS = new Set(['L1', 'L2', 'L3']);
let errors = 0;
let warnings = 0;
const err = (d, m) => (errors++, console.log(`  \x1b[31m✗\x1b[0m [${d}] ${m}`));
const warn = (d, m) => (warnings++, console.log(`  \x1b[33m!\x1b[0m [${d}] ${m}`));

for (const d of fs.readdirSync(root)) {
  const dir = path.join(root, d);
  if (!fs.statSync(dir).isDirectory()) continue;
  console.log(`\n${d}`);
  const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : null);
  const json = (f) => {
    const s = read(f);
    if (s == null) return null;
    try {
      return JSON.parse(s);
    } catch (e) {
      err(d, `${f}: invalid JSON (${e.message})`);
      return null;
    }
  };

  const pack = json('pack.json');
  if (!pack) {
    err(d, 'missing pack.json');
    continue;
  }
  if (!pack.name) err(d, 'pack.json: name is required');
  const files = { xray: 'phase1-xray.md', graph: 'c4-graph.json', mocks: 'phase3-mocks.md', nodesDir: 'nodes', ...pack.files };

  const graph = json(files.graph);
  if (!graph) err(d, `missing ${files.graph}`);
  else {
    const ids = new Set();
    for (const n of graph.nodes ?? []) {
      if (!n.id) err(d, `node without id: ${JSON.stringify(n).slice(0, 60)}`);
      if (ids.has(n.id)) err(d, `duplicate node id ${n.id}`);
      ids.add(n.id);
      if (!LEVELS.has(n.level)) err(d, `${n.id}: bad level ${n.level}`);
      if (!KINDS.has(n.kind)) err(d, `${n.id}: bad kind ${n.kind}`);
      const doc = n.doc ?? `${files.nodesDir}/${n.id}.md`;
      if (!fs.existsSync(path.join(dir, doc))) warn(d, `${n.id}: no doc at ${doc}`);
    }
    for (const n of graph.nodes ?? []) {
      if (n.parent && !ids.has(n.parent)) err(d, `${n.id}: unknown parent ${n.parent}`);
      if (n.level !== 'L1' && !n.parent) warn(d, `${n.id}: ${n.level} node without parent (shown at root)`);
    }
    for (const e of graph.edges ?? []) {
      if (!ids.has(e.source)) err(d, `edge source ${e.source} not found`);
      if (!ids.has(e.target)) err(d, `edge target ${e.target} not found`);
    }
    // Cross-links inside markdown
    const mdFiles = [files.xray, files.mocks, ...(graph.nodes ?? []).map((n) => n.doc ?? `${files.nodesDir}/${n.id}.md`)];
    for (const f of mdFiles) {
      const s = read(f);
      if (!s) continue;
      for (const m of s.matchAll(/\]\(node:([^)]+)\)/g)) if (!ids.has(m[1])) err(d, `${f}: link to unknown node ${m[1]}`);
    }
    const mocks = read(files.mocks);
    if (mocks) {
      for (const m of mocks.matchAll(/^> nodes:\s*(.+)$/gm))
        for (const id of m[1].split(',').map((s) => s.trim())) if (!ids.has(id)) err(d, `mocks: unknown node ${id}`);
    }
    console.log(`  ${graph.nodes?.length ?? 0} nodes, ${graph.edges?.length ?? 0} edges`);
  }
  if (read(files.xray) == null) warn(d, `missing ${files.xray}`);
  if (read(files.mocks) == null) warn(d, `missing ${files.mocks}`);
  if (read('user-state.json') != null) json('user-state.json');
}
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
