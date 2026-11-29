import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatLink, ItemState, UserState } from './types';

export type Persistence = 'loading' | 'disk' | 'local';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const empty = (): UserState => ({ version: 1, items: {} });
const lsKey = (domainId: string) => `system-explorer:user-state:${domainId}`;

function normalize(raw: unknown): UserState {
  if (!raw || typeof raw !== 'object') return empty();
  const r = raw as Partial<UserState>;
  return { version: 1, items: r.items && typeof r.items === 'object' ? r.items : {}, scratchpad: r.scratchpad, updatedAt: r.updatedAt };
}

function readLocal(domainId: string): UserState | null {
  try {
    const s = localStorage.getItem(lsKey(domainId));
    return s ? normalize(JSON.parse(s)) : null;
  } catch {
    return null;
  }
}

function writeLocal(domainId: string, state: UserState) {
  try {
    localStorage.setItem(lsKey(domainId), JSON.stringify(state));
  } catch {
    /* storage full / blocked: nothing else we can do */
  }
}

async function fetchDisk(domainId: string): Promise<UserState | null> {
  try {
    const res = await fetch(`/api/user-state/${encodeURIComponent(domainId)}`, { cache: 'no-store' });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return null;
    return normalize(await res.json());
  } catch {
    return null;
  }
}

async function postDisk(domainId: string, state: UserState): Promise<boolean> {
  try {
    const res = await fetch(`/api/user-state/${encodeURIComponent(domainId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Newest-wins merge on load so offline edits made in localStorage aren't lost. */
function pickNewer(a: UserState | null, b: UserState | null): UserState | null {
  if (!a) return b;
  if (!b) return a;
  return (b.updatedAt ?? '') > (a.updatedAt ?? '') ? b : a;
}

export function useUserState(domainId: string, seed?: Partial<UserState>) {
  const [state, setState] = useState<UserState>(empty);
  const [persistence, setPersistence] = useState<Persistence>('loading');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const timer = useRef<number>();
  const latest = useRef(state);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadedFor.current = null;
    setPersistence('loading');
    (async () => {
      const disk = await fetchDisk(domainId);
      const local = readLocal(domainId);
      if (cancelled) return;
      if (disk) {
        const chosen = pickNewer(disk, local)!;
        setState(chosen);
        latest.current = chosen;
        setPersistence('disk');
        // Local had newer offline edits: push them to disk.
        if (chosen !== disk) void postDisk(domainId, chosen);
      } else {
        const chosen = local ?? normalize(seed);
        setState(chosen);
        latest.current = chosen;
        setPersistence('local');
      }
      loadedFor.current = domainId;
    })();
    return () => {
      cancelled = true;
    };
  }, [domainId, seed]);

  const flush = useCallback(
    async (s: UserState) => {
      writeLocal(domainId, s);
      if (persistence === 'local') {
        setSaveStatus('saved');
        return;
      }
      const ok = await postDisk(domainId, s);
      if (!ok) setPersistence('local');
      setSaveStatus('saved');
    },
    [domainId, persistence],
  );

  const commit = useCallback(
    (updater: (s: UserState) => UserState) => {
      if (loadedFor.current !== domainId) return;
      setState((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() };
        latest.current = next;
        return next;
      });
      setSaveStatus('saving');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(latest.current), 450);
    },
    [domainId, flush],
  );

  useEffect(() => {
    const onUnload = () => {
      if (saveStatus === 'saving') writeLocal(domainId, latest.current);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [domainId, saveStatus]);

  const updateItem = useCallback(
    (key: string, patch: Partial<ItemState> | ((i: ItemState) => Partial<ItemState>)) =>
      commit((s) => {
        const cur = s.items[key] ?? {};
        const p = typeof patch === 'function' ? patch(cur) : patch;
        return { ...s, items: { ...s.items, [key]: { ...cur, ...p, updatedAt: new Date().toISOString() } } };
      }),
    [commit],
  );

  const addLink = useCallback(
    (key: string, url: string, label: string) =>
      updateItem(key, (i) => ({
        links: [
          ...(i.links ?? []),
          { id: Math.random().toString(36).slice(2, 10), url, label: label || hostLabel(url), addedAt: new Date().toISOString() } as ChatLink,
        ],
      })),
    [updateItem],
  );

  const removeLink = useCallback(
    (key: string, id: string) => updateItem(key, (i) => ({ links: (i.links ?? []).filter((l) => l.id !== id) })),
    [updateItem],
  );

  const setScratchpad = useCallback((text: string) => commit((s) => ({ ...s, scratchpad: text })), [commit]);

  const replaceAll = useCallback((s: UserState) => commit(() => normalize(s)), [commit]);

  return { state, persistence, saveStatus, updateItem, addLink, removeLink, setScratchpad, replaceAll };
}

export function hostLabel(url: string) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    if (h.includes('claude.ai')) return 'Claude chat';
    if (h.includes('chatgpt.com') || h.includes('openai.com')) return 'ChatGPT chat';
    if (h.includes('gemini.google')) return 'Gemini chat';
    if (h.includes('perplexity')) return 'Perplexity thread';
    return h;
  } catch {
    return 'Link';
  }
}

export type UserStateApi = ReturnType<typeof useUserState>;
