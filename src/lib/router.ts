import { useCallback, useEffect, useState } from 'react';
import { IS_ARTIFACT } from './platform';

export type Tab = 'prep' | 'overview' | 'architecture' | 'mocks' | 'glossary' | 'progress';
export const TABS: Tab[] = ['prep', 'overview', 'architecture', 'mocks', 'glossary', 'progress'];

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
    tab: TABS.includes(tab as Tab) ? (tab as Tab) : 'prep',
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

/**
 * Web build: hash routing (`#/domain/tab/item?focus=`), so views are linkable.
 * Artifact build: the claude.ai viewer only passes plain `#name` hashes, so routes live in memory
 * with an in-app back stack.
 */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => (IS_ARTIFACT ? { tab: 'prep' } : parseHash(window.location.hash)));
  const [stack, setStack] = useState<Route[]>([]);
  useEffect(() => {
    if (IS_ARTIFACT) return;
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const navigate = useCallback((r: Route, replace = false) => {
    if (IS_ARTIFACT) {
      setRoute((cur) => {
        if (toHash(cur) === toHash(r)) return cur;
        if (!replace) setStack((st) => [...st.slice(-49), cur]);
        return r;
      });
      return;
    }
    const h = toHash(r);
    if (h === window.location.hash) return;
    if (replace) {
      window.history.replaceState(null, '', h);
      setRoute(parseHash(h));
    } else window.location.hash = h;
  }, []);
  const back = useCallback(() => {
    if (!IS_ARTIFACT) return window.history.back();
    setStack((st) => {
      if (!st.length) return st;
      setRoute(st[st.length - 1]);
      return st.slice(0, -1);
    });
  }, []);
  return [route, navigate, back, IS_ARTIFACT ? stack.length > 0 : true] as const;
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

export const useIsMobile = () => useMediaQuery('(max-width: 767px)');
