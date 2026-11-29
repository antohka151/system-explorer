import { useMemo, useRef, useState } from 'react';
import { IS_ARTIFACT, useCapability, type DownloadsCap } from '../lib/platform';
import { Download, HardDrive, Link2, ListChecks, Target, Upload, AlertTriangle, NotebookPen } from 'lucide-react';
import type { Domain, ItemKind, Status, UserState } from '../lib/types';
import { STATUSES, itemKey } from '../lib/types';
import type { UserStateApi } from '../lib/userState';
import { STATUS_META, relTime } from '../lib/ui';
import { ProgressBar, StatusDot } from './StatusControls';
import { Markdown } from './Markdown';

interface Entry {
  kind: ItemKind;
  id: string;
  title: string;
  sub?: string;
  priority?: number;
}

export function allEntries(domain: Domain): Entry[] {
  return [
    ...(domain.xray?.sections ?? []).map((s) => ({ kind: 'xray' as const, id: s.slug, title: s.title, sub: 'Phase 1 · X-Ray' })),
    ...domain.graph.nodes.map((n) => ({ kind: 'node' as const, id: n.id, title: n.label, sub: `Phase 2 · C4 ${n.level}`, priority: n.priority })),
    ...(domain.mocks?.sections ?? []).map((s) => ({ kind: 'mock' as const, id: s.slug, title: s.title, sub: 'Phase 3 · Mock' })),
  ];
}

export function countStatuses(entries: Entry[], state: UserState) {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const e of entries) counts[state.items[itemKey(e.kind, e.id)]?.status ?? 'todo']++;
  return counts;
}

