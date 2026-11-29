import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
} from '@xyflow/react';
import { ArrowDownUp, ArrowLeftRight, ChevronRight, Eye, EyeOff, Home, Palette, Search, X } from 'lucide-react';
import type { Domain, NodeKind, Status } from '../lib/types';
import { itemKey } from '../lib/types';
import { GraphIndex, NODE_H, NODE_W, layout } from '../lib/graph';
import type { UserStateApi } from '../lib/userState';
import { KIND_META, STATUS_HEX, STATUS_META, cx } from '../lib/ui';
import { useIsMobile } from '../lib/router';
import { C4NodeCard, type C4FlowNode } from './C4NodeCard';
import { NodeDrawer } from './NodeDrawer';

const nodeTypes = { c4: C4NodeCard };

interface Props {
  domain: Domain;
  api: UserStateApi;
  focus?: string;
  selected?: string;
  onNavigate: (r: { focus?: string; item?: string }) => void;
}

export function ArchitectureView(props: Props) {
  return (
    <ReactFlowProvider>
      <ArchitectureInner {...props} />
    </ReactFlowProvider>
  );
}

function ArchitectureInner({ domain, api, focus, selected, onNavigate }: Props) {
  const index = useMemo(() => new GraphIndex(domain.graph), [domain.graph]);
  const [direction, setDirection] = useState<'TB' | 'LR'>(() => (localStorage.getItem('se:dir') as 'TB' | 'LR') || 'TB');
  const [showContext, setShowContext] = useState(true);
  const [colorBy, setColorBy] = useState<'kind' | 'status'>('kind');
  const [query, setQuery] = useState('');
  const [hovered, setHovered] = useState<string | null>(null);
  const isMobile = useIsMobile();

  useEffect(() => localStorage.setItem('se:dir', direction), [direction]);

  const focusId = focus && index.byId.has(focus) ? focus : null;
  const view = useMemo(() => index.view(focusId, { showContext }), [index, focusId, showContext]);
  const positions = useMemo(() => layout(view, direction), [view, direction]);

  const drill = useCallback((id: string) => onNavigate({ focus: id, item: undefined }), [onNavigate]);

  // The hovered node from the previous view must not dim the new one.
  useEffect(() => setHovered(null), [focusId]);

  // Neighbour highlighting for hover / selection
  const inView = (id?: string | null) => !!id && view.nodes.some((v) => v.node.id === id);
  const activeId = inView(hovered) ? hovered : inView(selected) ? selected! : null;
  const neighbours = useMemo(() => {
    if (!activeId) return null;
    const s = new Set([activeId]);
    for (const e of view.edges) {
      if (e.source === activeId) s.add(e.target);
      if (e.target === activeId) s.add(e.source);
    }
    return s;
  }, [activeId, view.edges]);

  const q = query.trim().toLowerCase();
  const matches = (id: string) => {
    if (!q) return true;
    const n = index.byId.get(id)!;
    return [n.label, n.tech, n.description, ...(n.tags ?? [])].some((x) => x?.toLowerCase().includes(q));
  };

  const nodes: C4FlowNode[] = view.nodes.map((v) => ({
    id: v.node.id,
    type: 'c4',
    position: positions.get(v.node.id)!,
    width: NODE_W,
    height: NODE_H,
    selected: v.node.id === selected,
    data: {
      node: v.node,
      ghost: v.ghost,
      childCount: v.childCount,
      status: api.state.items[itemKey('node', v.node.id)]?.status,
      hasDoc: !!domain.nodeDocs[v.node.id],
      colorBy,
      direction,
      dimmed: (neighbours ? !neighbours.has(v.node.id) : false) || !matches(v.node.id),
      onDrill: drill,
    },
  }));

  const edges: Edge[] = view.edges.map((e) => {
    const lit = neighbours ? neighbours.has(e.source) && neighbours.has(e.target) && (e.source === activeId || e.target === activeId) : false;
    const label = e.labels.length > 1 ? `${e.labels[0]} +${e.labels.length - 1}` : e.labels[0];
    const stroke = lit ? 'rgb(var(--accent))' : '#4a4f58';
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      type: 'smoothstep',
      label,
      animated: e.async && lit,
      style: { stroke, strokeWidth: lit ? 1.8 : 1.2, strokeDasharray: e.async ? '5 4' : undefined, opacity: neighbours && !lit ? 0.2 : 1 },
      labelStyle: { fill: lit ? '#f1f2f4' : '#8a8f98', fontSize: 10, fontWeight: 500 },
      labelBgStyle: { fill: '#0d0e10', fillOpacity: 0.95 },
      labelBgPadding: [6, 3] as [number, number],
      labelBgBorderRadius: 4,
      markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 16, height: 16 },
    };
  });

  const crumbs = focusId ? [...index.ancestors(focusId), index.byId.get(focusId)!] : [];
  const levelName = (lvl: string) => domain.graph.levels?.[lvl as 'L1']?.name;
  const currentLevel = view.nodes.find((v) => !v.ghost)?.node.level ?? 'L1';
  const levelInfo = domain.graph.levels?.[currentLevel];
  const selectedNode = selected ? index.byId.get(selected) : undefined;

  const kindsInView = [...new Set(view.nodes.map((v) => v.node.kind))] as NodeKind[];

  return (
    <div className="flex h-full min-h-0">
      <div className="relative min-w-0 flex-1">
        {/* Toolbar */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 border-b border-ink-800 bg-ink-950/85 px-2 py-2 backdrop-blur md:px-4 md:py-2.5">
          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap text-sm [scrollbar-width:none]">
            <button className={cx('btn-ghost', !focusId && 'text-ink-50')} onClick={() => onNavigate({ focus: undefined, item: selected })}>
              <Home className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{domain.graph.title ?? 'Context'}</span>
            </button>
            {crumbs.map((c, i) => (
              <span key={c.id} className="flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5 text-ink-600" />
                <button className={cx('btn-ghost', i === crumbs.length - 1 && 'text-ink-50')} onClick={() => onNavigate({ focus: c.id, item: selected })}>
                  {c.label}
                </button>
              </span>
            ))}
            <span className="ml-1 rounded-md border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-ink-300">
              {currentLevel}
              {levelInfo?.name && !isMobile ? ` · ${levelInfo.name}` : ''}
            </span>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-ink-500" />
              <input className="input h-7 w-32 py-0 pl-7 text-xs xl:w-44" placeholder="Highlight…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button className="btn" onClick={() => setShowContext((v) => !v)} title="Show external context nodes">
              {showContext ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} <span className="hidden md:inline">Context</span>
            </button>
            <button className="btn" onClick={() => setColorBy((c) => (c === 'kind' ? 'status' : 'kind'))} title="Colour nodes by">
              <Palette className="h-3.5 w-3.5" /> <span className="hidden md:inline">{colorBy === 'kind' ? 'By type' : 'By progress'}</span>
            </button>
            <button className="btn" onClick={() => setDirection((d) => (d === 'TB' ? 'LR' : 'TB'))} title="Layout direction">
              {direction === 'TB' ? <ArrowDownUp className="h-3.5 w-3.5" /> : <ArrowLeftRight className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{direction}</span>
            </button>
          </div>
        </div>

        {levelInfo?.description && (
          <div className="pointer-events-none absolute left-4 top-14 z-10 hidden max-w-md text-xs text-ink-400 md:block">{levelInfo.description}</div>
        )}

        {view.nodes.length === 0 ? (
          <div className="grid h-full place-items-center text-sm text-ink-400">No elements at this level.</div>
        ) : (
          <ReactFlow
            key={`${focusId}-${direction}-${showContext}`}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2, maxZoom: 1.1 }}
            minZoom={0.1}
            maxZoom={2}
            nodesConnectable={false}
            nodesDraggable
            onNodeClick={(_, n) => onNavigate({ focus: focusId ?? undefined, item: n.id })}
            onNodeDoubleClick={(_, n) => {
              const v = view.nodes.find((x) => x.node.id === n.id);
              if (!v) return;
              if (v.ghost) onNavigate({ focus: v.node.parent, item: v.node.id });
              else if (v.childCount > 0) drill(v.node.id);
            }}
            onNodeMouseEnter={(_, n) => setHovered(n.id)}
            onNodeMouseLeave={() => setHovered(null)}
            onPaneClick={() => onNavigate({ focus: focusId ?? undefined, item: undefined })}
            className="pt-12"
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#24272d" />
            <Controls showInteractive={false} position="bottom-left" />
            {!isMobile && (
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              maskColor="rgba(8,9,10,0.75)"
              nodeColor={(n) => {
                const d = (n as C4FlowNode).data;
                return colorBy === 'status' ? STATUS_HEX[d.status ?? 'todo'] : KIND_META[d.node.kind]?.color ?? '#555';
              }}
              nodeBorderRadius={6}
            />
            )}
          </ReactFlow>
        )}

        {/* Legend */}
        <div className="pointer-events-none absolute bottom-4 left-16 z-10 hidden flex-wrap md:flex gap-x-3 gap-y-1 rounded-lg border border-ink-800 bg-ink-950/85 px-3 py-2 text-[10px] text-ink-300 backdrop-blur">
          {colorBy === 'kind'
            ? kindsInView.map((k) => (
                <span key={k} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: KIND_META[k].color }} /> {KIND_META[k].label}
                </span>
              ))
            : (Object.keys(STATUS_META) as Status[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: STATUS_HEX[s] }} /> {STATUS_META[s].label}
                </span>
              ))}
          <span className="flex items-center gap-1.5 text-ink-400">
            <svg width="18" height="4"><line x1="0" y1="2" x2="18" y2="2" stroke="#8a8f98" strokeDasharray="4 3" /></svg> async
          </span>
          <span className="text-ink-500">· double-click to zoom in</span>
        </div>
      </div>

      {selectedNode && (
        <NodeDrawer
          key={selectedNode.id}
          node={selectedNode}
          domain={domain}
          index={index}
          api={api}
          levelName={levelName}
          onClose={() => onNavigate({ focus: focusId ?? undefined, item: undefined })}
          onSelect={(id) => {
            const n = index.byId.get(id);
            const visible = view.nodes.some((v) => v.node.id === id);
            onNavigate({ focus: visible ? focusId ?? undefined : n?.parent, item: id });
          }}
          onDrill={drill}
        />
      )}
      {!selectedNode && selected && (
        <div className="absolute right-4 top-16 z-20 flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          Unknown node “{selected}”
          <button onClick={() => onNavigate({ focus: focusId ?? undefined })}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
