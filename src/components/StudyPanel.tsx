import { useEffect, useState } from 'react';
import { Link2, MessageSquarePlus, NotebookPen, Plus, Trash2, ExternalLink } from 'lucide-react';
import type { ItemState } from '../lib/types';
import type { UserStateApi } from '../lib/userState';
import { relTime } from '../lib/ui';
import { Confidence, StatusSegmented } from './StatusControls';

/**
 * The per-item study surface: status, confidence, notes, and attached AI chat links.
 * Used for C4 nodes, X-Ray sections and mock scenarios alike.
 */
export function StudyPanel({ itemKey, api, showAttempts }: { itemKey: string; api: UserStateApi; showAttempts?: boolean }) {
  const item: ItemState = api.state.items[itemKey] ?? {};
  const [notes, setNotes] = useState(item.notes ?? '');
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');

  // Resync local draft when switching items (or when state loads from disk).
  useEffect(() => setNotes(item.notes ?? ''), [itemKey, item.notes]);

  const addLink = () => {
    const u = url.trim();
    if (!u) return;
    const full = /^https?:\/\//i.test(u) ? u : `https://${u}`;
    api.addLink(itemKey, full, label.trim());
    setUrl('');
    setLabel('');
  };

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <StatusSegmented value={item.status} onChange={(status) => api.updateItem(itemKey, { status })} />
        <div className="flex items-center justify-between text-xs text-ink-400">
          <div className="flex items-center gap-2">
            <span>Confidence</span>
            <Confidence value={item.confidence} onChange={(confidence) => api.updateItem(itemKey, { confidence })} />
          </div>
          {showAttempts && (
            <div className="flex items-center gap-2">
              <span>Attempts</span>
              <span className="font-mono text-ink-100">{item.attempts ?? 0}</span>
              <button className="btn px-1.5 py-0.5" onClick={() => api.updateItem(itemKey, (i) => ({ attempts: (i.attempts ?? 0) + 1 }))}>
                <Plus className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
        {item.updatedAt && <div className="text-[11px] text-ink-500">Updated {relTime(item.updatedAt)}</div>}
      </section>

      <section>
        <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          <MessageSquarePlus className="h-3.5 w-3.5" /> AI chat threads & references
        </h4>
        <ul className="space-y-1.5">
          {(item.links ?? []).map((l) => (
            <li key={l.id} className="group flex items-center gap-2 rounded-md border border-ink-700/70 bg-ink-950/60 px-2.5 py-1.5">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-accent" />
              <a href={l.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm text-ink-100 hover:text-accent" title={l.url}>
                {l.label}
              </a>
              <span className="hidden text-[10px] text-ink-500 sm:block">{relTime(l.addedAt)}</span>
              <a href={l.url} target="_blank" rel="noreferrer" className="text-ink-400 hover:text-ink-100" aria-label="Open">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button onClick={() => api.removeLink(itemKey, l.id)} className="text-ink-500 opacity-0 transition hover:text-rose-400 group-hover:opacity-100" aria-label="Remove link">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            addLink();
          }}
        >
          <input className="input" placeholder="Paste a chat / doc URL…" value={url} onChange={(e) => setUrl(e.target.value)} />
          <div className="flex gap-1.5">
            <input className="input" placeholder="Label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} />
            <button type="submit" className="btn-accent shrink-0" disabled={!url.trim()}>
              <Plus className="h-3.5 w-3.5" /> Attach
            </button>
          </div>
        </form>
      </section>

      <section>
        <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          <NotebookPen className="h-3.5 w-3.5" /> Notes <span className="font-normal normal-case tracking-normal text-ink-500">· markdown</span>
        </h4>
        <textarea
          className="input min-h-[160px] resize-y font-mono text-[13px] leading-6"
          placeholder="Your own words: key numbers, failure modes, the answer you'd give out loud…"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            api.updateItem(itemKey, { notes: e.target.value });
          }}
        />
      </section>
    </div>
  );
}
