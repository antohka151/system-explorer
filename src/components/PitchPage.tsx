import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Eye, FileText, Pause, PenLine, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Pitch, PitchPreset, PitchSlot } from '../lib/prep';
import type { UserStateApi } from '../lib/userState';
import { cx } from '../lib/ui';
import { Markdown } from './Markdown';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** Comfortable interview pace, slightly slower than conversation. */
const WORDS_PER_MIN = 150;
/** Option id used for "write your own" in any slot. */
const CUSTOM = 'custom';
/** Key in `customs` for your own "what I'm looking for" phrase. */
const WHY_KEY = '__why';

type Picks = Record<string, string[]>;
interface PitchState {
  picks: Picks;
  /** Index into preset.why, or -1 for your own phrase. */
  why: number;
  /** Your own text per slot (and WHY_KEY for the closing phrase). */
  customs: Record<string, string>;
}

// v2: slot options were rewritten; old saved picks would override the new defaults.
// Answers (compensation, location…) get their own namespace so presets with the same id don't collide.
// Answers v2: compensation and location were rewritten with new option ids.
const stateKey = (ns: string, presetId: string) => (ns === 'pitch' ? `pitch:v2:${presetId}` : `${ns}:v2:${presetId}`);

function loadState(api: UserStateApi, ns: string, preset: PitchPreset): PitchState {
  const meta = api.state.items[stateKey(ns, preset.id)]?.meta;
  const parse = <T,>(s: string | undefined, fallback: T): T => {
    try {
      return s ? (JSON.parse(s) as T) : fallback;
    } catch {
      return fallback;
    }
  };
  return {
    picks: { ...preset.picks, ...parse<Picks>(meta?.picks, {}) },
    why: meta?.why === undefined ? 0 : Number(meta.why) || 0,
    customs: parse<Record<string, string>>(meta?.customs, {}),
  };
}

/** Paragraphs of the assembled pitch, one per chosen option, in slot order. */
function assemble(pitch: Pitch, st: PitchState, why: string): string[] {
  const out: string[] = [];
  for (const slot of pitch.slots) {
    const chosen = slot.fixed ? [slot.options[0].id] : st.picks[slot.id] ?? [];
    for (const id of chosen) {
      const text = id === CUSTOM ? st.customs[slot.id]?.trim() : slot.options.find((o) => o.id === id)?.text;
      if (text) out.push(text.replace('{why}', why));
    }
  }
  return out;
}

const plain = (md: string) => md.replace(/\*\*/g, '');
const anchorsOf = (md: string) => [...md.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);

function readLs(key: string, fallback: boolean) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
}
function writeLs(key: string, v: boolean) {
  try {
    localStorage.setItem(key, v ? '1' : '0');
  } catch {
    /* ignore */
  }
}

/**
 * One page with the pitch first, then each ready answer (compensation, location…),
 * each as finished text with its own collapsed customisation. The version picked at the
 * top (e.g. Tripadvisor) also switches every answer that has a version with the same id.
 */
export function PitchPage({ pitch, answers = [], api }: { pitch: Pitch; answers?: Pitch[]; api: UserStateApi }) {
  const [pagePreset, setPagePreset] = useState<string | undefined>(undefined);
  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <PitchBlock pitch={pitch} api={api} heading="Tell me about yourself" isMain onPresetChange={setPagePreset} />
      {answers.map((a) => (
        <PitchBlock key={a.id} pitch={a} api={api} heading={a.title} followPreset={pagePreset} />
      ))}
    </div>
  );
}

