import { useState } from 'react';
import { BookA, BookOpen, Boxes, ClipboardCheck, Check, ChevronsUpDown, Cloud, CloudOff, HardDrive, Loader2, Search, Swords, Gauge } from 'lucide-react';
import type { Domain } from '../lib/types';
import type { Tab } from '../lib/router';
import type { UserStateApi } from '../lib/userState';
import { cx } from '../lib/ui';
import { allEntries, countStatuses } from './ProgressView';
import { ProgressBar } from './StatusControls';

export const NAV: { tab: Tab; label: string; icon: typeof Boxes; phase?: string; key: string }[] = [
  { tab: 'prep', label: 'Screen Prep', icon: ClipboardCheck, key: '1' },
  { tab: 'overview', label: 'X-Ray', icon: BookOpen, phase: '01', key: '2' },
  { tab: 'architecture', label: 'C4 Architecture', icon: Boxes, phase: '02', key: '3' },
  { tab: 'mocks', label: 'Mock Scenarios', icon: Swords, phase: '03', key: '4' },
  { tab: 'glossary', label: 'Glossary', icon: BookA, key: '5' },
  { tab: 'progress', label: 'Progress', icon: Gauge, key: '6' },
];

export function Sidebar({
  domain,
  domains,
  tab,
  api,
  onTab,
  onDomain,
  onSearch,
}: {
  domain: Domain;
  domains: Domain[];
  tab: Tab;
  api: UserStateApi;
  onTab: (t: Tab) => void;
  onDomain: (id: string) => void;
  onSearch: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const entries = allEntries(domain);
  const counts = countStatuses(entries, api.state);

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-ink-800 bg-ink-900">
      <div className="relative p-3">
        <button onClick={() => setMenu((m) => !m)} className="flex w-full items-center gap-2.5 rounded-lg border border-ink-700 bg-ink-850 px-2.5 py-2 text-left transition hover:border-ink-500">
          <DomainBadge domain={domain} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-ink-50">{domain.pack.name}</span>
            {domain.pack.subtitle && <span className="block truncate text-[11px] text-ink-400">{domain.pack.subtitle}</span>}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 text-ink-400" />
        </button>
        {menu && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
            <div className="animate-in absolute inset-x-3 top-full z-40 -mt-1 rounded-lg border border-ink-600 bg-ink-850 p-1 shadow-2xl">
              <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500">Domain packs</div>
              {domains.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    onDomain(d.id);
                    setMenu(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-ink-700"
                >
                  <DomainBadge domain={d} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-100">{d.pack.name}</span>
                  {d.id === domain.id && <Check className="h-3.5 w-3.5 text-accent" />}
                </button>
              ))}
              <div className="border-t border-ink-700 px-2 py-2 text-[11px] leading-4 text-ink-500">
                Add a folder to <code className="text-ink-300">domains/</code> to create a new pack.
              </div>
            </div>
          </>
        )}
      </div>

      <div className="px-3">
        <button onClick={onSearch} className="flex w-full items-center gap-2 rounded-md border border-ink-700 bg-ink-950 px-2.5 py-1.5 text-xs text-ink-400 transition hover:border-ink-500 hover:text-ink-200">
          <Search className="h-3.5 w-3.5" /> Search…
          <span className="ml-auto flex gap-0.5">
            <kbd className="kbd">⌘</kbd>
            <kbd className="kbd">K</kbd>
          </span>
        </button>
      </div>

      <nav className="mt-4 space-y-0.5 px-2">
        {NAV.map((n) => {
          const Icon = n.icon;
          const active = n.tab === tab;
          return (
            <button
              key={n.tab}
              onClick={() => onTab(n.tab)}
              className={cx(
                'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition',
                active ? 'bg-ink-800 text-ink-50' : 'text-ink-300 hover:bg-ink-850 hover:text-ink-100',
              )}
            >
              <Icon className={cx('h-4 w-4', active ? 'text-accent' : 'text-ink-400')} />
              {n.label}
              <span className="ml-auto font-mono text-[10px] text-ink-500">{n.phase ?? ''}</span>
            </button>
          );
        })}
      </nav>

      {domain.pack.target && (
        <div className="mx-3 mt-6 rounded-lg border border-ink-800 bg-ink-950/50 p-3 text-[11px] leading-5 text-ink-400">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">Target</div>
          {domain.pack.target.role && <div className="text-ink-100">{domain.pack.target.role}</div>}
          {domain.pack.target.company && <div>{domain.pack.target.company}</div>}
          {domain.pack.target.location && <div>{domain.pack.target.location}</div>}
        </div>
      )}

      <div className="mt-auto space-y-3 border-t border-ink-800 p-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink-400">
            <span>Mastery</span>
            <span className="font-mono text-ink-200">
              {counts.mastered}/{entries.length}
            </span>
          </div>
          <ProgressBar counts={counts} total={entries.length} />
        </div>
        <PersistenceBadge api={api} domainId={domain.id} />
      </div>
    </aside>
  );
}

export function DomainBadge({ domain }: { domain: Domain }) {
  const accent = domain.pack.accent ?? '#7c8cff';
  const badge = domain.pack.badge ?? domain.pack.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md font-mono text-[10px] font-bold" style={{ background: `${accent}22`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}55` }}>
      {badge}
    </span>
  );
}

const PERSIST_LABEL = {
  loading: 'Loading…',
  disk: 'Saved to disk',
  cloud: 'Synced to your account',
  local: 'This browser only',
} as const;

export function PersistenceBadge({ api, domainId }: { api: UserStateApi; domainId: string }) {
  const p = api.persistence;
  const title =
    p === 'disk'
      ? `Saved to domains/${domainId}/user-state.json`
      : p === 'cloud'
        ? 'Saved privately to your claude.ai account; syncs between phone and computer'
        : p === 'local'
          ? 'No sync available here: progress is kept in this browser only'
          : '';
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-ink-500" title={title}>
      {p === 'loading' ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : p === 'disk' ? (
        <HardDrive className="h-3 w-3 text-emerald-400" />
      ) : p === 'cloud' ? (
        <Cloud className="h-3 w-3 text-emerald-400" />
      ) : (
        <CloudOff className="h-3 w-3 text-amber-400" />
      )}
      {PERSIST_LABEL[p]}
      <span className="ml-auto">
        {api.saveStatus === 'saving' ? 'saving…' : api.saveStatus === 'error' ? <span className="text-rose-400">not saved</span> : api.saveStatus === 'saved' ? 'saved' : ''}
      </span>
    </div>
  );
}
