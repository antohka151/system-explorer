import { useCallback, useEffect, useState } from 'react';
import { FolderPlus } from 'lucide-react';
import { DOMAINS, getDomain } from './lib/domains';
import { useIsMobile, useRoute, type Tab } from './lib/router';
import { useUserState } from './lib/userState';
import { hexToRgbTriple } from './lib/ui';
import type { ItemKind } from './lib/types';
import { Sidebar } from './components/Sidebar';
import { MobileTabBar, MobileTopBar } from './components/MobileChrome';
import { SectionReader } from './components/SectionReader';
import { ArchitectureView } from './components/ArchitectureView';
import { GlossaryView } from './components/GlossaryView';
import { ProgressView } from './components/ProgressView';
import { PrepView } from './components/PrepView';
import { PREP_TRACKS, prepScope } from './lib/prep';
import { CommandPalette } from './components/CommandPalette';
import { LinkContext } from './components/Markdown';

const LAST_DOMAIN = 'se:last-domain';

export default function App() {
  const [route, navigate, back, canGoBack] = useRoute();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  const fallbackId = (() => {
    try {
      const last = localStorage.getItem(LAST_DOMAIN);
      if (last && getDomain(last)) return last;
    } catch {
      /* ignore */
    }
    return DOMAINS[0]?.id;
  })();
  const domain = (route.domainId && getDomain(route.domainId)) || (fallbackId ? getDomain(fallbackId) : undefined);

  // Normalise URL to the resolved domain
  useEffect(() => {
    if (domain && route.domainId !== domain.id) navigate({ domainId: domain.id, tab: route.tab }, true);
  }, [domain, route.domainId, route.tab, navigate]);

  useEffect(() => {
    if (!domain) return;
    try {
      localStorage.setItem(LAST_DOMAIN, domain.id);
    } catch {
      /* ignore */
    }
    const rgb = hexToRgbTriple(domain.pack.accent);
    document.documentElement.style.setProperty('--accent', rgb ?? '124 140 255');
    document.title = `${domain.pack.name} · System Explorer`;
  }, [domain]);

  const api = useUserState(domain?.id ?? '__none__', domain?.seedState);
  // Prep is about you, not the target system: one state per prep track, shared by every domain.
  const prepTrack = PREP_TRACKS.find((t) => t.id === (route.tab === 'prep' ? route.focus : undefined)) ?? PREP_TRACKS[0];
  const prepApi = useUserState(prepScope(prepTrack?.id ?? 'none'), prepTrack?.seedState);

  const go = useCallback(
    (href: string) => {
      if (!domain) return;
      const [kind, ...rest] = href.split(':');
      const id = rest.join(':');
      if (kind === 'node') {
        const n = domain.graph.nodes.find((x) => x.id === id);
        navigate({ domainId: domain.id, tab: 'architecture', item: id, focus: n?.parent });
      } else if (kind === 'xray') navigate({ domainId: domain.id, tab: 'overview', item: id });
      else if (kind === 'mock') navigate({ domainId: domain.id, tab: 'mocks', item: id });
      else if (kind === 'glossary') navigate({ domainId: domain.id, tab: 'glossary', item: id || undefined });
      else if (kind === 'domain') navigate({ domainId: id, tab: 'overview' });
      else if (kind === 'prep') navigate({ domainId: domain.id, tab: 'prep', item: id || undefined });
    },
    [domain, navigate],
  );

  // Global shortcuts
  useEffect(() => {
    const tabs: Tab[] = ['prep', 'overview', 'architecture', 'mocks', 'glossary', 'progress'];
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      }
      const n = parseInt(e.key, 10);
      if (domain && n >= 1 && n <= tabs.length) navigate({ domainId: domain.id, tab: tabs[n - 1] });
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [domain, navigate]);

  if (!domain) return <EmptyState />;

  const openEntry = (kind: ItemKind, id: string) => go(`${kind}:${id}`);

  return (
    <LinkContext.Provider value={go}>
      <div className="flex h-full">
        {(!isMobile || menuOpen) && (
          <div className={isMobile ? 'animate-in fixed inset-0 z-40 flex' : 'contents'}>
            <Sidebar
              domain={domain}
              domains={DOMAINS}
              tab={route.tab}
              api={api}
              onTab={(tab) => {
                setMenuOpen(false);
                navigate({ domainId: domain.id, tab });
              }}
              onDomain={(id) => {
                setMenuOpen(false);
                navigate({ domainId: id, tab: route.tab });
              }}
              onSearch={() => {
                setMenuOpen(false);
                setPaletteOpen(true);
              }}
            />
            {isMobile && <button aria-label="Close menu" className="flex-1 bg-black/60" onClick={() => setMenuOpen(false)} />}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
        {isMobile && (
          <MobileTopBar domain={domain} tab={route.tab} canGoBack={canGoBack} onBack={back} onMenu={() => setMenuOpen(true)} onSearch={() => setPaletteOpen(true)} />
        )}
        <main className="relative min-h-0 min-w-0 flex-1 bg-ink-950">
          {route.tab === 'prep' &&
            (prepTrack ? (
              <PrepView
                track={prepTrack}
                api={prepApi}
                item={route.item}
                onSelect={(item) => navigate({ domainId: domain.id, tab: 'prep', item })}
              />
            ) : (
              <div className="grid h-full place-items-center text-sm text-ink-400">Add prep/&lt;track&gt;/track.json to create a prep track.</div>
            ))}
          {route.tab === 'overview' && (
            <SectionReader
              doc={domain.xray}
              kind="xray"
              selected={route.item}
              onSelect={(slug) => navigate({ domainId: domain.id, tab: 'overview', item: slug })}
              api={api}
              emptyHint="This pack has no phase1-xray.md yet."
            />
          )}
          {route.tab === 'architecture' && (
            <ArchitectureView
              domain={domain}
              api={api}
              focus={route.focus}
              selected={route.item}
              onNavigate={({ focus, item }) => navigate({ domainId: domain.id, tab: 'architecture', focus, item })}
            />
          )}
          {route.tab === 'mocks' && (
            <SectionReader
              doc={domain.mocks}
              kind="mock"
              selected={route.item}
              onSelect={(slug) => navigate({ domainId: domain.id, tab: 'mocks', item: slug })}
              api={api}
              emptyHint="This pack has no phase3-mocks.md yet."
            />
          )}
          {route.tab === 'glossary' && <GlossaryView key={route.item ?? ''} domain={domain} initialQuery={route.item} />}
          {route.tab === 'progress' && <ProgressView domain={domain} api={api} onOpen={openEntry} />}
        </main>
        {isMobile && <MobileTabBar tab={route.tab} onTab={(tab) => navigate({ domainId: domain.id, tab })} />}
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} domain={domain} domains={DOMAINS} state={api.state} go={go} />
    </LinkContext.Provider>
  );
}

function EmptyState() {
  return (
    <div className="grid h-full place-items-center p-10">
      <div className="max-w-md text-center">
        <FolderPlus className="mx-auto h-8 w-8 text-ink-400" />
        <h1 className="mt-4 text-xl font-semibold text-ink-50">No domain packs found</h1>
        <p className="mt-2 text-sm text-ink-400">
          Create <code className="rounded bg-ink-800 px-1">domains/&lt;your-domain&gt;/pack.json</code>. Use{' '}
          <code className="rounded bg-ink-800 px-1">templates/DOMAIN_GENERATOR_PROMPT.md</code> to generate a full pack with an LLM.
        </p>
      </div>
    </div>
  );
}
