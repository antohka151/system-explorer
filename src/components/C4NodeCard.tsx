import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Database, Layers, User, Box, Globe, Cpu, Workflow, Component, Square, FileText, ZoomIn } from 'lucide-react';
import type { C4Node, NodeKind, Status } from '../lib/types';
import { KIND_META, STATUS_HEX, cx } from '../lib/ui';

export type C4NodeData = {
  node: C4Node;
  ghost: boolean;
  childCount: number;
  status?: Status;
  hasDoc: boolean;
  colorBy: 'kind' | 'status';
  dimmed: boolean;
  direction: 'TB' | 'LR';
  onDrill: (id: string) => void;
};
export type C4FlowNode = Node<C4NodeData, 'c4'>;

const ICONS: Record<NodeKind, typeof Box> = {
  person: User,
  system: Layers,
  external: Globe,
  container: Box,
  component: Component,
  datastore: Database,
  queue: Workflow,
  compute: Cpu,
  boundary: Square,
};

function C4NodeCardImpl({ data, selected }: NodeProps<C4FlowNode>) {
  const { node, ghost, childCount, status, colorBy, dimmed, direction, hasDoc } = data;
  const kind = KIND_META[node.kind] ?? KIND_META.container;
  const color = colorBy === 'status' ? STATUS_HEX[status ?? 'todo'] : kind.color;
  const Icon = ICONS[node.kind] ?? Box;
  const vertical = direction === 'TB';

  return (
    <div
      className={cx(
        'group relative h-[104px] w-[240px] rounded-xl border bg-ink-900 px-3.5 py-3 transition-all duration-150',
        ghost ? 'border-dashed border-ink-600 bg-ink-950/70 opacity-70' : 'border-ink-700 hover:border-ink-500',
        selected && 'shadow-glow !border-accent/70',
        dimmed && '!opacity-25',
      )}
      style={{ boxShadow: selected ? undefined : `inset 3px 0 0 0 ${color}` }}
    >
      <Handle type="target" position={vertical ? Position.Top : Position.Left} />
      <Handle type="source" position={vertical ? Position.Bottom : Position.Right} />

      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md" style={{ background: `${color}1f`, color }}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <div className="truncate text-[13px] font-semibold text-ink-50">{node.label}</div>
            {node.priority === 3 && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" title="Core interview topic" />}
          </div>
          <div className="truncate text-[10px] uppercase tracking-wider text-ink-400">
            {ghost ? 'context · ' : ''}
            {kind.label}
            {node.tech ? ` · ${node.tech}` : ''}
          </div>
        </div>
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_HEX[status ?? 'todo'] }} title={status ?? 'todo'} />
      </div>
      {node.description && <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-ink-300">{node.description}</p>}

      <div className="absolute bottom-1.5 right-2 flex items-center gap-1">
        {hasDoc && <FileText className="h-3 w-3 text-ink-500" aria-label="Has deep-dive doc" />}
        {childCount > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              data.onDrill(node.id);
            }}
            className="nodrag flex items-center gap-1 rounded-md border border-ink-600 bg-ink-850 px-1.5 py-0.5 text-[10px] font-medium text-ink-200 opacity-80 transition hover:border-accent/60 hover:text-accent group-hover:opacity-100"
            title="Zoom into this element (double-click)"
          >
            <ZoomIn className="h-3 w-3" /> {childCount}
          </button>
        )}
      </div>
    </div>
  );
}

export const C4NodeCard = memo(C4NodeCardImpl);
