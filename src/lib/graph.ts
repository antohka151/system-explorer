import dagre from '@dagrejs/dagre';
import type { C4Edge, C4Graph, C4Node } from './types';

export interface ViewNode {
  node: C4Node;
  /** Node lives outside the focused scope and is shown for context. */
  ghost: boolean;
  childCount: number;
}

export interface ViewEdge {
  id: string;
  source: string;
  target: string;
  labels: string[];
  async: boolean;
  /** Number of underlying edges collapsed into this one. */
  weight: number;
}

export interface GraphView {
  focus: string | null;
  nodes: ViewNode[];
  edges: ViewEdge[];
}

export class GraphIndex {
  byId = new Map<string, C4Node>();
  children = new Map<string | null, C4Node[]>();

  constructor(public graph: C4Graph) {
    for (const n of graph.nodes) this.byId.set(n.id, n);
    for (const n of graph.nodes) {
      const p = n.parent && this.byId.has(n.parent) ? n.parent : null;
      if (!this.children.has(p)) this.children.set(p, []);
      this.children.get(p)!.push(n);
    }
  }

  childrenOf(id: string | null) {
    return this.children.get(id) ?? [];
  }

  ancestors(id: string): C4Node[] {
    const out: C4Node[] = [];
    let cur = this.byId.get(id);
    const guard = new Set<string>();
    while (cur?.parent && this.byId.has(cur.parent) && !guard.has(cur.parent)) {
      guard.add(cur.parent);
      cur = this.byId.get(cur.parent)!;
      out.unshift(cur);
    }
    return out;
  }

  /** True if `id` is `ancestorId` or nested under it. */
  isWithin(id: string, ancestorId: string | null): boolean {
    if (ancestorId === null) return true;
    if (id === ancestorId) return true;
    return this.ancestors(id).some((a) => a.id === ancestorId);
  }

  /**
   * The visible representative of `id` in a view focused on `focus`:
   * the direct child of `focus` that contains it, or null if it's outside.
   */
  liftInto(id: string, focus: string | null): string | null {
    const chain = [...this.ancestors(id).map((a) => a.id), id];
    if (focus === null) return chain[0];
    const idx = chain.indexOf(focus);
    if (idx === -1 || idx === chain.length - 1) return null;
    return chain[idx + 1];
  }

  /**
   * For an outside node, the most specific representation to show as context:
   * walk up until we hit something that is a sibling-level peer of the focus
   * chain, so context stays readable (e.g. show other L2 containers, not their L3 internals).
   */
  contextRep(id: string, focus: string | null): string {
    if (focus === null) return id;
    const focusChain = new Set([...this.ancestors(focus).map((a) => a.id), focus]);
    const chain = [...this.ancestors(id).map((a) => a.id), id];
    // Deepest ancestor-or-self whose parent is in the focus chain (or root).
    for (let i = chain.length - 1; i >= 0; i--) {
      const n = this.byId.get(chain[i])!;
      const parent = n.parent && this.byId.has(n.parent) ? n.parent : null;
      if (parent === null || focusChain.has(parent)) return n.id;
    }
    return chain[0];
  }

  /** Build the drill-down view: children of `focus` + context nodes they talk to. */
  view(focus: string | null, opts: { showContext: boolean }): GraphView {
    const inner = this.childrenOf(focus);
    const visible = new Map<string, ViewNode>();
    for (const n of inner) visible.set(n.id, { node: n, ghost: false, childCount: this.childrenOf(n.id).length });

    const edgeMap = new Map<string, ViewEdge>();
    const addEdge = (s: string, t: string, e: C4Edge) => {
      if (s === t) return;
      const key = `${s}->${t}`;
      const label = e.label ?? '';
      const ex = edgeMap.get(key);
      if (ex) {
        ex.weight++;
        if (label && !ex.labels.includes(label)) ex.labels.push(label);
        ex.async = ex.async && !!e.async;
      } else {
        edgeMap.set(key, { id: key, source: s, target: t, labels: label ? [label] : [], async: !!e.async, weight: 1 });
      }
    };

    for (const e of this.graph.edges) {
      if (!this.byId.has(e.source) || !this.byId.has(e.target)) continue;
      const s = this.liftInto(e.source, focus);
      const t = this.liftInto(e.target, focus);
      if (s && t) {
        addEdge(s, t, e);
      } else if (opts.showContext && (s || t)) {
        const outsideId = s ? e.target : e.source;
        // Skip edges to the focus node itself or its ancestors (they're the frame, not a peer).
        if (focus && (outsideId === focus || this.isWithin(focus, outsideId))) continue;
        const rep = this.contextRep(outsideId, focus);
        if (focus && this.isWithin(focus, rep)) continue;
        if (!visible.has(rep)) {
          const n = this.byId.get(rep)!;
          visible.set(rep, { node: n, ghost: true, childCount: this.childrenOf(rep).length });
        }
        addEdge(s ?? rep, t ?? rep, e);
      }
    }

    return { focus, nodes: [...visible.values()], edges: [...edgeMap.values()] };
  }

  /** All edges (in original form) touching a node or its descendants. */
  relations(id: string) {
    const incoming: { edge: C4Edge; other: C4Node }[] = [];
    const outgoing: { edge: C4Edge; other: C4Node }[] = [];
    for (const e of this.graph.edges) {
      const s = this.byId.get(e.source);
      const t = this.byId.get(e.target);
      if (!s || !t) continue;
      if (e.source === id) outgoing.push({ edge: e, other: t });
      else if (e.target === id) incoming.push({ edge: e, other: s });
    }
    return { incoming, outgoing };
  }
}

export const NODE_W = 240;
export const NODE_H = 104;

export function layout(view: GraphView, direction: 'TB' | 'LR' = 'TB') {
  const g = new dagre.graphlib.Graph({ multigraph: false });
  g.setGraph({ rankdir: direction, nodesep: 44, ranksep: 80, marginx: 24, marginy: 24, edgesep: 24 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const v of view.nodes) g.setNode(v.node.id, { width: NODE_W, height: NODE_H });
  for (const e of view.edges) g.setEdge(e.source, e.target, { weight: e.weight, minlen: 1 });
  dagre.layout(g);
  const pos = new Map<string, { x: number; y: number }>();
  for (const v of view.nodes) {
    const p = g.node(v.node.id);
    pos.set(v.node.id, { x: (p?.x ?? 0) - NODE_W / 2, y: (p?.y ?? 0) - NODE_H / 2 });
  }
  return pos;
}
