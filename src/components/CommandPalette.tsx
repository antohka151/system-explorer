import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Boxes, Swords, BookA, Layers, CornerDownLeft, Search, ClipboardCheck } from 'lucide-react';
import { PREP_TRACKS } from '../lib/prep';
import type { Domain } from '../lib/types';
import { itemKey } from '../lib/types';
import type { UserState } from '../lib/types';
import { cx } from '../lib/ui';
import { StatusDot } from './StatusControls';

export interface PaletteItem {
  id: string;
  group: string;
  title: string;
  sub?: string;
  icon: typeof Boxes;
  haystack: string;
  statusKey?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  domain,
  domains,
  state,
  go,
}: {
  open: boolean;
  onClose: () => void;
  domain?: Domain;
  domains: Domain[];
  state: UserState;
  go: (href: string) => void;
}) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    if (!domain) return [];
    const out: PaletteItem[] = [];
    for (const n of domain.graph.nodes) {
      out.push({
        id: `node:${n.id}`,
        group: 'Architecture',
        title: n.label,
        sub: `${n.level} · ${n.tech ?? n.kind}`,
        icon: Boxes,
        haystack: [n.label, n.tech, n.description, n.id, ...(n.tags ?? []), domain.nodeDocs[n.id]?.slice(0, 3000)].join(' ').toLowerCase(),
        statusKey: itemKey('node', n.id),
        run: () => go(`node:${n.id}`),
      });
    }
    for (const s of domain.xray?.sections ?? []) {
      out.push({ id: `xray:${s.slug}`, group: 'X-Ray', title: s.title, icon: BookOpen, haystack: `${s.title} ${s.body}`.toLowerCase(), statusKey: itemKey('xray', s.slug), run: () => go(`xray:${s.slug}`) });
    }
    for (const s of domain.mocks?.sections ?? []) {
      out.push({ id: `mock:${s.slug}`, group: 'Mocks', title: s.title, sub: s.meta.difficulty, icon: Swords, haystack: `${s.title} ${s.body}`.toLowerCase(), statusKey: itemKey('mock', s.slug), run: () => go(`mock:${s.slug}`) });
    }
    for (const t of PREP_TRACKS) {
      for (const q of t.questions) {
        out.push({ id: `prep:q:${q.slug}`, group: t.track.name, title: q.title, sub: q.meta.group, icon: ClipboardCheck, haystack: `${q.title} ${q.body}`.toLowerCase(), run: () => go(`prep:q:${q.slug}`) });
      }
      for (const sc of t.screens) {
        out.push({ id: `prep:screen:${sc.id}`, group: t.track.name, title: sc.meta.company ?? sc.id, sub: sc.meta.role, icon: ClipboardCheck, haystack: `${sc.meta.company ?? ''} ${sc.meta.role ?? ''} ${sc.doc.raw}`.toLowerCase(), run: () => go(`prep:screen:${sc.id}`) });
      }
    }
    for (const g of domain.pack.glossary ?? []) {
      out.push({ id: `term:${g.term}`, group: 'Glossary', title: g.term, sub: g.definition.slice(0, 90), icon: BookA, haystack: `${g.term} ${g.definition}`.toLowerCase(), run: () => go(`glossary:${g.term}`) });
    }
    for (const d of domains) {
      if (d.id === domain.id) continue;
      out.push({ id: `domain:${d.id}`, group: 'Switch domain', title: d.pack.name, sub: d.pack.subtitle, icon: Layers, haystack: `${d.pack.name} ${d.pack.subtitle ?? ''}`.toLowerCase(), run: () => go(`domain:${d.id}`) });
    }
    return out;
  }, [domain, domains, go]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items.filter((i) => i.group !== 'Glossary').slice(0, 40);
    const terms = s.split(/\s+/);
    return items
      .map((i) => {
        const t = i.title.toLowerCase();
        if (!terms.every((x) => i.haystack.includes(x) || t.includes(x))) return null;
        const score = (t.startsWith(s) ? 100 : 0) + (t.includes(s) ? 50 : 0) + (i.group === 'Architecture' ? 5 : 0);
        return { i, score };
      })
      .filter((x): x is { i: PaletteItem; score: number } => !!x)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50)
      .map((x) => x.i);
  }, [items, q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-3 pt-[8vh] backdrop-blur-sm md:pt-[12vh]" onMouseDown={onClose}>
      <div className="animate-in w-full max-w-xl overflow-hidden rounded-xl border border-ink-600 bg-ink-900 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-ink-700 px-4">
          <Search className="h-4 w-4 text-ink-400" />
          <input
            ref={inputRef}
            autoFocus
            className="h-12 flex-1 bg-transparent text-sm text-ink-50 outline-none placeholder:text-ink-500"
            placeholder="Jump to a node, section, mock, term…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              }
              if (e.key === 'Enter' && results[active]) {
                results[active].run();
                onClose();
              }
            }}
          />
          <kbd className="kbd">esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-1.5">
          {results.map((r, idx) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            const Icon = r.icon;
            return (
              <div key={r.id}>
                {header && <div className="px-2.5 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500">{header}</div>}
                <button
                  data-idx={idx}
                  onMouseMove={() => setActive(idx)}
                  onClick={() => {
                    r.run();
                    onClose();
                  }}
                  className={cx('flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left', idx === active ? 'bg-ink-800' : '')}
                >
                  <Icon className="h-4 w-4 shrink-0 text-ink-400" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink-100">{r.title}</span>
                    {r.sub && <span className="block truncate text-xs text-ink-500">{r.sub}</span>}
                  </span>
                  {r.statusKey && <StatusDot status={state.items[r.statusKey]?.status} />}
                  {idx === active && <CornerDownLeft className="h-3.5 w-3.5 text-ink-500" />}
                </button>
              </div>
            );
          })}
          {!results.length && <div className="px-3 py-8 text-center text-sm text-ink-500">Nothing found.</div>}
        </div>
      </div>
    </div>
  );
}