export function ProgressView({ domain, api, onOpen }: { domain: Domain; api: UserStateApi; onOpen: (kind: ItemKind, id: string) => void }) {
  const entries = useMemo(() => allEntries(domain), [domain]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<UserState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { state } = api;

  const groups: { label: string; kind: ItemKind; filter?: (e: Entry) => boolean }[] = [
    { label: 'Phase 1 · X-Ray', kind: 'xray' },
    { label: 'Phase 2 · C4 L1 Context', kind: 'node', filter: (e) => e.sub?.endsWith('L1') ?? false },
    { label: 'Phase 2 · C4 L2 Containers', kind: 'node', filter: (e) => e.sub?.endsWith('L2') ?? false },
    { label: 'Phase 2 · C4 L3 Components', kind: 'node', filter: (e) => e.sub?.endsWith('L3') ?? false },
    { label: 'Phase 3 · Mocks', kind: 'mock' },
  ];

  const total = countStatuses(entries, state);
  const score = entries.length
    ? Math.round(((total.mastered + total.review * 0.66 + total.learning * 0.33) / entries.length) * 100)
    : 0;

  const nextUp = entries
    .filter((e) => (state.items[itemKey(e.kind, e.id)]?.status ?? 'todo') !== 'mastered')
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || rank(state, a) - rank(state, b))
    .slice(0, 8);

  const links = entries.flatMap((e) => (state.items[itemKey(e.kind, e.id)]?.links ?? []).map((l) => ({ ...l, entry: e })));
  links.sort((a, b) => b.addedAt.localeCompare(a.addedAt));

  const notes = entries
    .map((e) => ({ entry: e, item: state.items[itemKey(e.kind, e.id)] }))
    .filter((x) => x.item?.notes?.trim())
    .sort((a, b) => (b.item!.updatedAt ?? '').localeCompare(a.item!.updatedAt ?? ''));

  const exportJson = async () => {
    const json = JSON.stringify(state, null, 2);
    const filename = `${domain.id}-user-state.json`;
    if (IS_ARTIFACT) {
      const dl = await useCapability<DownloadsCap>('downloads');
      if (!dl) return setNotice('Saving files is not available here. Open the page in a browser on a computer to export.');
      try {
        await dl.save({ filename, data: json });
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code !== 'declined') setNotice('The export could not be saved here. Try again from a browser on a computer.');
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text());
      if (!parsed || typeof parsed !== 'object' || typeof parsed.items !== 'object') throw new Error();
      setPending(parsed as UserState);
      setNotice(null);
    } catch {
      setNotice('That file is not a progress export (expected JSON with an "items" object).');
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 md:px-10 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink-50">Progress</h1>
            <p className="mt-1 text-sm text-ink-400">
              {entries.length} trackable items · last change {relTime(state.updatedAt) || 'never'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip max-w-full truncate">
              <HardDrive className="h-3 w-3" />
              {api.persistence === 'disk'
                ? `domains/${domain.id}/user-state.json`
                : api.persistence === 'cloud'
                  ? 'Synced to your claude.ai account'
                  : 'This browser only'}
            </span>
            <button className="btn" onClick={() => void exportJson()}>
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import
            </button>
            <input
              ref={fileRef}
              id="import-file"
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void importJson(f);
              }}
            />
          </div>
        </div>

        {pending && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4 text-sm text-amber-100">
            <span className="min-w-0 flex-1">
              Replace your current progress with the imported file ({Object.keys(pending.items).length} items)? This can't be undone.
            </span>
            <button
              className="btn-accent"
              onClick={() => {
                api.replaceAll(pending);
                setPending(null);
              }}
            >
              Replace progress
            </button>
            <button className="btn" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-ink-600 bg-ink-900 p-4 text-sm text-ink-200">
            <span className="min-w-0 flex-1">{notice}</span>
            <button className="btn" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-[260px_1fr]">
          <div className="panel flex flex-col items-center justify-center p-6">
            <Ring value={score} />
            <div className="mt-3 text-xs text-ink-400">Weighted readiness</div>
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
              {STATUSES.map((s) => (
                <div key={s} className="flex items-center gap-2 text-ink-300">
                  <StatusDot status={s} /> {STATUS_META[s].label}
                  <span className="ml-auto font-mono text-ink-100">{total[s]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="panel space-y-4 p-6">
            {groups.map((g) => {
              const es = entries.filter((e) => e.kind === g.kind && (!g.filter || g.filter(e)));
              if (!es.length) return null;
              const c = countStatuses(es, state);
              return (
                <div key={g.label}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                    <span className="text-ink-200">{g.label}</span>
                    <span className="font-mono text-xs text-ink-400">
                      {c.mastered}/{es.length} mastered · {c.review} review · {c.learning} learning
                    </span>
                  </div>
                  <ProgressBar counts={c} total={es.length} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-100">
              <Target className="h-4 w-4 text-accent" /> Next up
            </h3>
            <ul className="space-y-0.5">
              {nextUp.map((e) => (
                <EntryRow key={`${e.kind}:${e.id}`} e={e} state={state} onOpen={onOpen} />
              ))}
              {!nextUp.length && <li className="text-sm text-ink-400">Everything mastered. Go run the mocks again.</li>}
            </ul>
          </div>
          <div className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-100">
              <Link2 className="h-4 w-4 text-accent" /> Attached threads <span className="text-ink-500">{links.length}</span>
            </h3>
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {links.map((l) => (
                <li key={l.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-ink-800">
                  <a href={l.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-ink-100 hover:text-accent">
                    {l.label}
                  </a>
                  <button onClick={() => onOpen(l.entry.kind, l.entry.id)} className="max-w-[45%] truncate text-xs text-ink-400 hover:text-ink-100">
                    {l.entry.title}
                  </button>
                </li>
              ))}
              {!links.length && <li className="text-sm text-ink-400">No chat links yet. Attach them from any study panel.</li>}
            </ul>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-100">
              <NotebookPen className="h-4 w-4 text-accent" /> Scratchpad
            </h3>
            <textarea
              className="input min-h-[220px] resize-y font-mono text-[13px] leading-6"
              placeholder="Domain-wide notes, questions to ask the interviewer, numbers to memorise…"
              value={state.scratchpad ?? ''}
              onChange={(e) => api.setScratchpad(e.target.value)}
            />
          </div>
          <div className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-100">
              <ListChecks className="h-4 w-4 text-accent" /> {domain.pack.studyPlan?.length ? 'Study plan' : 'Recent notes'}
            </h3>
            {domain.pack.studyPlan?.length ? (
              <ol className="space-y-2">
                {domain.pack.studyPlan.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="mt-0.5 font-mono text-[11px] text-ink-500">{String(i + 1).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1">
                      <Markdown compact className="prose-p:my-0">{s}</Markdown>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            {notes.length > 0 && (
              <div className={domain.pack.studyPlan?.length ? 'mt-5 border-t border-ink-800 pt-4' : ''}>
                {domain.pack.studyPlan?.length ? <div className="mb-2 text-[11px] uppercase tracking-wider text-ink-500">Recent notes</div> : null}
                <ul className="space-y-2">
                  {notes.slice(0, 6).map(({ entry, item }) => (
                    <li key={`${entry.kind}:${entry.id}`}>
                      <button onClick={() => onOpen(entry.kind, entry.id)} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-ink-800">
                        <div className="text-sm text-ink-100">{entry.title}</div>
                        <div className="line-clamp-2 text-xs text-ink-400">{item!.notes}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {domain.warnings.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-200">
              <AlertTriangle className="h-4 w-4" /> Domain pack warnings
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-amber-100/80">
              {domain.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

const ORDER: Record<Status, number> = { learning: 0, review: 1, todo: 2, mastered: 3 };
const rank = (state: UserState, e: Entry) => ORDER[state.items[itemKey(e.kind, e.id)]?.status ?? 'todo'];

function EntryRow({ e, state, onOpen }: { e: Entry; state: UserState; onOpen: (k: ItemKind, id: string) => void }) {
  return (
    <li>
      <button onClick={() => onOpen(e.kind, e.id)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-ink-800">
        <StatusDot status={state.items[itemKey(e.kind, e.id)]?.status} />
        <span className="min-w-0 flex-1 truncate text-sm text-ink-100">{e.title}</span>
        {e.priority === 3 && <span className="chip border-rose-500/40 py-0 text-[10px] text-rose-300">core</span>}
        <span className="text-[11px] text-ink-500">{e.sub}</span>
      </button>
    </li>
  );
}

function Ring({ value }: { value: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg width="120" height="120" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r={r} fill="none" stroke="#1f2126" strokeWidth="9" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="rgb(var(--accent))"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
        style={{ transition: 'stroke-dasharray 400ms ease' }}
      />
      <text x="60" y="66" textAnchor="middle" className="fill-ink-50 font-mono" fontSize="22" fontWeight="600">
        {value}%
      </text>
    </svg>
  );
}
