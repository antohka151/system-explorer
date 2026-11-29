import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, FileQuestion, Maximize2, Minimize2, X, ZoomIn } from 'lucide-react';
import type { C4Node, Domain } from '../lib/types';
import { itemKey } from '../lib/types';
import type { GraphIndex } from '../lib/graph';
import type { UserStateApi } from '../lib/userState';
import { KIND_META, cx } from '../lib/ui';
import { useIsMobile } from '../lib/router';
import { Markdown } from './Markdown';
import { StatusDot, StatusPill } from './StatusControls';
import { StudyPanel } from './StudyPanel';

type TabId = 'doc' | 'study' | 'relations';

export function NodeDrawer({
  node,
  domain,
  index,
  api,
  onClose,
  onSelect,
  onDrill,
  levelName,
}: {
  node: C4Node;
  domain: Domain;
  index: GraphIndex;
  api: UserStateApi;
  onClose: () => void;
  onSelect: (id: string) => void;
  onDrill: (id: string) => void;
  levelName: (lvl: string) => string | undefined;
}) {
  const [tab, setTab] = useState<TabId>('doc');
  const isMobile = useIsMobile();
  const [wide, setWide] = useState(() => localStorage.getItem('se:wide') === '1');
  const doc = domain.nodeDocs[node.id];
  const key = itemKey('node', node.id);
  const item = api.state.items[key];
  const children = index.childrenOf(node.id);
  const rel = index.relations(node.id);
  const kind = KIND_META[node.kind] ?? KIND_META.container;
  const ancestors = index.ancestors(node.id);

  const toggleWide = () => {
    setWide((w) => {
      localStorage.setItem('se:wide', w ? '0' : '1');
      return !w;
    });
  };

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: 'doc', label: 'Deep dive' },
    { id: 'study', label: 'Study', badge: (item?.links?.length ?? 0) + (item?.notes ? 1 : 0) || undefined },
    { id: 'relations', label: 'Relations', badge: rel.incoming.length + rel.outgoing.length + children.length || undefined },
  ];

  return (
    <aside
      className={cx(
        'animate-in flex shrink-0 flex-col border-ink-800 transition-[width]',
        isMobile ? 'fixed inset-0 z-30 w-full bg-ink-950' : 'border-l bg-ink-900/70',
        !isMobile && (wide ? 'w-[min(760px,55vw)]' : 'w-[460px]'),
      )}
      style={isMobile ? { paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' } : undefined}
    >
      <header className="border-b border-ink-800 px-4 pb-0 pt-3 md:px-5 md:pt-4">
        <div className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-[11px] text-ink-500">
          {ancestors.map((a) => (
            <span key={a.id} className="flex items-center gap-1">
              <button className="hover:text-ink-200" onClick={() => onSelect(a.id)}>
                {a.label}
              </button>
              <ChevronRight className="h-3 w-3" />
            </span>
          ))}
          <span className="font-mono">
            {node.level}
            {levelName(node.level) ? ` · ${levelName(node.level)}` : ''}
          </span>
          <div className="ml-auto flex shrink-0 items-center">
            <button className="btn-ghost hidden px-1.5 md:inline-flex" onClick={toggleWide} aria-label="Toggle width">
              {wide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button className="btn-ghost px-1.5" onClick={onClose} aria-label="Close">
              <X className="h-5 w-5 md:h-4 md:w-4" />
            </button>
          </div>
        </div>
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink-50">{node.label}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="chip" style={{ color: kind.color, borderColor: `${kind.color}55` }}>
            {kind.label}
          </span>
          {node.tech && <span className="chip font-mono">{node.tech}</span>}
          <StatusPill status={item?.status} />
          {node.priority === 3 && <span className="chip border-rose-500/40 text-rose-300">core topic</span>}
          {node.tags?.map((t) => (
            <span key={t} className="chip text-ink-400">
              #{t}
            </span>
          ))}
        </div>
        {node.description && <p className="mt-3 text-sm leading-6 text-ink-300">{node.description}</p>}
        {children.length > 0 && (
          <button className="btn mt-3" onClick={() => onDrill(node.id)}>
            <ZoomIn className="h-3.5 w-3.5" /> Zoom into {children.length} {children[0].level === 'L3' ? 'components' : 'containers'}
          </button>
        )}
        <div className="mt-4 flex gap-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                '-mb-px flex items-center gap-1.5 border-b-2 pb-2 text-sm font-medium transition',
                tab === t.id ? 'border-accent text-ink-50' : 'border-transparent text-ink-400 hover:text-ink-200',
              )}
            >
              {t.label}
              {t.badge ? <span className="rounded bg-ink-700 px-1 font-mono text-[10px] text-ink-200">{t.badge}</span> : null}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 md:px-5">
        {tab === 'doc' &&
          (doc ? (
            <Markdown compact={!wide}>{doc}</Markdown>
          ) : (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-ink-400">
              <FileQuestion className="h-6 w-6" />
              No deep-dive doc yet.
              <span className="text-xs text-ink-500">
                Add <code className="rounded bg-ink-800 px-1">nodes/{node.id}.md</code> to this domain pack.
              </span>
            </div>
          ))}
        {tab === 'study' && <StudyPanel itemKey={key} api={api} />}
        {tab === 'relations' && (
          <div className="space-y-6">
            {children.length > 0 && <RelList title="Contains" items={children.map((c) => ({ other: c }))} api={api} onSelect={onSelect} />}
            <RelList title="Outgoing" icon="out" items={rel.outgoing.map((r) => ({ other: r.other, label: r.edge.label, tech: r.edge.tech, async: r.edge.async }))} api={api} onSelect={onSelect} />
            <RelList title="Incoming" icon="in" items={rel.incoming.map((r) => ({ other: r.other, label: r.edge.label, tech: r.edge.tech, async: r.edge.async }))} api={api} onSelect={onSelect} />
          </div>
        )}
      </div>
    </aside>
  );
}

function RelList({
  title,
  items,
  api,
  onSelect,
  icon,
}: {
  title: string;
  items: { other: C4Node; label?: string; tech?: string; async?: boolean }[];
  api: UserStateApi;
  onSelect: (id: string) => void;
  icon?: 'in' | 'out';
}) {
  if (!items.length) return null;
  const Icon = icon === 'in' ? ArrowDownLeft : ArrowUpRight;
  return (
    <section>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
        {title} <span className="text-ink-600">{items.length}</span>
      </h4>
      <ul className="space-y-1">
        {items.map((r, i) => (
          <li key={`${r.other.id}-${i}`}>
            <button onClick={() => onSelect(r.other.id)} className="flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-ink-800">
              {icon && <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500" />}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm text-ink-100">
                  {r.other.label}
                  <span className="font-mono text-[10px] text-ink-500">{r.other.level}</span>
                </span>
                {(r.label || r.tech) && (
                  <span className="block text-xs text-ink-400">
                    {r.label}
                    {r.tech && <span className="ml-1 font-mono text-ink-500">[{r.tech}]</span>}
                    {r.async && <span className="ml-1 text-amber-300/80">async</span>}
                  </span>
                )}
              </span>
              <StatusDot status={api.state.items[itemKey('node', r.other.id)]?.status} className="mt-1.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
