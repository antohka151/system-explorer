/**
 * Runtime target. `artifact` = the single-file build published as a claude.ai Artifact
 * (`npm run build:artifact`); `web` = Vite dev server / ordinary static hosting.
 */
export const IS_ARTIFACT = import.meta.env.VITE_TARGET === 'artifact';

type Use = <T = unknown>(name: string) => Promise<T | null>;
interface ClaudeHost {
  use: Use;
}

/** Resolve an Artifact runtime capability, or null outside a claude.ai viewer. */
export async function useCapability<T>(name: string): Promise<T | null> {
  const c = (window as unknown as { claude?: ClaudeHost }).claude;
  if (!c?.use) return null;
  try {
    return await c.use<T>(name);
  } catch {
    return null;
  }
}

// Minimal shapes of the capabilities we use (see the platform's db.d.ts / user.d.ts / downloads.d.ts).
export interface DbSnap {
  exists: boolean;
  data(): Record<string, unknown> | undefined;
  metadata: { fromCache: boolean; hasPendingWrites: boolean };
}
export interface DbDocRef {
  get(): Promise<DbSnap>;
  set(data: Record<string, unknown>): Promise<void>;
  onSnapshot(next: (s: DbSnap) => void, error?: (e: { code: string }) => void): () => void;
}
export interface Db {
  collection(path: string): { doc(id: string): DbDocRef };
}
export interface UserCap {
  id(): Promise<string | null>;
}
export interface DownloadsCap {
  save(req: { filename: string; data: string | Blob }): Promise<{ status: string }>;
}
