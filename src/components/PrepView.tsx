import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { ItemState } from '../lib/types';
import type { UserStateApi } from '../lib/userState';
import { type PrepTrack, type ScreenBrief, targetSeconds } from '../lib/prep';
import { useIsMobile } from '../lib/router';
import { cx, relTime } from '../lib/ui';
import { Markdown } from './Markdown';
import { PitchPage } from './PitchPage';

type Section = { slug: string; title: string; body: string; meta: Record<string, string> };

/** A call: a brief shipped as a file, or one you added in the app. */
interface Call {
  key: string; // item key in state: "screen:<id>" or "custom:<id>"
  id: string;
  custom: boolean;
  meta: Record<string, string>;
  brief?: ScreenBrief;
}

const PITCH = 'tell-me-about-yourself';
const likelihood = (q: Section) => Number(q.meta.likelihood ?? 0) || 0;
const isCore = (q: Section) => likelihood(q) >= 80 || q.meta.priority === 'core';
/** Sections in the order they come up in a call; questions inside each are sorted by likelihood. */
const PHASES: { group: string; label: string; hint: string }[] = [
  { group: 'Opening', label: 'Opening', hint: 'First minutes, usually right after their pitch' },
  { group: 'Motivation', label: 'Middle · Motivation', hint: 'Why you, why now, why them' },
  { group: 'Experience', label: 'Middle · Experience', hint: 'What you have done' },
  { group: 'Logistics', label: 'Logistics', hint: 'Usually toward the end, sometimes up front' },
  { group: 'Closing', label: 'Closing', hint: 'Last 5 minutes' },
];
const phaseIndex = (q: Section) => {
  const i = PHASES.findIndex((p) => p.group === q.meta.group);
  return i === -1 ? PHASES.length : i;
};
/** Call order first, then likelihood. */
const byCallOrder = (a: Section, b: Section) => phaseIndex(a) - phaseIndex(b) || likelihood(b) - likelihood(a);
const WHY_COMPANY = 'why-this-company-this-role';
const QUESTIONS_SLUG = 'your-questions-for-them';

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
  const [practice, setPractice] = useState<{ queue: string[]; idx: number } | null>(null);
  const items = api.state.items;

  const calls = useMemo<Call[]>(() => {
    const fromFiles = track.screens.map((b) => ({ key: `screen:${b.id}`, id: b.id, custom: false, meta: b.meta, brief: b }));
    const custom = Object.entries(items)
      .filter(([k, v]) => k.startsWith('custom:') && v.meta && !v.meta.deleted)
      .map(([k, v]) => ({ key: k, id: k.slice(7), custom: true, meta: v.meta! }));
    return [...fromFiles, ...custom].sort((a, b) => (a.meta.when ?? '').localeCompare(b.meta.when ?? ''));
  }, [track.screens, items]);

  const byLikelihood = useMemo(() => [...track.questions].sort(byCallOrder), [track.questions]);
  const core = byLikelihood.filter(isCore);
  const filled = track.questions.filter((q) => items[`q:${q.slug}`]?.anchors?.trim()).length;

  // Default view: the next upcoming call, else the playbook.
  const nextCall = calls.find((c) => !c.meta.when || new Date(c.meta.when).getTime() > Date.now() - 2 * 3600_000);
  const current = item ?? (nextCall ? nextCall.key : 'playbook');
  const [kind, id] = current.includes(':') ? [current.slice(0, current.indexOf(':')), current.slice(current.indexOf(':') + 1)] : [current, ''];

  const nav = (
    <PrepNav
      track={track}
      calls={calls}
      current={current}
      filled={filled}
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
  } else if (kind === 'playbook') {
    content = (
      <PlaybookPage
        track={track}
        coreCount={core.length}
        onDrill={() => setPractice({ queue: core.map((q) => q.slug), idx: 0 })}
      />
    );
  } else if (kind === 'questions') {
    content = (
      <QuestionsIndex
        questions={byLikelihood}
        items={items}
        onOpen={onSelect}
        onDrill={() => setPractice({ queue: core.map((q) => q.slug), idx: 0 })}
      />
    );
  } else if (kind === 'q') {
    const i = byLikelihood.findIndex((x) => x.slug === id);
    const q = byLikelihood[i];
    content = q ? (
      <QuestionPage
        q={q}
        api={api}
        prev={byLikelihood[i - 1]}
        next={byLikelihood[i + 1]}
        onOpen={onSelect}
        onPractice={() => setPractice({ queue: [q.slug], idx: 0 })}
      />
    ) : (
      <NotFound />
    );
  } else if (kind === 'screen' || kind === 'custom') {
    const call = calls.find((c) => c.key === current);
    content = call ? (
      <CallPage
        call={call}
        track={track}
        api={api}
        onOpen={onSelect}
        onPractice={(slugs) => setPractice({ queue: slugs, idx: 0 })}
        onDeleted={() => onSelect('playbook')}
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
      {practice && (
        <PracticeOverlay
          track={track}
          api={api}
          queue={practice.queue}
          idx={practice.idx}
          onIdx={(i) => setPractice({ ...practice, idx: i })}
          onClose={() => setPractice(null)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- navigation

function PrepNav({
  track,
  calls,
  current,
  filled,
  onSelect,
  onAddCall,
}: {
  track: PrepTrack;
  calls: Call[];
  current: string;
  filled: number;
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
        </>
      )}
      {head('Read first')}
      {row('playbook', track.playbook?.title ?? 'Before every screen', undefined, 'setup, psychology, call shape')}

      {head('Prepare')}
      {row(
        'questions',
        'Screen questions',
        <span className="mt-0.5 shrink-0 font-mono text-[10px] text-ink-500">
          {filled}/{track.questions.length}
        </span>,
        'by call stage · your anchors',
      )}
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
        <optgroup label="Prepare">
          <option value="questions">Screen questions</option>
          {/* Questions are opened from the questions page; only the open one is listed so the picker shows it. */}
          {current.startsWith('q:') && (
            <option value={current}>↳ {track.questions.find((q) => `q:${q.slug}` === current)?.title ?? 'Question'}</option>
          )}
        </optgroup>
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-ink-400" />
    </div>
  );
}

// ---------------------------------------------------------------- pages

function PlaybookPage({ track, coreCount, onDrill }: { track: PrepTrack; coreCount: number; onDrill: () => void }) {
  const pb = track.playbook;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{pb?.title ?? 'Before every screen'}</h1>
        <button className="btn-accent" onClick={onDrill} disabled={!coreCount}>
          <Mic className="h-3.5 w-3.5" /> Drill {coreCount} almost-certain questions
        </button>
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

function QuestionPage({
  q,
  api,
  prev,
  next,
  onOpen,
  onPractice,
}: {
  q: Section;
  api: UserStateApi;
  prev?: Section;
  next?: Section;
  onOpen: (k: string) => void;
  onPractice: () => void;
}) {
  const key = `q:${q.slug}`;
  const st = api.state.items[key] ?? {};
  return (
    <>
      <button className="btn-ghost -ml-2 mb-3 px-2" onClick={() => onOpen('questions')}>
        <ChevronLeft className="h-3.5 w-3.5" /> All questions
      </button>
      <div className="mb-1 flex flex-wrap items-center gap-1.5">
        {likelihood(q) > 0 && <LikelihoodChip value={likelihood(q)} />}
        {q.meta.group && <span className="chip">{q.meta.group}</span>}
        {q.meta.time && <span className="chip font-mono">{q.meta.time}</span>}
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl" style={{ textWrap: 'balance' }}>
        {q.title}
      </h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Markdown>{q.body}</Markdown>
        </div>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <AnswerWorkspace itemKey={key} st={st} api={api} onPractice={onPractice} />
        </div>
      </div>
      <div className="mt-12 flex items-center justify-between gap-2 border-t border-ink-800 pt-6">
        <button className="btn min-w-0" disabled={!prev} onClick={() => prev && onOpen(`q:${prev.slug}`)}>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{prev?.title ?? 'Previous'}</span>
        </button>
        <button className="btn min-w-0" disabled={!next} onClick={() => next && onOpen(`q:${next.slug}`)}>
          <span className="truncate">{next?.title ?? 'Next'}</span> <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
    </>
  );
}

function LikelihoodChip({ value }: { value: number }) {
  const tone = value >= 80 ? 'border-rose-500/40 text-rose-300' : value >= 50 ? 'border-amber-500/40 text-amber-300' : 'text-ink-300';
  return <span className={cx('chip font-mono', tone)} title="Rough estimate of how often this comes up in a screen">~{value}% likely</span>;
}

function QuestionsIndex({
  questions,
  items,
  onOpen,
  onDrill,
}: {
  questions: Section[];
  items: Record<string, ItemState>;
  onOpen: (k: string) => void;
  onDrill: () => void;
}) {
  const filled = questions.filter((q) => items[`q:${q.slug}`]?.anchors?.trim()).length;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">Screen questions</h1>
          <p className="mt-1 text-sm text-ink-400">
            {questions.length} questions, in the order they come up in a call, most likely first within each part. {filled} have your anchors.
          </p>
        </div>
        <button className="btn-accent" onClick={onDrill}>
          <Mic className="h-3.5 w-3.5" /> Drill the almost-certain ones
        </button>
      </div>
      <p className="mt-3 text-xs text-ink-500">Likelihoods are rough estimates for 20–30 minute screens for ML engineering roles, not measured data.</p>

      {[...PHASES, { group: '', label: 'Other', hint: '' }].map((t, ti) => {
        const qs = questions.filter((q) => phaseIndex(q) === ti);
        if (!qs.length) return null;
        return (
          <section key={t.label} className="mt-8">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink-100">{t.label}</h2>
              <span className="text-xs text-ink-500">{t.hint}</span>
            </div>
            <ul className="divide-y divide-ink-800 overflow-hidden rounded-xl border border-ink-800 bg-ink-900/50">
              {qs.map((q) => {
                const st = items[`q:${q.slug}`];
                const has = !!st?.anchors?.trim();
                const v = likelihood(q);
                return (
                  <li key={q.slug}>
                    <button onClick={() => onOpen(`q:${q.slug}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-ink-850">
                      <span className="w-12 shrink-0">
                        <span className="block font-mono text-sm tabular-nums text-ink-100">{v}%</span>
                        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ink-800">
                          <span className={cx('block h-full', v >= 80 ? 'bg-rose-400' : v >= 50 ? 'bg-amber-400' : 'bg-ink-400')} style={{ width: `${v}%` }} />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium text-ink-50">{q.title}</span>
                        <span className="mt-0.5 block text-[11px] text-ink-500">
                          {q.meta.time}
                          {st?.attempts ? ` · practised ${st.attempts}×` : ''}
                        </span>
                      </span>
                      {has ? (
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-emerald-400">
                          <CircleCheck className="h-4 w-4" /> <span className="hidden sm:inline">anchored</span>
                        </span>
                      ) : (
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-ink-500">
                          <Circle className="h-4 w-4" /> <span className="hidden sm:inline">to write</span>
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-600" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function AnswerWorkspace({ itemKey, st, api, onPractice }: { itemKey: string; st: ItemState; api: UserStateApi; onPractice: () => void }) {
  const [anchors, setAnchors] = useState(st.anchors ?? '');
  const [draft, setDraft] = useState(st.notes ?? '');
  const [showDraft, setShowDraft] = useState(!!st.notes);
  useEffect(() => setAnchors(st.anchors ?? ''), [itemKey, st.anchors]);
  useEffect(() => setDraft(st.notes ?? ''), [itemKey, st.notes]);
  const lines = anchors.split('\n').filter((l) => l.trim()).length;

  return (
    <div className="space-y-4 rounded-xl border border-accent/30 bg-accent/[0.04] p-4">
      <div>
        <label htmlFor={`anchors-${itemKey}`} className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-ink-300">
          Your anchors
          <span className={cx('font-mono normal-case tracking-normal', lines >= 3 && lines <= 5 ? 'text-emerald-400' : 'text-ink-500')}>{lines} / 3–5</span>
        </label>
        <p className="mb-2 mt-1 text-xs text-ink-400">One per line, a word or two each, in the order you'll say them. This is what you read before the call.</p>
        <textarea
          id={`anchors-${itemKey}`}
          className="input min-h-[132px] resize-y font-mono text-[14px] leading-7"
          value={anchors}
          onChange={(e) => {
            setAnchors(e.target.value);
            api.updateItem(itemKey, { anchors: e.target.value });
          }}
        />
      </div>

      <div>
        <button className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-ink-300" onClick={() => setShowDraft((v) => !v)}>
          Your words (optional draft)
          <ChevronDown className={cx('h-3.5 w-3.5 transition', showDraft && 'rotate-180')} />
        </button>
        {showDraft && (
          <>
            <p className="mb-2 mt-1 text-xs text-ink-400">For building the answer, not for reading out. Write it the way you'd say it.</p>
            <textarea
              id={`draft-${itemKey}`}
              className="input min-h-[180px] resize-y text-[14px] leading-6"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                api.updateItem(itemKey, { notes: e.target.value });
              }}
            />
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-ink-700/60 pt-3">
        <span className="text-[11px] text-ink-500">
          {st.attempts ? `Practised ${st.attempts}× · ${relTime(st.lastPracticed)}` : 'Not practised yet'}
          {st.confidence ? ` · confidence ${st.confidence}/5` : ''}
        </span>
        <button className="btn-accent" onClick={onPractice} disabled={!anchors.trim()} title={anchors.trim() ? '' : 'Write your anchors first'}>
          <Mic className="h-3.5 w-3.5" /> Practise out loud
        </button>
      </div>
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
  track,
  api,
  onOpen,
  onPractice,
  onDeleted,
}: {
  call: Call;
  track: PrepTrack;
  api: UserStateApi;
  onOpen: (k: string) => void;
  onPractice: (slugs: string[]) => void;
  onDeleted: () => void;
}) {
  const st = api.state.items[call.key] ?? {};
  const mine = st.meta ?? {};
  const meta = call.custom ? mine : call.meta;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const setMine = (k: string, v: string) => api.updateItem(call.key, (i) => ({ meta: { ...(i.meta ?? {}), [k]: v } }));

  const logistics = track.questions.filter((q) => q.meta.group === 'Logistics');
  const pitch = track.questions.find((q) => q.slug === PITCH);
  const link = linkOf(meta.links);
  const coreSlugs = [...track.questions].filter(isCore).sort(byCallOrder).map((q) => q.slug);

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{meta.stage || 'Call'}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{meta.company || 'New call'}</h1>
          {meta.role && <div className="mt-1 text-sm text-ink-300">{meta.role}</div>}
        </div>
        <button className="btn-accent" onClick={() => onPractice(coreSlugs)}>
          <Mic className="h-3.5 w-3.5" /> Drill core answers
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
          <AnchorBlock title="Pitch" slug={PITCH} st={api.state.items[`q:${PITCH}`]} onOpen={onOpen} exists={!!pitch} />
          <div>
            <FieldLabel htmlFor={`why-${call.id}`}>Why this company · your words</FieldLabel>
            <textarea
              id={`why-${call.id}`}
              className="input mt-1.5 min-h-[110px] resize-y font-mono text-[13px] leading-6"
              placeholder="Anchors for why *this* company. Prompts are in the brief below and on the answer-bank page."
              value={mine.why ?? ''}
              onChange={(e) => setMine('why', e.target.value)}
            />
            <button className="mt-1 text-[11px] text-ink-500 hover:text-accent" onClick={() => onOpen(`q:${WHY_COMPANY}`)}>
              Reusable reasons →
            </button>
          </div>
          <div>
            <FieldLabel>Logistics</FieldLabel>
            <ul className="mt-1.5 space-y-2">
              {logistics.map((q) => {
                const a = api.state.items[`q:${q.slug}`]?.anchors?.trim();
                return (
                  <li key={q.slug}>
                    <button onClick={() => onOpen(`q:${q.slug}`)} className="text-left text-xs text-ink-400 hover:text-accent">
                      {q.title}
                    </button>
                    {a ? (
                      <div className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-ink-100">{a}</div>
                    ) : (
                      <div className="text-xs text-amber-300/80">Not written yet</div>
                    )}
                  </li>
                );
              })}
            </ul>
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
            <button className="mt-1 text-[11px] text-ink-500 hover:text-accent" onClick={() => onOpen(`q:${QUESTIONS_SLUG}`)}>
              How to choose good questions →
            </button>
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

function AnchorBlock({ title, slug, st, onOpen, exists }: { title: string; slug: string; st?: ItemState; onOpen: (k: string) => void; exists: boolean }) {
  const a = st?.anchors?.trim();
  return (
    <div>
      <FieldLabel>{title}</FieldLabel>
      {a ? (
        <ol className="mt-1.5 space-y-1">
          {a.split('\n').filter((l) => l.trim()).map((l, i) => (
            <li key={i} className="flex gap-2 font-mono text-[14px] leading-6 text-ink-50">
              <span className="w-4 shrink-0 text-ink-500">{i + 1}</span>
              <span className="min-w-0">{l}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-1.5 text-sm text-amber-300/80">Not written yet.</div>
      )}
      {exists && (
        <button className="mt-1 text-[11px] text-ink-500 hover:text-accent" onClick={() => onOpen(`q:${slug}`)}>
          {a ? 'Edit / practise →' : 'Write your anchors →'}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- practice

function PracticeOverlay({
  track,
  api,
  queue,
  idx,
  onIdx,
  onClose,
}: {
  track: PrepTrack;
  api: UserStateApi;
  queue: string[];
  idx: number;
  onIdx: (i: number) => void;
  onClose: () => void;
}) {
  const q = track.questions.find((x) => x.slug === queue[idx]);
  const key = q ? `q:${q.slug}` : '';
  const st = api.state.items[key] ?? {};
  const [running, setRunning] = useState(true);
  const [secs, setSecs] = useState(0);
  const [showWords, setShowWords] = useState(false);
  const [rated, setRated] = useState(false);

  useEffect(() => {
    setSecs(0);
    setRunning(true);
    setShowWords(false);
    setRated(false);
  }, [idx]);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);

  if (!q) return null;
  const target = targetSeconds(q.meta.time);
  const over = secs > target;
  const anchors = (st.anchors ?? '').split('\n').filter((l) => l.trim());
  const last = idx >= queue.length - 1;

  const rate = (n: number) => {
    setRunning(false);
    setRated(true);
    api.updateItem(key, (i) => ({ confidence: n, attempts: (i.attempts ?? 0) + 1, lastPracticed: new Date().toISOString() }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-ink-950"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      role="dialog"
      aria-label="Practise out loud"
    >
      <div className="flex items-center justify-between border-b border-ink-800 px-4 py-3">
        <span className="text-xs text-ink-400">
          Say it out loud · {idx + 1} / {queue.length}
        </span>
        <button className="btn-ghost px-1.5" onClick={onClose} aria-label="Close practice">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="text-[11px] uppercase tracking-wider text-ink-500">
            {q.meta.group} · target {q.meta.time}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl" style={{ textWrap: 'balance' }}>
            “{q.title}”
          </h2>

          <div className="mt-6 flex items-center gap-3">
            <span className={cx('font-mono text-3xl tabular-nums', over ? 'text-amber-300' : 'text-ink-50')}>
              {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
              <div className={cx('h-full transition-all', over ? 'bg-amber-400' : 'bg-accent')} style={{ width: `${Math.min(100, (secs / target) * 100)}%` }} />
            </div>
            <button className="btn" onClick={() => setRunning((r) => !r)} aria-label={running ? 'Pause' : 'Resume'}>
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button className="btn-ghost" onClick={() => setSecs(0)} aria-label="Restart timer">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          {over && <div className="mt-1 text-xs text-amber-300/90">Past the target: wrap up in one sentence.</div>}

          <div className="mt-8">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Your anchors</div>
            {anchors.length ? (
              <ol className="mt-3 space-y-3">
                {anchors.map((a, i) => (
                  <li key={i} className="flex gap-3 text-xl font-medium text-ink-50 md:text-2xl">
                    <span className="w-6 shrink-0 font-mono text-base text-ink-500 md:text-lg">{i + 1}</span>
                    <span className="min-w-0">{a}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-amber-300/80">No anchors for this one yet. Answer from the prompts, then write your anchors.</p>
            )}
          </div>

          {st.notes?.trim() && (
            <div className="mt-8">
              <button className="btn" onClick={() => setShowWords((v) => !v)}>
                {showWords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showWords ? 'Hide my draft' : 'After you answer: compare with my draft'}
              </button>
              {showWords && <div className="mt-3 whitespace-pre-wrap rounded-lg border border-ink-700 bg-ink-900 p-4 text-[15px] leading-7 text-ink-200">{st.notes}</div>}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-ink-800 px-4 py-3">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3">
          {!rated ? (
            <>
              <span className="text-xs text-ink-400">How did that feel?</span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} className="btn min-w-9 justify-center" onClick={() => rate(n)} aria-label={`Confidence ${n} of 5`}>
                    {n}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5 text-xs text-emerald-300">
                <Check className="h-3.5 w-3.5" /> Logged
              </span>
              <div className="flex gap-2">
                <button
                  className="btn"
                  onClick={() => {
                    setSecs(0);
                    setRunning(true);
                    setRated(false);
                    setShowWords(false);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Again
                </button>
                {last ? (
                  <button className="btn-accent" onClick={onClose}>
                    Done
                  </button>
                ) : (
                  <button className="btn-accent" onClick={() => onIdx(idx + 1)}>
                    Next question
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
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
