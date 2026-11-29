import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Domain } from '../lib/types';
import { Markdown } from './Markdown';

export function GlossaryView({ domain, initialQuery }: { domain: Domain; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery ?? '');
  const entries = useMemo(() => [...(domain.pack.glossary ?? [])].sort((a, b) => a.term.localeCompare(b.term)), [domain]);
  const tags = useMemo(() => [...new Set(entries.flatMap((e) => e.tags ?? []))].sort(), [entries]);
  const [tag, setTag] = useState<string | null>(null);

  const filtered = entries.filter((e) => {
    if (tag && !e.tags?.includes(tag)) return false;
    const s = q.trim().toLowerCase();
    return !s || e.term.toLowerCase().includes(s) || e.definition.toLowerCase().includes(s);
  });

  const groups = new Map<string, typeof filtered>();
  for (const e of filtered) {
    const k = /[a-z]/i.test(e.term[0]) ? e.term[0].toUpperCase() : '#';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(e);
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-6 md:px-10 md:py-10">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink-50">Glossary</h1>
        <p className="mt-1 text-sm text-ink-400">{entries.length} terms. The vocabulary you need to sound native in this domain.</p>
        <div className="sticky top-0 z-10 -mx-2 mt-6 bg-ink-950/90 px-2 py-3 backdrop-blur">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-500" />
            <input autoFocus={!matchMedia('(max-width: 767px)').matches} className="input h-10 pl-9" placeholder="Search terms and definitions…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button className={tag === null ? 'chip border-accent/60 text-ink-50' : 'chip hover:text-ink-100'} onClick={() => setTag(null)}>
                all
              </button>
              {tags.map((t) => (
                <button key={t} className={tag === t ? 'chip border-accent/60 text-ink-50' : 'chip hover:text-ink-100'} onClick={() => setTag(tag === t ? null : t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
        {[...groups.entries()].map(([letter, items]) => (
          <section key={letter} className="mt-6">
            <h2 className="mb-2 font-mono text-xs text-ink-500">{letter}</h2>
            <dl className="divide-y divide-ink-800 rounded-xl border border-ink-800 bg-ink-900/50 [&>div]:px-4 md:[&>div]:px-5">
              {items.map((e) => (
                <div key={e.term} className="grid gap-1 px-5 py-3.5 md:grid-cols-[220px_1fr] md:gap-6">
                  <dt className="text-sm font-semibold text-ink-50">
                    {e.term}
                    {e.tags?.length ? <div className="mt-1 text-[10px] font-normal text-ink-500">{e.tags.join(' · ')}</div> : null}
                  </dt>
                  <dd>
                    <Markdown compact className="prose-p:my-0">{e.definition}</Markdown>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        {!filtered.length && <div className="mt-10 text-center text-sm text-ink-500">No terms match.</div>}
      </div>
    </div>
  );
}