function PitchBlock({
  pitch,
  api,
  heading,
  isMain,
  followPreset,
  onPresetChange,
}: {
  pitch: Pitch;
  api: UserStateApi;
  heading: string;
  isMain?: boolean;
  /** A version picked for the whole page; switch to it when this block has one with the same id. */
  followPreset?: string;
  onPresetChange?: (id: string) => void;
}) {
  const ns = pitch.id ? `answer:${pitch.id}` : 'pitch';
  const target = pitch.targetSeconds ?? 90;
  const [presetId, setPresetId] = useState(() => {
    try {
      const saved = localStorage.getItem(`se:${ns}-preset`);
      if (saved && pitch.presets.some((p) => p.id === saved)) return saved;
    } catch {
      /* ignore */
    }
    return pitch.presets.find((p) => p.id !== 'template')?.id ?? pitch.presets[0].id;
  });
  const preset = pitch.presets.find((p) => p.id === presetId) ?? pitch.presets[0];
  const st = loadState(api, ns, preset);
  const [anchorsOnly, setAnchorsOnly] = useState(false);
  const [customizing, setCustomizing] = useState(() => readLs(`se:${ns}-customize`, false));

  const choosePreset = (id: string) => {
    setPresetId(id);
    onPresetChange?.(id);
    try {
      localStorage.setItem(`se:${ns}-preset`, id);
    } catch {
      /* ignore */
    }
  };

  // Tell the page which version the main pitch starts on, so answers line up on load.
  useEffect(() => {
    if (isMain) onPresetChange?.(presetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMain]);

  useEffect(() => {
    if (!followPreset) return;
    const target = pitch.presets.some((p) => p.id === followPreset) ? followPreset : pitch.fallbackPreset;
    if (target && target !== presetId && pitch.presets.some((p) => p.id === target)) choosePreset(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followPreset]);

  const save = (next: Partial<PitchState>) => {
    const merged = { ...st, ...next };
    api.updateItem(stateKey(ns, preset.id), (i) => ({
      meta: { ...(i.meta ?? {}), picks: JSON.stringify(merged.picks), why: String(merged.why), customs: JSON.stringify(merged.customs) },
    }));
  };

  const toggle = (slot: PitchSlot, optId: string) => {
    const cur = st.picks[slot.id] ?? [];
    const max = slot.max ?? 1;
    let next: string[];
    if (max === 1) next = [optId];
    else if (cur.includes(optId)) next = cur.length > 1 ? cur.filter((x) => x !== optId) : cur;
    else next = [...cur, optId].slice(-max);
    // Keep list order (your own text last) so the pitch reads the same way each time.
    const order = [...slot.options.map((o) => o.id), CUSTOM];
    next = order.filter((id) => next.includes(id));
    save({ picks: { ...st.picks, [slot.id]: next } });
  };

  /** Your own text for a slot: one write that stores the text and selects it. */
  const writeCustom = (slot: PitchSlot, text: string) => {
    const cur = st.picks[slot.id] ?? [];
    const max = slot.max ?? 1;
    const withCustom = cur.includes(CUSTOM) ? cur : max === 1 ? [CUSTOM] : [...cur, CUSTOM].slice(-max);
    save({ customs: { ...st.customs, [slot.id]: text }, picks: { ...st.picks, [slot.id]: withCustom } });
  };

  const whyText = st.why === -1 ? st.customs[WHY_KEY]?.trim() || '…' : preset.why?.[st.why] ?? preset.why?.[0] ?? '…';
  const paragraphs = useMemo(() => assemble(pitch, st, whyText), [pitch, st, whyText]);
  const words = paragraphs.map(plain).join(' ').split(/\s+/).filter(Boolean).length;
  const seconds = Math.round((words / WORDS_PER_MIN) * 60);
  const tooLong = seconds > target + 5;

  return (
    <section>
      {isMain && <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{pitch.title}</h1>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className={cx('font-semibold tracking-tight text-ink-50', isMain ? 'text-lg' : 'text-lg')}>{heading}</h2>
        {pitch.presets.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={`${heading} version`}>
            {pitch.presets.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={p.id === preset.id}
                onClick={() => choosePreset(p.id)}
                className={cx(
                  'rounded-lg border px-2.5 py-1 text-xs font-medium transition',
                  p.id === preset.id ? 'border-accent/60 bg-accent/10 text-ink-50' : 'border-ink-700 text-ink-400 hover:border-ink-500 hover:text-ink-100',
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* The pitch itself: first thing on the page */}
      <div className="mt-5 rounded-xl border border-accent/30 bg-ink-900/80 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={cx('font-mono text-[11px]', tooLong ? 'text-amber-300' : 'text-ink-500')}>
            {preset.name} · {words} words · ~{seconds}s{tooLong ? ` · over ${target}s` : ''}
          </div>
          <div className="flex rounded-lg border border-ink-700 bg-ink-950 p-0.5 text-xs">
            <button onClick={() => setAnchorsOnly(false)} className={cx('flex items-center gap-1 rounded-md px-2 py-1', !anchorsOnly ? 'bg-ink-800 text-ink-50' : 'text-ink-400')}>
              <FileText className="h-3 w-3" /> Full text
            </button>
            <button onClick={() => setAnchorsOnly(true)} className={cx('flex items-center gap-1 rounded-md px-2 py-1', anchorsOnly ? 'bg-ink-800 text-ink-50' : 'text-ink-400')}>
              <Eye className="h-3 w-3" /> Anchors only
            </button>
          </div>
        </div>

        {anchorsOnly ? (
          <ol className="mt-4 space-y-3">
            {paragraphs.map((p, i) => (
              <li key={i} className="flex gap-3 text-[17px] font-medium leading-snug text-ink-50">
                <span className="w-5 shrink-0 pt-0.5 font-mono text-xs text-ink-500">{i + 1}</span>
                <span className="min-w-0">{anchorsOf(p).join(' · ') || plain(p)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-4 space-y-4">
            {paragraphs.map((p, i) => (
              <Markdown key={i} className="text-[16px] prose-p:my-0 prose-p:leading-8 prose-strong:text-accent">
                {p}
              </Markdown>
            ))}
          </div>
        )}
        <StopWatch target={target} />
      </div>

      {/* Customisation, below and collapsed by default */}
      <button
        className="mt-6 flex w-full items-center justify-between rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-3 text-left text-sm font-medium text-ink-200 transition hover:border-ink-500"
        onClick={() => {
          setCustomizing((v) => !v);
          writeLs(`se:${ns}-customize`, !customizing);
        }}
        aria-expanded={customizing}
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-accent" /> {pitch.id ? 'Customize this answer' : 'Customize this pitch'}
        </span>
        <ChevronDown className={cx('h-4 w-4 transition', customizing && 'rotate-180')} />
      </button>

      {customizing && (
        <div className="mt-4 space-y-6">
          {pitch.intro && (
            <div className="text-sm text-ink-400">
              <Markdown compact>{pitch.intro}</Markdown>
            </div>
          )}
          {preset.notes && (
            <div className="rounded-lg border border-accent/30 bg-accent/[0.05] px-4 py-3">
              <Markdown compact className="prose-p:my-0">{preset.notes}</Markdown>
            </div>
          )}
          {pitch.slots.map((slot) => (
            <SlotPicker
              key={slot.id}
              slot={slot}
              preset={preset}
              picks={st.picks[slot.id] ?? []}
              whyText={whyText}
              custom={st.customs[slot.id] ?? ''}
              onToggle={(id) => toggle(slot, id)}
              onCustom={(text) => writeCustom(slot, text)}
            />
          ))}
          {preset.why && preset.why.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-ink-100">What I'm looking for</h3>
              <p className="mt-0.5 text-xs text-ink-500">Completes "…and I'm looking for ___" at the end of the pitch.</p>
              <div className="mt-2 space-y-1.5">
                {preset.why.map((w, i) => (
                  <OptionCard key={i} letter={LETTERS[i]} active={i === st.why} label="" text={w} onClick={() => save({ why: i })} />
                ))}
                <CustomCard
                  id={`why-${preset.id}`}
                  active={st.why === -1}
                  value={st.customs[WHY_KEY] ?? ''}
                  placeholder="e.g. a team where …"
                  onSelect={() => st.why !== -1 && save({ why: -1 })}
                  onChange={(text) => save({ why: -1, customs: { ...st.customs, [WHY_KEY]: text } })}
                />
              </div>
            </section>
          )}
          {pitch.rules && (
            <section className="rounded-xl border border-ink-800 bg-ink-900/50 p-4">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Rules</h3>
              <ul className="space-y-1.5">
                {pitch.rules.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm text-ink-200">
                    <span className="text-ink-500">·</span>
                    <span className="min-w-0">
                      <Markdown compact className="prose-p:my-0">{r}</Markdown>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex justify-end">
            <button
              className="btn-ghost text-ink-500"
              onClick={() => save({ picks: preset.picks, why: 0 })}
              title="Back to this version's default choices; your own texts are kept"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset choices to default
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function SlotPicker({
  slot,
  preset,
  picks,
  whyText,
  custom,
  onToggle,
  onCustom,
}: {
  slot: PitchSlot;
  preset: PitchPreset;
  picks: string[];
  whyText: string;
  custom: string;
  onToggle: (id: string) => void;
  onCustom: (text: string) => void;
}) {
  const suggested = preset.suggest?.[slot.id];
  const ordered = suggested
    ? [...suggested.map((id) => slot.options.find((o) => o.id === id)!).filter(Boolean), ...slot.options.filter((o) => !suggested.includes(o.id))]
    : slot.options;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink-100">{slot.label}</h3>
        {!slot.fixed && (slot.max ?? 1) > 1 && <span className="text-[11px] text-ink-500">pick up to {slot.max}</span>}
      </div>
      {slot.hint && <p className="mt-0.5 text-xs text-ink-500">{slot.hint}</p>}
      <div className="mt-2 space-y-1.5">
        {slot.fixed ? (
          <div className="rounded-lg border border-ink-800 bg-ink-900/40 px-3.5 py-2.5 text-sm leading-6 text-ink-300">
            <Markdown compact className="prose-p:my-0">{slot.options[0].text}</Markdown>
          </div>
        ) : (
          <>
            {ordered.map((o) => {
              const idx = suggested ? suggested.indexOf(o.id) : -1;
              return (
                <OptionCard
                  key={o.id}
                  letter={idx >= 0 ? LETTERS[idx] : undefined}
                  muted={!!suggested && idx < 0}
                  active={picks.includes(o.id)}
                  label={o.label}
                  text={o.text.replace('{why}', `*${plain(whyText)}*`)}
                  onClick={() => onToggle(o.id)}
                />
              );
            })}
            <CustomCard
              id={`custom-${preset.id}-${slot.id}`}
              active={picks.includes(CUSTOM)}
              value={custom}
              placeholder={slot.id === 'close' ? 'Your own ending. Use {why} where "what I\'m looking for" should go, or write it out.' : 'Your own version of this part.'}
              onSelect={() => !picks.includes(CUSTOM) && onToggle(CUSTOM)}
              onChange={onCustom}
            />
          </>
        )}
      </div>
    </section>
  );
}

function CustomCard({
  id,
  active,
  value,
  placeholder,
  onSelect,
  onChange,
}: {
  id: string;
  active: boolean;
  value: string;
  placeholder: string;
  onSelect: () => void;
  onChange: (text: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [id, value]);
  return (
    <div
      className={cx('rounded-lg border px-3.5 py-2.5 transition', active ? 'border-accent/60 bg-accent/[0.07]' : 'border-dashed border-ink-700 hover:border-ink-500')}
      onClick={onSelect}
    >
      <label htmlFor={id} className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
        <span
          className={cx(
            'grid h-5 w-5 shrink-0 place-items-center rounded-md border',
            active ? 'border-accent bg-accent text-ink-950' : 'border-ink-600 text-ink-400',
          )}
        >
          {active ? <Check className="h-3 w-3" /> : <PenLine className="h-3 w-3" />}
        </span>
        Write your own
        <span className="font-normal normal-case tracking-normal text-ink-500">· **bold** marks an anchor</span>
      </label>
      {(active || draft) && (
        <textarea
          id={id}
          className="input mt-2 min-h-[84px] resize-y text-sm leading-6"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
        />
      )}
    </div>
  );
}

function OptionCard({
  letter,
  active,
  muted,
  label,
  text,
  onClick,
}: {
  letter?: string;
  active: boolean;
  muted?: boolean;
  label: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left transition',
        active ? 'border-accent/60 bg-accent/[0.07]' : 'border-ink-800 hover:border-ink-600',
        muted && !active && 'opacity-60',
      )}
    >
      <span
        className={cx(
          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border font-mono text-[10px]',
          active ? 'border-accent bg-accent text-ink-950' : 'border-ink-600 text-ink-400',
        )}
      >
        {active ? <Check className="h-3 w-3" /> : letter ?? ''}
      </span>
      <span className="min-w-0 flex-1">
        {label && (
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-400">
            {letter && <span className="mr-1 text-accent">{letter}</span>}
            {label}
          </span>
        )}
        <span className="mt-0.5 block text-sm leading-6 text-ink-200">
          <Markdown compact className="prose-p:my-0">{text}</Markdown>
        </span>
      </span>
    </button>
  );
}

function StopWatch({ target }: { target: number }) {
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  const over = secs > target;
  return (
    <div className="mt-6 flex items-center gap-3 border-t border-ink-800 pt-4">
      <span className={cx('font-mono text-xl tabular-nums', over ? 'text-amber-300' : 'text-ink-50')}>
        {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
      </span>
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink-800">
        <div className={cx('h-full', over ? 'bg-amber-400' : 'bg-accent')} style={{ width: `${Math.min(100, (secs / target) * 100)}%` }} />
      </div>
      <button className="btn" onClick={() => setRunning((r) => !r)}>
        {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {running ? 'Pause' : 'Say it out loud'}
      </button>
      <button
        className="btn-ghost"
        onClick={() => {
          setRunning(false);
          setSecs(0);
        }}
        aria-label="Reset timer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
