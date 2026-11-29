import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, ChevronDown, ChevronLeft, NotebookPen, X, ChevronRight, Clock, Eye, EyeOff, PanelRightClose, PanelRightOpen, Pause, Play, RotateCcw, Search, Timer } from 'lucide-react';
import type { ItemKind, MdDoc } from '../lib/types';
import { itemKey } from '../lib/types';
import type { UserStateApi } from '../lib/userState';
import { readingTime } from '../lib/markdown';
import { useIsMobile } from '../lib/router';
import { STATUS_META, cx } from '../lib/ui';
import { LinkContext, Markdown } from './Markdown';
import { StatusDot, StatusPill } from './StatusControls';
import { StudyPanel } from './StudyPanel';

const HIDDEN_HEADING = /^###\s+.*(answer|solution|reference|rubric|what good looks like|debrief)/im;

/** Split a mock body at the first "### …answer/solution/rubric…" heading so it can be hidden until revealed. */
function splitReveal(body: string): [string, string | null] {
  const m = body.match(HIDDEN_HEADING);
  if (!m || m.index == null) return [body, null];
  return [body.slice(0, m.index), body.slice(m.index)];
}

function parseMinutes(s?: string) {
  const m = s?.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 45;
}

export function SectionReader({
  doc,
  kind,
  selected,
  onSelect,
  api,
  emptyHint,
}: {
  doc?: MdDoc;
  kind: ItemKind;
  selected?: string;
  onSelect: (slug: string) => void;
  api: UserStateApi;
  emptyHint: string;
}) {
  const [query, setQuery] = useState('');
  const [panelOpen, setPanelOpen] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isMock = kind === 'mock';
  const go = useContext(LinkContext);
  const isMobile = useIsMobile();
  const [sheetOpen, setSheetOpen] = useState(false);

  const sections = doc?.sections ?? [];
  const current = sections.find((s) => s.slug === selected) ?? sections[0];
  const idx = current ? sections.indexOf(current) : -1;

  useEffect(() => {
    setRevealed(false);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [current?.slug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q));
  }, [sections, query]);

  // [ and ] to move between sections
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey) return;
      if (e.key === ']' && idx < sections.length - 1) onSelect(sections[idx + 1].slug);
      if (e.key === '[' && idx > 0) onSelect(sections[idx - 1].slug);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [idx, sections, onSelect]);

  if (!doc || !sections.length) {
    return <div className="grid h-full place-items-center text-sm text-ink-400">{emptyHint}</div>;
  }

  const [visible, hidden] = isMock && current ? splitReveal(current.body) : [current?.body ?? '', null];

  return (
    <div className="flex h-full min-h-0">
      {/* Section list */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-ink-800 bg-ink-900/40 md:flex">
        <div className="border-b border-ink-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink-500" />
            <input className="input pl-8" placeholder="Filter sections…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {filtered.map((s) => {
            const st = api.state.items[itemKey(kind, s.slug)];
            const active = s.slug === current?.slug;
            const n = sections.indexOf(s) + 1;
            return (
              <button
                key={s.slug}
                onClick={() => onSelect(s.slug)}
                className={cx(
                  'group flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition',
                  active ? 'bg-ink-800 text-ink-50' : 'text-ink-300 hover:bg-ink-850 hover:text-ink-100',
                )}
              >
                <span className="mt-0.5 w-5 shrink-0 font-mono text-[10px] text-ink-500">{String(n).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium leading-5">{s.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-500">
                    {isMock && s.meta.difficulty && <span>{s.meta.difficulty}</span>}
                    {isMock && s.meta.duration ? <span>{s.meta.duration}</span> : <span>{readingTime(s.body)} min</span>}
                    {!!st?.links?.length && <span>· {st.links.length} link{st.links.length > 1 ? 's' : ''}</span>}
                  </span>
                </span>
                <StatusDot status={st?.status} className="mt-1.5" />
              </button>
            );
          })}
          {!filtered.length && <div className="p-3 text-xs text-ink-500">No matches.</div>}
        </nav>
      </aside>

      {/* Reader */}
      <div ref={scrollRef} className="min-w-0 flex-1 overflow-y-auto">
        {isMobile && current && (
          <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-ink-800 bg-ink-950/95 px-3 py-2 backdrop-blur">
            <div className="relative min-w-0 flex-1">
              <select
                id={`section-picker-${kind}`}
                aria-label="Jump to section"
                className="input appearance-none truncate pr-8 text-[13px]"
                value={current.slug}
                onChange={(e) => onSelect(e.target.value)}
              >
                {sections.map((s, i) => {
                  const st = api.state.items[itemKey(kind, s.slug)]?.status ?? 'todo';
                  return (
                    <option key={s.slug} value={s.slug}>
                      {String(i + 1).padStart(2, '0')} · {s.title} {st !== 'todo' ? `(${STATUS_META[st].label})` : ''}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-ink-400" />
            </div>
            <button className="btn shrink-0" onClick={() => setSheetOpen(true)}>
              <NotebookPen className="h-3.5 w-3.5" /> Study
            </button>
          </div>
        )}
        {current && (
          <article key={current.slug} className="animate-in mx-auto max-w-3xl px-4 py-6 md:px-10 md:py-10">
            {idx === 0 && doc.preamble && (
              <div className="mb-8 rounded-xl border border-ink-700/60 bg-ink-900/60 p-4 md:mb-10 md:p-6">
                {doc.title && <h1 className="mb-3 text-2xl font-semibold tracking-tight text-ink-50">{doc.title}</h1>}
                <Markdown compact>{doc.preamble}</Markdown>
              </div>
            )}
            <div className="mb-2 flex items-center gap-2 text-xs text-ink-400">
              <span className="font-mono">
                {String(idx + 1).padStart(2, '0')} / {String(sections.length).padStart(2, '0')}
              </span>
              <StatusPill status={api.state.items[itemKey(kind, current.slug)]?.status} />
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {readingTime(current.body)} min read
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl" style={{ textWrap: 'balance' }}>{current.title}</h1>
            {Object.keys(current.meta).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {Object.entries(current.meta).map(([k, v]) =>
                  k === 'nodes' ? (
                    v.split(',').map((id) => id.trim()).filter(Boolean).map((id) => (
                      <button key={id} className="chip border-accent/40 text-accent hover:bg-accent/10" onClick={() => go(`node:${id}`)}>
                        <Boxes className="h-3 w-3" /> {id}
                      </button>
                    ))
                  ) : (
                    <span key={k} className="chip">
                      <span className="text-ink-500">{k}</span> {v}
                    </span>
                  ),
                )}
              </div>
            )}
            {isMock && <MockTimer key={current.slug} minutes={parseMinutes(current.meta.duration)} />}
            <div className="mt-6">
              <Markdown>{visible}</Markdown>
            </div>
            {hidden && (
              <div className="mt-8">
                {revealed ? (
                  <div className="rounded-xl border border-accent/30 bg-accent/[0.03] p-6">
                    <button className="btn mb-4" onClick={() => setRevealed(false)}>
                      <EyeOff className="h-3.5 w-3.5" /> Hide reference answer
                    </button>
                    <Markdown>{hidden}</Markdown>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setRevealed(true);
                      api.updateItem(itemKey(kind, current.slug), (i) => ({ attempts: (i.attempts ?? 0) + 1 }));
                    }}
                    className="group flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-ink-600 py-10 text-ink-400 transition hover:border-accent/60 hover:text-ink-100"
                  >
                    <Eye className="h-5 w-5" />
                    <span className="text-sm font-medium">Reveal reference answer & rubric</span>
                    <span className="text-xs text-ink-500">Answer out loud first. Revealing counts as an attempt.</span>
                  </button>
                )}
              </div>
            )}
            <div className="mt-12 flex items-center justify-between gap-2 border-t border-ink-800 pt-6">
              <button className="btn min-w-0" disabled={idx <= 0} onClick={() => onSelect(sections[idx - 1].slug)}>
                <ChevronLeft className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{isMobile ? 'Previous' : sections[idx - 1]?.title ?? 'Previous'}</span>
              </button>
              <span className="hidden text-[11px] text-ink-500 md:block">
                <kbd className="kbd">[</kbd> <kbd className="kbd">]</kbd> to navigate
              </span>
              <button className="btn min-w-0" disabled={idx >= sections.length - 1} onClick={() => onSelect(sections[idx + 1].slug)}>
                <span className="truncate">{isMobile ? 'Next' : sections[idx + 1]?.title ?? 'Next'}</span> <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </article>
        )}
      </div>

      {/* Study panel */}
      {current && !isMobile && (
        <aside className={cx('shrink-0 border-l border-ink-800 bg-ink-900/40 transition-all', panelOpen ? 'w-[340px]' : 'w-11')}>
          <div className="flex items-center justify-between border-b border-ink-800 px-3 py-2.5">
            {panelOpen && <span className="text-xs font-semibold uppercase tracking-wider text-ink-400">Study</span>}
            <button className="btn-ghost px-1.5" onClick={() => setPanelOpen((v) => !v)} aria-label="Toggle study panel">
              {panelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            </button>
          </div>
          {panelOpen && (
            <div className="h-[calc(100%-45px)] overflow-y-auto p-4">
              <StudyPanel itemKey={itemKey(kind, current.slug)} api={api} showAttempts={isMock} />
            </div>
          )}
        </aside>
      )}

      {current && isMobile && sheetOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/60" onClick={() => setSheetOpen(false)}>
          <div
            className="animate-in max-h-[85%] overflow-y-auto rounded-t-2xl border-t border-ink-700 bg-ink-900 px-4 pt-3"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="truncate pr-2 text-sm font-semibold text-ink-100">{current.title}</span>
              <button className="btn-ghost px-1.5" onClick={() => setSheetOpen(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <StudyPanel itemKey={itemKey(kind, current.slug)} api={api} showAttempts={isMock} />
          </div>
        </div>
      )}
    </div>
  );
}

function MockTimer({ minutes }: { minutes: number }) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  const over = left < 0;
  const abs = Math.abs(left);
  const mm = String(Math.floor(abs / 60)).padStart(2, '0');
  const ss = String(abs % 60).padStart(2, '0');
  const pct = Math.min(100, ((total - left) / total) * 100);
  return (
    <div className="mt-5 flex items-center gap-3 rounded-lg border border-ink-700 bg-ink-900/70 px-3 py-2">
      <Timer className={cx('h-4 w-4', over ? 'text-rose-400' : 'text-accent')} />
      <span className={cx('font-mono text-lg tabular-nums', over ? 'text-rose-300' : 'text-ink-50')}>
        {over && '+'}
        {mm}:{ss}
      </span>
      <div className="hidden h-1 flex-1 overflow-hidden rounded-full bg-ink-800 sm:block">
        <div className={cx('h-full transition-all', over ? 'bg-rose-400' : 'bg-accent')} style={{ width: `${pct}%` }} />
      </div>
      <span className="flex-1 sm:hidden" />
      <button className="btn" onClick={() => setRunning((r) => !r)}>
        {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {running ? 'Pause' : left === total ? 'Start mock' : 'Resume'}
      </button>
      <button
        className="btn-ghost"
        onClick={() => {
          setRunning(false);
          setLeft(total);
        }}
        aria-label="Reset timer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
