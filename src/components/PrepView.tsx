import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  ExternalLink,
  Mic,
  Trash2,
} from 'lucide-react';
import type { UserStateApi } from '../lib/userState';
import { type PrepTrack, type ScreenBrief } from '../lib/prep';
import { useIsMobile } from '../lib/router';
import { cx } from '../lib/ui';
import { Markdown } from './Markdown';
import { PitchPage } from './PitchPage';


/** A call: a brief shipped as a file, or one you added in the app. */
interface Call {
  key: string; // item key in state: "screen:<id>" or "custom:<id>"
  id: string;
  custom: boolean;
  meta: Record<string, string>;
  brief?: ScreenBrief;
}

export function PrepView({
  track,
  api,
  item,
  onSelect,
}: {
  track: PrepTrack;
  api: UserStateApi;
  item?: string;
  onSelect: (item: string) => void;
}) {
  const isMobile = useIsMobile();
  const items = api.state.items;

  const calls = useMemo<Call[]>(() => {
    const fromFiles = track.screens.map((b) => ({ key: `screen:${b.id}`, id: b.id, custom: false, meta: b.meta, brief: b }));
    const custom = Object.entries(items)
      .filter(([k, v]) => k.startsWith('custom:') && v.meta && !v.meta.deleted)
      .map(([k, v]) => ({ key: k, id: k.slice(7), custom: true, meta: v.meta! }));
    return [...fromFiles, ...custom].sort((a, b) => (a.meta.when ?? '').localeCompare(b.meta.when ?? ''));
  }, [track.screens, items]);

  // Default view: your pitch (the thing you read before every call).
  const current = item ?? (track.pitch ? 'pitch' : 'playbook');
  const kind = current.includes(':') ? current.slice(0, current.indexOf(':')) : current;

  const nav = (
    <PrepNav
      track={track}
      calls={calls}
      current={current}
      onSelect={onSelect}
      onAddCall={() => {
        const cid = Math.random().toString(36).slice(2, 9);
        api.updateItem(`custom:${cid}`, { meta: { company: '', role: '', when: '', interviewer: '', stage: 'Recruiter screen', links: '' } });
        onSelect(`custom:${cid}`);
      }}
    />
  );

  let content: ReactNode;
  if (kind === 'pitch') {
    content = track.pitch ? <PitchPage pitch={track.pitch} api={api} /> : <NotFound />;
  } else if (kind === 'answer') {
    const ans = track.answers.find((a) => `answer:${a.id}` === current);
    content = ans ? <PitchPage key={ans.id} pitch={ans} api={api} /> : <NotFound />;
  } else if (kind === 'playbook') {
    content = <PlaybookPage track={track} />;
  } else if (kind === 'screen' || kind === 'custom') {
    const call = calls.find((c) => c.key === current);
    content = call ? (
      <CallPage
        call={call}
        api={api}
        onOpen={onSelect}
        onDeleted={() => onSelect('pitch')}
      />
    ) : (
      <NotFound />
    );
  } else content = <NotFound />;

  return (
    <div className="flex h-full min-h-0">
      {!isMobile && <aside className="flex w-72 shrink-0 flex-col border-r border-ink-800 bg-ink-900/40">{nav}</aside>}
      <div className="min-w-0 flex-1 overflow-y-auto">
        {isMobile && (
          <div className="sticky top-0 z-10 border-b border-ink-800 bg-ink-950/95 px-3 py-2 backdrop-blur">
            <MobilePicker track={track} calls={calls} current={current} onSelect={onSelect} />
          </div>
        )}
        <div key={current} className="animate-in mx-auto max-w-5xl px-4 py-6 md:px-10 md:py-10">
          {content}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- navigation

function PrepNav({
  track,
  calls,
  current,
  onSelect,
  onAddCall,
}: {
  track: PrepTrack;
  calls: Call[];
  current: string;
  onSelect: (k: string) => void;
  onAddCall: () => void;
}) {
  const row = (key: string, label: ReactNode, right?: ReactNode, sub?: ReactNode) => (
    <button
      key={key}
      onClick={() => onSelect(key)}
      className={cx(
        'flex w-full items-start gap-2 rounded-md px-2.5 py-1.5 text-left transition',
        current === key ? 'bg-ink-800 text-ink-50' : 'text-ink-300 hover:bg-ink-850 hover:text-ink-100',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium leading-5">{label}</span>
        {sub && <span className="block truncate text-[11px] text-ink-500">{sub}</span>}
      </span>
      {right}
    </button>
  );
  const head = (t: string, extra?: ReactNode) => (
    <div className="flex items-center justify-between px-2.5 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
      {t}
      {extra}
    </div>
  );

  return (
    <nav className="flex-1 overflow-y-auto p-2">
      {track.pitch && (
        <>
          {head('Your story')}
          {row('pitch', track.pitch.title, undefined, 'tell me about yourself, per role')}
          {track.answers.map((a) => row(`answer:${a.id}`, a.title, undefined, 'ready answer'))}
        </>
      )}
      {head('Read first')}
      {row('playbook', track.playbook?.title ?? 'Before every screen', undefined, 'setup, psychology, call shape')}

      {head(
        'Calls',
        <button onClick={onAddCall} className="flex items-center gap-1 normal-case tracking-normal text-ink-400 hover:text-accent">
          <CalendarPlus className="h-3 w-3" /> Add
        </button>,
      )}
      {calls.map((c) => row(c.key, c.meta.company || 'New call', <WhenBadge when={c.meta.when} />, c.meta.role || c.meta.stage))}
      {!calls.length && <div className="px-2.5 py-1 text-xs text-ink-500">No calls yet.</div>}

    </nav>
  );
}

function MobilePicker({
  track,
  calls,
  current,
  onSelect,
}: {
  track: PrepTrack;
  calls: Call[];
  current: string;
  onSelect: (k: string) => void;
}) {
  return (
    <div className="relative">
      <select id="prep-picker" aria-label="Jump to" className="input appearance-none pr-8 text-[13px]" value={current} onChange={(e) => onSelect(e.target.value)}>
        {track.pitch && (
          <optgroup label="Your story">
            <option value="pitch">{track.pitch.title}</option>
            {track.answers.map((a) => (
              <option key={a.id} value={`answer:${a.id}`}>
                {a.title}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Read first">
          <option value="playbook">{track.playbook?.title ?? 'Before every screen'}</option>
        </optgroup>
        <optgroup label="Upcoming calls">
          {calls.map((c) => (
            <option key={c.key} value={c.key}>
              {c.meta.company || 'New call'} {c.meta.when ? `· ${fmtWhen(c.meta.when, true)}` : ''}
            </option>
          ))}
        </optgroup>
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-ink-400" />
    </div>
  );
}

// ---------------------------------------------------------------- pages

function PlaybookPage({ track }: { track: PrepTrack }) {
  const pb = track.playbook;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{pb?.title ?? 'Before every screen'}</h1>
      </div>
      {pb ? (
        <>
          {pb.preamble && <Markdown>{pb.preamble}</Markdown>}
          {pb.sections.map((s) => (
            <section key={s.slug} className="mt-8">
              <h2 className="mb-3 border-b border-ink-700/60 pb-2 text-xl font-semibold tracking-tight text-ink-50">{s.title}</h2>
              <Markdown>{s.body}</Markdown>
            </section>
          ))}
        </>
      ) : (
        <p className="text-sm text-ink-400">Add prep/{track.id}/playbook.md.</p>
      )}
    </div>
  );
}

const CALL_FIELDS: { key: string; label: string; type?: string; placeholder?: string }[] = [
  { key: 'company', label: 'Company' },
  { key: 'role', label: 'Role' },
  { key: 'when', label: 'When', type: 'datetime-local' },
  { key: 'interviewer', label: 'Interviewer', placeholder: 'Name, role, agency or in-house' },
  { key: 'stage', label: 'Stage' },
  { key: 'salary', label: 'Salary / band' },
  { key: 'links', label: 'Job description link' },
];

function CallPage({
  call,
  api,
  onOpen,
  onDeleted,
}: {
  call: Call;
  api: UserStateApi;
  onOpen: (k: string) => void;
  onDeleted: () => void;
}) {
  const st = api.state.items[call.key] ?? {};
  const mine = st.meta ?? {};
  const meta = call.custom ? mine : call.meta;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const setMine = (k: string, v: string) => api.updateItem(call.key, (i) => ({ meta: { ...(i.meta ?? {}), [k]: v } }));

  const link = linkOf(meta.links);

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{meta.stage || 'Call'}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{meta.company || 'New call'}</h1>
          {meta.role && <div className="mt-1 text-sm text-ink-300">{meta.role}</div>}
        </div>
        <button className="btn-accent" onClick={() => onOpen('pitch')}>
          <Mic className="h-3.5 w-3.5" /> Your pitch
        </button>
      </div>

      {meta.when && <Countdown when={meta.when} />}

      {call.custom ? (
        <div className="mt-5 grid gap-3 rounded-xl border border-ink-700/70 bg-ink-900/60 p-4 sm:grid-cols-2">
          {CALL_FIELDS.map((f) => (
            <label key={f.key} className="block text-xs text-ink-400">
              {f.label}
              <input
                id={`call-${call.id}-${f.key}`}
                type={f.type ?? 'text'}
                className="input mt-1"
                placeholder={f.placeholder}
                value={f.type === 'datetime-local' ? toLocalInput(mine[f.key]) : mine[f.key] ?? ''}
                onChange={(e) => setMine(f.key, f.type === 'datetime-local' && e.target.value ? new Date(e.target.value).toISOString() : e.target.value)}
              />
            </label>
          ))}
          <div className="flex items-end justify-end sm:col-span-2">
            {confirmDelete ? (
              <span className="flex items-center gap-2 text-xs text-ink-300">
                Delete this call and its notes?
                <button
                  className="btn border-rose-500/50 text-rose-300"
                  onClick={() => {
                    api.updateItem(call.key, (i) => ({ meta: { ...(i.meta ?? {}), deleted: '1' } }));
                    onDeleted();
                  }}
                >
                  Delete
                </button>
                <button className="btn" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
              </span>
            ) : (
              <button className="btn-ghost text-ink-500 hover:text-rose-300" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete call
              </button>
            )}
          </div>
        </div>
      ) : (
        <dl className="mt-5 grid gap-x-6 gap-y-2 rounded-xl border border-ink-700/70 bg-ink-900/60 p-4 text-sm sm:grid-cols-2">
          {(['interviewer', 'location', 'salary'] as const).map(
            (k) =>
              meta[k] && (
                <div key={k} className="min-w-0">
                  <dt className="text-[11px] uppercase tracking-wider text-ink-500">{k}</dt>
                  <dd className="text-ink-200">{meta[k]}</dd>
                </div>
              ),
          )}
          {link && (
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-ink-500">Links</dt>
              <dd>
                <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  {link.label} <ExternalLink className="h-3 w-3" />
                </a>
              </dd>
            </div>
          )}
        </dl>
      )}

      {/* Run-sheet: the 2-minute view, built only from your own words */}
      <section className="mt-6 rounded-xl border border-accent/30 bg-accent/[0.04] p-4 md:p-5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">Your run-sheet · read this last</h2>
        <div className="mt-3 grid gap-5 md:grid-cols-2">
          <div>
            <FieldLabel>Your pitch</FieldLabel>
            <button onClick={() => onOpen('pitch')} className="btn mt-1.5">
              <Mic className="h-3.5 w-3.5" /> Open your pitch
            </button>
          </div>
          <div>
            <FieldLabel htmlFor={`why-${call.id}`}>Why this company · your words</FieldLabel>
            <textarea
              id={`why-${call.id}`}
              className="input mt-1.5 min-h-[110px] resize-y font-mono text-[13px] leading-6"
              placeholder="Why *this* company, in your own words."
              value={mine.why ?? ''}
              onChange={(e) => setMine('why', e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor={`qs-${call.id}`}>Your questions for them</FieldLabel>
            <textarea
              id={`qs-${call.id}`}
              className="input mt-1.5 min-h-[110px] resize-y text-[13px] leading-6"
              placeholder="2–3 questions in your own words. Suggestions are in the brief below."
              value={mine.questions ?? ''}
              onChange={(e) => setMine('questions', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* The brief (file-based calls) */}
      {call.brief && (
        <div className="mt-8">
          {call.brief.doc.preamble && <Markdown>{call.brief.doc.preamble}</Markdown>}
          {call.brief.doc.sections.map((s) => (
            <section key={s.slug} className="mt-8">
              <h2 className="mb-3 border-b border-ink-700/60 pb-2 text-xl font-semibold tracking-tight text-ink-50">{s.title}</h2>
              <Markdown>{s.body}</Markdown>
            </section>
          ))}
        </div>
      )}
      {call.custom && (
        <section className="mt-6">
          <FieldLabel htmlFor={`notes-${call.id}`}>Notes about the company & role</FieldLabel>
          <textarea
            id={`notes-${call.id}`}
            className="input mt-1.5 min-h-[140px] resize-y text-[13px] leading-6"
            placeholder="What they do, 2–3 JD lines that match you, anything the recruiter said. Ask Claude to write a full brief for this call if you want one."
            value={mine.notes ?? ''}
            onChange={(e) => setMine('notes', e.target.value)}
          />
        </section>
      )}

      {/* After the call */}
      <section className="mt-8 rounded-xl border border-ink-700/70 bg-ink-900/60 p-4 md:p-5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">After the call · 3-minute debrief</h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {['Upcoming', 'Done', 'Next stage', 'Rejected', 'Withdrew'].map((o) => (
            <button
              key={o}
              onClick={() => setMine('outcome', o)}
              className={cx('chip', (mine.outcome ?? 'Upcoming') === o ? 'border-accent/60 text-ink-50' : 'hover:text-ink-100')}
            >
              {(mine.outcome ?? 'Upcoming') === o && <Check className="h-3 w-3" />} {o}
            </button>
          ))}
        </div>
        <textarea
          id={`debrief-${call.id}`}
          className="input mt-3 min-h-[120px] resize-y text-[13px] leading-6"
          placeholder="What did they ask that you didn't expect? Which answer felt weakest? What did you learn about the role? Next steps?"
          value={mine.debrief ?? ''}
          onChange={(e) => setMine('debrief', e.target.value)}
        />
      </section>
    </>
  );
}

// ---------------------------------------------------------------- bits

function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
      {children}
    </label>
  );
}

function NotFound() {
  return <div className="py-20 text-center text-sm text-ink-400">Nothing here. Pick something from the list.</div>;
}

function linkOf(s?: string) {
  if (!s) return null;
  const [label, url] = s.includes('|') ? s.split('|').map((x) => x.trim()) : ['Job description', s.trim()];
  return /^https:\/\//.test(url) ? { label: label || 'Link', url } : null;
}

function toLocalInput(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmtWhen(iso: string, short = false) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const day = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return short ? `${day} ${time}` : `${day}, ${time} your time`;
}

function useNow(ms = 30_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

function WhenBadge({ when }: { when?: string }) {
  const now = useNow();
  if (!when) return null;
  const t = new Date(when).getTime();
  if (isNaN(t)) return null;
  const diff = t - now;
  const d = new Date(when);
  const sameDay = d.toDateString() === new Date(now).toDateString();
  const tomorrow = d.toDateString() === new Date(now + 86400_000).toDateString();
  const label = diff < -3600_000 ? 'past' : sameDay ? 'today' : tomorrow ? 'tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short' });
  return (
    <span
      className={cx(
        'mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold',
        label === 'today' ? 'bg-accent text-ink-950' : label === 'past' ? 'text-ink-600' : 'bg-ink-800 text-ink-300',
      )}
    >
      {label}
    </span>
  );
}

function Countdown({ when }: { when: string }) {
  const now = useNow(15_000);
  const t = new Date(when).getTime();
  if (isNaN(t)) return null;
  const diff = t - now;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 3600_000);
  const m = Math.floor((abs % 3600_000) / 60_000);
  const rel = diff > 0 ? `in ${h ? `${h}h ` : ''}${m}m` : abs < 3600_000 ? 'happening now' : `${h >= 24 ? `${Math.floor(h / 24)}d` : `${h}h`} ago`;
  const gmt = new Date(when).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  return (
    <div className={cx('mt-4 inline-flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm', diff > 0 && diff < 3 * 3600_000 ? 'border-accent/50 bg-accent/10 text-ink-50' : 'border-ink-700 text-ink-300')}>
      <CalendarClock className="h-4 w-4 text-accent" />
      <span>{fmtWhen(when)}</span>
      <span className="text-ink-500">· {gmt} London</span>
      <span className="font-semibold">· {rel}</span>
    </div>
  );
}
