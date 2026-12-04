import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, FileText, Pause, Play, RotateCcw } from 'lucide-react';
import type { Pitch, PitchPreset, PitchSlot } from '../lib/prep';
import type { UserStateApi } from '../lib/userState';
import { cx } from '../lib/ui';
import { Markdown } from './Markdown';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** Comfortable interview pace, slightly slower than conversation. */
const WORDS_PER_MIN = 150;

type Picks = Record<string, string[]>;

const stateKey = (presetId: string) => `pitch:${presetId}`;

function loadPicks(api: UserStateApi, preset: PitchPreset): { picks: Picks; why: number } {
  const meta = api.state.items[stateKey(preset.id)]?.meta;
  try {
    if (meta?.picks) return { picks: { ...preset.picks, ...JSON.parse(meta.picks) }, why: Number(meta.why ?? 0) || 0 };
  } catch {
    /* fall through to defaults */
  }
  return { picks: preset.picks, why: 0 };
}

/** Paragraphs of the assembled pitch, one per slot (two highlights become two paragraphs). */
function assemble(pitch: Pitch, picks: Picks, why: string): string[] {
  const out: string[] = [];
  for (const slot of pitch.slots) {
    const chosen = slot.fixed ? [slot.options[0].id] : picks[slot.id] ?? [];
    for (const id of chosen) {
      const opt = slot.options.find((o) => o.id === id);
      if (opt) out.push(opt.text.replace('{why}', why));
    }
  }
  return out;
}

const plain = (md: string) => md.replace(/\*\*/g, '');
/** The chosen "what I'm looking for" phrase without its own bold, so it can be shown in italics inside slot 6. */
const plainWhy = (md: string) => md.replace(/\*\*/g, '');
const anchorsOf = (md: string) => [...md.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);

