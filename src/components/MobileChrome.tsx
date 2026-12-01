import { ChevronLeft, Menu, Search } from 'lucide-react';
import type { Domain } from '../lib/types';
import type { Tab } from '../lib/router';
import { cx } from '../lib/ui';
import { DomainBadge, NAV } from './Sidebar';

const SHORT: Record<Tab, string> = {
  prep: 'Prep',
  overview: 'X-Ray',
  architecture: 'C4',
  mocks: 'Mocks',
  glossary: 'Terms',
  progress: 'Progress',
};

export function MobileTopBar({
  domain,
  tab,
  canGoBack,
  onBack,
  onMenu,
  onSearch,
}: {
  domain: Domain;
  tab: Tab;
  canGoBack: boolean;
  onBack: () => void;
  onMenu: () => void;
  onSearch: () => void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-ink-800 bg-ink-900 px-2">
      <button className="btn-ghost px-2" onClick={onMenu} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>
      {canGoBack && (
        <button className="btn-ghost px-1.5" onClick={onBack} aria-label="Back">
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      <button onClick={onMenu} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <DomainBadge domain={domain} />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-ink-50">{domain.pack.name}</span>
          <span className="block truncate text-[11px] text-ink-400">{NAV.find((n) => n.tab === tab)?.label}</span>
        </span>
      </button>
      <button className="btn-ghost px-2" onClick={onSearch} aria-label="Search">
        <Search className="h-5 w-5" />
      </button>
    </header>
  );
}

export function MobileTabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav
      className="grid shrink-0 grid-cols-6 border-t border-ink-800 bg-ink-900"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {NAV.map((n) => {
        const Icon = n.icon;
        const active = n.tab === tab;
        return (
          <button
            key={n.tab}
            onClick={() => onTab(n.tab)}
            className={cx('flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium', active ? 'text-accent' : 'text-ink-400')}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className="h-5 w-5" />
            {SHORT[n.tab]}
          </button>
        );
      })}
    </nav>
  );
}
