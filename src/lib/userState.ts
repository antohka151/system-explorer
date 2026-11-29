import { useCallback, useEffect, useRef, useState } from 'react';
import { IS_ARTIFACT, useCapability, type Db, type DbDocRef, type UserCap } from './platform';
import type { ChatLink, ItemState, UserState } from './types';

export type Persistence = 'loading' | 'disk' | 'cloud' | 'local';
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

/** Per-user private document in the Artifact's store: data/users/<uid>/<domainId>. Synced across devices. */
async function cloudRef(domainId: string): Promise<DbDocRef | null> {
  if (!IS_ARTIFACT) return null;
  const [db, user] = await Promise.all([useCapability<Db>('db'), useCapability<UserCap>('user')]);
  if (!db || !user) return null;
  const uid = await user.id().catch(() => null);
  if (!uid) return null;
  try {
    return db.collection(`data/users/${uid}`).doc(domainId.replace(/[^A-Za-z0-9_\-.~:@+]/g, '_'));
  } catch {
    return null;
  }
}

function fromCloud(data?: Record<string, unknown>): UserState | null {
  if (!data || typeof data.json !== 'string') return null;
  try {
    return normalize(JSON.parse(data.json));
  } catch {
    return null;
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
  const cloud = useRef<DbDocRef | null>(null);
  const writing = useRef<Promise<unknown>>(Promise.resolve());

  /** One write at a time to the document; the latest state wins. */
  const writeCloud = useCallback((s: UserState) => {
    const ref = cloud.current;
    if (!ref) return Promise.resolve(false);
    const run = writing.current.then(() =>
      ref.set({ json: JSON.stringify(s), updatedAt: s.updatedAt ?? '' }).then(
        () => true,
        () => false,
      ),
    );
    writing.current = run;
    return run;
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadedFor.current = null;
    setPersistence('loading');
    let unsub: (() => void) | undefined;
    (async () => {
      const local = readLocal(domainId);
      const ref = await cloudRef(domainId);
      if (cancelled) return;
      if (ref) {
        cloud.current = ref;
        let first = true;
        const timer = window.setTimeout(() => {
          // Store unreachable: work from the local copy; writes still go to the store when it answers.
          if (first && !cancelled) {
            first = false;
            const chosen = local ?? normalize(seed);
            setState(chosen);
            latest.current = chosen;
            setPersistence('cloud');
            loadedFor.current = domainId;
          }
        }, 10000);
        unsub = ref.onSnapshot(
          (snap) => {
            if (cancelled || snap.metadata.hasPendingWrites) return;
            const remote = fromCloud(snap.data());
            if (first) {
              if (snap.metadata.fromCache && !remote) return; // wait for the real answer
              first = false;
              window.clearTimeout(timer);
              const chosen = pickNewer(remote, local) ?? normalize(seed);
              setState(chosen);
              latest.current = chosen;
              setPersistence('cloud');
              loadedFor.current = domainId;
              if (chosen !== remote && (chosen.updatedAt || Object.keys(chosen.items).length)) void writeCloud(chosen);
              return;
            }
            // Live update from another device: adopt it only if it is newer than what we hold.
            if (remote && (remote.updatedAt ?? '') > (latest.current.updatedAt ?? '')) {
              setState(remote);
              latest.current = remote;
              writeLocal(domainId, remote);
            }
          },
          () => {
            window.clearTimeout(timer);
            if (first && !cancelled) {
              first = false;
              cloud.current = null;
              const chosen = local ?? normalize(seed);
              setState(chosen);
              latest.current = chosen;
              setPersistence('local');
              loadedFor.current = domainId;
            }
          },
        );
        return;
      }
      cloud.current = null;
      const disk = IS_ARTIFACT ? null : await fetchDisk(domainId);
      if (cancelled) return;
      if (disk) {
        const chosen = pickNewer(disk, local)!;
        setState(chosen);
        latest.current = chosen;
        setPersistence('disk');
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
      unsub?.();
    };
  }, [domainId, seed]);

  const flush = useCallback(
    async (s: UserState) => {
      writeLocal(domainId, s);
      if (persistence === 'cloud') {
        const ok = await writeCloud(s);
        setSaveStatus(ok ? 'saved' : 'error');
        return;
      }
      if (persistence === 'local') {
        setSaveStatus('saved');
        return;
      }
      const ok = await postDisk(domainId, s);
      if (!ok) setPersistence('local');
      setSaveStatus('saved');
    },
    [domainId, persistence, writeCloud],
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
