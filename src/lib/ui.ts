import type { NodeKind, Status } from './types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const STATUS_META: Record<Status, { label: string; dot: string; text: string; ring: string; bg: string }> = {
  todo: { label: 'To do', dot: 'bg-ink-400', text: 'text-ink-300', ring: 'ring-ink-500/40', bg: 'bg-ink-700/40' },
  learning: { label: 'Learning', dot: 'bg-amber-400', text: 'text-amber-300', ring: 'ring-amber-400/40', bg: 'bg-amber-400/10' },
  review: { label: 'Review', dot: 'bg-sky-400', text: 'text-sky-300', ring: 'ring-sky-400/40', bg: 'bg-sky-400/10' },
  mastered: { label: 'Mastered', dot: 'bg-emerald-400', text: 'text-emerald-300', ring: 'ring-emerald-400/40', bg: 'bg-emerald-400/10' },
};

export const STATUS_HEX: Record<Status, string> = {
  todo: '#5d626c',
  learning: '#fbbf24',
  review: '#38bdf8',
  mastered: '#34d399',
};

export const KIND_META: Record<NodeKind, { label: string; color: string }> = {
  person: { label: 'Person', color: '#f0abfc' },
  system: { label: 'Software System', color: '#7c8cff' },
  external: { label: 'External System', color: '#8a8f98' },
  container: { label: 'Container', color: '#60a5fa' },
  component: { label: 'Component', color: '#2dd4bf' },
  datastore: { label: 'Data Store', color: '#fb923c' },
  queue: { label: 'Queue / Stream', color: '#facc15' },
  compute: { label: 'Compute', color: '#a3e635' },
  boundary: { label: 'Boundary', color: '#94a3b8' },
};

export function hexToRgbTriple(hex?: string): string | null {
  if (!hex) return null;
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  return m.slice(1).map((x) => parseInt(x, 16)).join(' ');
}

export function relTime(iso?: string) {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  if (d < 86400 * 30) return `${Math.floor(d / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}
