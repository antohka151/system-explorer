import { useCallback, useEffect, useState } from 'react';

export type Tab = 'overview' | 'architecture' | 'mocks' | 'glossary' | 'progress';
export const TABS: Tab[] = ['overview', 'architecture', 'mocks', 'glossary', 'progress'];

export interface Route {
  domainId?: string;
  tab: Tab;
  /** Selected item: xray section slug, node id or mock slug. */
  item?: string;
  /** Architecture drill-down focus (node id). */
  focus?: string;
}

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [domainId, tab, item] = path.split('/').map((s) => (s ? decodeURIComponent(s) : undefined));
  const params = new URLSearchParams(query);
  return {
    domainId,
    tab: TABS.includes(tab as Tab) ? (tab as Tab) : 'overview',
    item,
    focus: params.get('focus') ?? undefined,
  };
}

export function toHash(r: Route): string {
  let h = `#/${encodeURIComponent(r.domainId ?? '')}/${r.tab}`;
  if (r.item) h += `/${encodeURIComponent(r.item)}`;
  if (r.focus) h += `?focus=${encodeURIComponent(r.focus)}`;
  return h;
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const navigate = useCallback((r: Route, replace = false) => {
    const h = toHash(r);
    if (h === window.location.hash) return;
    if (replace) {
      window.history.replaceState(null, '', h);
      setRoute(parseHash(h));
    } else window.location.hash = h;
  }, []);
  return [route, navigate] as const;
}
