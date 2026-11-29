import { STATUSES, type Status } from '../lib/types';
import { STATUS_META, cx } from '../lib/ui';

export function StatusDot({ status, className }: { status?: Status; className?: string }) {
  return <span className={cx('inline-block h-2 w-2 shrink-0 rounded-full', STATUS_META[status ?? 'todo'].dot, className)} />;
}

export function StatusPill({ status }: { status?: Status }) {
  const m = STATUS_META[status ?? 'todo'];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1', m.bg, m.text, m.ring)}>
      <StatusDot status={status} className="h-1.5 w-1.5" />
      {m.label}
    </span>
  );
}

export function StatusSegmented({ value, onChange }: { value?: Status; onChange: (s: Status) => void }) {
  const cur = value ?? 'todo';
  return (
    <div className="inline-flex rounded-lg border border-ink-700 bg-ink-950 p-0.5" role="radiogroup" aria-label="Status">
      {STATUSES.map((s, i) => {
        const m = STATUS_META[s];
        const active = s === cur;
        return (
          <button
            key={s}
            role="radio"
            aria-checked={active}
            title={`${m.label} (${i + 1})`}
            onClick={() => onChange(s)}
            className={cx(
              'flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition',
              active ? cx(m.bg, m.text, 'ring-1', m.ring) : 'text-ink-400 hover:text-ink-100',
            )}
          >
            <StatusDot status={s} className={active ? '' : 'opacity-60'} />
            {m.label}
          </button>
        );
      })}
    </div>
  );
}

export function Confidence({ value = 0, onChange }: { value?: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1" title="Self-rated confidence">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n === value ? 0 : n)}
          className={cx('h-2.5 w-5 rounded-sm transition', n <= value ? 'bg-accent' : 'bg-ink-700 hover:bg-ink-600')}
          aria-label={`Confidence ${n}`}
        />
      ))}
    </div>
  );
}

export function ProgressBar({ counts, total }: { counts: Record<Status, number>; total: number }) {
  if (!total) return <div className="h-1.5 rounded-full bg-ink-800" />;
  return (
    <div className="flex h-1.5 overflow-hidden rounded-full bg-ink-800">
      {(['mastered', 'review', 'learning'] as Status[]).map((s) => (
        <div key={s} className={STATUS_META[s].dot} style={{ width: `${(counts[s] / total) * 100}%` }} />
      ))}
    </div>
  );
}