export function PitchPage({ pitch, api }: { pitch: Pitch; api: UserStateApi }) {
  const [presetId, setPresetId] = useState(pitch.presets.find((p) => p.id !== 'template')?.id ?? pitch.presets[0].id);
  const preset = pitch.presets.find((p) => p.id === presetId) ?? pitch.presets[0];
  const { picks, why } = loadPicks(api, preset);
  const [anchorsOnly, setAnchorsOnly] = useState(false);

  const save = (next: Picks, nextWhy = why) =>
    api.updateItem(stateKey(preset.id), (i) => ({ meta: { ...(i.meta ?? {}), picks: JSON.stringify(next), why: String(nextWhy) } }));

  const toggle = (slot: PitchSlot, optId: string) => {
    const cur = picks[slot.id] ?? [];
    const max = slot.max ?? 1;
    let next: string[];
    if (max === 1) next = [optId];
    else if (cur.includes(optId)) next = cur.length > 1 ? cur.filter((x) => x !== optId) : cur;
    else next = [...cur, optId].slice(-max);
    // Keep the order the options are listed in, so the pitch reads the same way each time.
    next = slot.options.map((o) => o.id).filter((id) => next.includes(id));
    save({ ...picks, [slot.id]: next });
  };

  const whyText = preset.why?.[why] ?? preset.why?.[0] ?? '…';
  const paragraphs = useMemo(() => assemble(pitch, picks, whyText), [pitch, picks, whyText]);
  const words = paragraphs.map(plain).join(' ').split(/\s+/).filter(Boolean).length;
  const seconds = Math.round((words / WORDS_PER_MIN) * 60);
  const tooLong = seconds > 95;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">{pitch.title}</h1>
      {pitch.intro && (
        <div className="mt-2 max-w-3xl">
          <Markdown compact>{pitch.intro}</Markdown>
        </div>
      )}

      {/* Presets */}
      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Pitch version">
        {pitch.presets.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p.id === preset.id}
            onClick={() => setPresetId(p.id)}
            className={cx(
              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
              p.id === preset.id ? 'border-accent/60 bg-accent/10 text-ink-50' : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100',
            )}
          >
            {p.name}
          </button>
        ))}
      </div>
      {preset.description && <p className="mt-2 text-sm text-ink-400">{preset.description}</p>}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        {/* Builder */}
        <div className="min-w-0 space-y-6">
          {preset.notes && (
            <div className="rounded-lg border border-accent/30 bg-accent/[0.05] px-4 py-3">
              <Markdown compact className="prose-p:my-0">{preset.notes}</Markdown>
            </div>
          )}
          {pitch.slots.map((slot) => (
            <SlotPicker key={slot.id} slot={slot} preset={preset} picks={picks[slot.id] ?? []} whyText={whyText} onToggle={(id) => toggle(slot, id)} />
          ))}
          {preset.why && preset.why.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-ink-100">6 · What I'm looking for</h3>
              <p className="mt-0.5 text-xs text-ink-500">
                Completes "…and I'm looking for ___" at the end of your pitch. Pick the one that's most true for you, or tell Claude your own words.
              </p>
              <div className="mt-2 space-y-1.5">
                {preset.why.map((w, i) => (
                  <OptionCard key={i} letter={LETTERS[i]} active={i === why} label="" text={w} onClick={() => save(picks, i)} />
                ))}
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
        </div>

        {/* Assembled pitch */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl border border-accent/30 bg-ink-900/80 p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">Your pitch · {preset.name}</div>
              <div className="flex rounded-lg border border-ink-700 bg-ink-950 p-0.5 text-xs">
                <button onClick={() => setAnchorsOnly(false)} className={cx('flex items-center gap-1 rounded-md px-2 py-1', !anchorsOnly ? 'bg-ink-800 text-ink-50' : 'text-ink-400')}>
                  <FileText className="h-3 w-3" /> Full text
                </button>
                <button onClick={() => setAnchorsOnly(true)} className={cx('flex items-center gap-1 rounded-md px-2 py-1', anchorsOnly ? 'bg-ink-800 text-ink-50' : 'text-ink-400')}>
                  <Eye className="h-3 w-3" /> Anchors only
                </button>
              </div>
            </div>
            <div className={cx('mt-2 font-mono text-[11px]', tooLong ? 'text-amber-300' : 'text-ink-500')}>
              {words} words · ~{seconds}s spoken{tooLong ? ' · over 90s: drop a highlight or use a shorter option' : ''}
            </div>

            {anchorsOnly ? (
              <ol className="mt-4 space-y-3">
                {paragraphs.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[17px] font-medium leading-snug text-ink-50">
                    <span className="w-5 shrink-0 pt-0.5 font-mono text-xs text-ink-500">{i + 1}</span>
                    <span className="min-w-0">{anchorsOf(p).join(' · ')}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="mt-4 space-y-3">
                {paragraphs.map((p, i) => (
                  <Markdown key={i} className="prose-p:my-0 prose-p:leading-7 prose-strong:text-accent">
                    {p}
                  </Markdown>
                ))}
              </div>
            )}
            <StopWatch target={90} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SlotPicker({
  slot,
  preset,
  picks,
  whyText,
  onToggle,
}: {
  slot: PitchSlot;
  preset: PitchPreset;
  picks: string[];
  whyText: string;
  onToggle: (id: string) => void;
}) {
  const suggested = preset.suggest?.[slot.id];
  // In a preset with suggestions, show its A/B/C first, the rest after.
  const ordered = suggested ? [...suggested.map((id) => slot.options.find((o) => o.id === id)!).filter(Boolean), ...slot.options.filter((o) => !suggested.includes(o.id))] : slot.options;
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
          ordered.map((o) => {
            const idx = suggested ? suggested.indexOf(o.id) : -1;
            return (
              <OptionCard
                key={o.id}
                letter={idx >= 0 ? LETTERS[idx] : undefined}
                muted={!!suggested && idx < 0}
                active={picks.includes(o.id)}
                label={o.label}
                text={o.text.replace('{why}', `*${plainWhy(whyText)}*`)}
                onClick={() => onToggle(o.id)}
              />
            );
          })
        )}
      </div>
    </section>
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
    <div className="mt-5 flex items-center gap-3 border-t border-ink-800 pt-4">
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
