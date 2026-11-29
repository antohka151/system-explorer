import { cloneElement, createContext, isValidElement, useContext, type ReactNode } from 'react';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AlertTriangle, Info, Lightbulb, Flame, ArrowUpRight, Boxes, Swords, BookOpen } from 'lucide-react';
import { cx } from '../lib/ui';

/** Internal link resolver, provided by App: `node:<id>`, `mock:<slug>`, `xray:<slug>`. */
export const LinkContext = createContext<(href: string) => void>(() => {});

const INTERNAL = /^(node|mock|xray):/;

const CALLOUTS: Record<string, { icon: typeof Info; cls: string; label: string }> = {
  NOTE: { icon: Info, cls: 'border-sky-500/40 bg-sky-500/[0.06] text-sky-200', label: 'Note' },
  TIP: { icon: Lightbulb, cls: 'border-emerald-500/40 bg-emerald-500/[0.06] text-emerald-200', label: 'Tip' },
  IMPORTANT: { icon: Flame, cls: 'border-violet-500/40 bg-violet-500/[0.07] text-violet-200', label: 'Important' },
  WARNING: { icon: AlertTriangle, cls: 'border-amber-500/40 bg-amber-500/[0.06] text-amber-200', label: 'Warning' },
  CAUTION: { icon: AlertTriangle, cls: 'border-rose-500/40 bg-rose-500/[0.06] text-rose-200', label: 'Caution' },
  INTERVIEW: { icon: Swords, cls: 'border-accent/50 bg-accent/[0.07] text-ink-100', label: 'Interview angle' },
};

function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && 'props' in node) return textOf((node as { props: { children?: ReactNode } }).props.children);
  return '';
}

/** Strip the leading "[!TYPE]" marker from the first paragraph of a callout blockquote. */
function stripMarker(children: ReactNode): ReactNode {
  let done = false;
  const walk = (n: ReactNode): ReactNode => {
    if (done) return n;
    if (typeof n === 'string') {
      const m = n.match(/^\s*\[![A-Z]+\]\s*/);
      if (m) {
        done = true;
        return n.slice(m[0].length);
      }
      if (n.trim()) done = true;
      return n;
    }
    if (Array.isArray(n)) return n.map(walk);
    if (isValidElement<{ children?: ReactNode }>(n)) {
      return cloneElement(n, undefined, walk(n.props.children));
    }
    return n;
  };
  return walk(children);
}

const ICON_FOR: Record<string, typeof Boxes> = { node: Boxes, mock: Swords, xray: BookOpen };

export function Markdown({ children, className, compact }: { children: string; className?: string; compact?: boolean }) {
  const go = useContext(LinkContext);
  return (
    <div
      className={cx(
        'prose prose-invert max-w-none',
        'prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink-50',
        'prose-h1:text-2xl prose-h2:text-xl prose-h2:mt-10 prose-h2:border-b prose-h2:border-ink-700/60 prose-h2:pb-2 prose-h3:text-base prose-h3:mt-7 prose-h4:text-sm prose-h4:uppercase prose-h4:tracking-wider prose-h4:text-ink-300',
        'prose-p:text-ink-200 prose-p:leading-7 prose-li:text-ink-200 prose-li:my-1 prose-strong:text-ink-50',
        'prose-a:text-accent prose-a:no-underline hover:prose-a:underline',
        'prose-code:rounded prose-code:bg-ink-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[0.85em] prose-code:font-normal prose-code:text-ink-100 prose-code:before:content-none prose-code:after:content-none',
        'prose-pre:rounded-lg prose-pre:border prose-pre:border-ink-700 prose-pre:bg-ink-950 prose-pre:text-[13px] prose-pre:leading-6',
        'prose-table:text-sm prose-th:border-b prose-th:border-ink-600 prose-th:text-ink-100 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-td:border-b prose-td:border-ink-800 prose-td:text-ink-200 prose-td:align-top',
        'prose-hr:border-ink-700 prose-blockquote:not-italic',
        compact ? 'prose-sm' : 'text-[15px]',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => (INTERNAL.test(url) ? url : defaultUrlTransform(url))}
        components={{
          a({ href = '', children }) {
            if (INTERNAL.test(href)) {
              const Icon = ICON_FOR[href.split(':')[0]] ?? Boxes;
              return (
                <button
                  type="button"
                  onClick={() => go(href)}
                  className="inline-flex items-baseline gap-1 rounded bg-accent/10 px-1 font-medium text-accent hover:bg-accent/20"
                >
                  <Icon className="h-3 w-3 self-center" />
                  {children}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-baseline gap-0.5">
                {children}
                <ArrowUpRight className="h-3 w-3 self-center opacity-60" />
              </a>
            );
          },
          blockquote({ children }) {
            const m = textOf(children).match(/^\s*\[!([A-Z]+)\]/);
            const c = m && CALLOUTS[m[1]];
            if (!c) {
              return <blockquote className="border-l-2 border-ink-500 pl-4 text-ink-300">{children}</blockquote>;
            }
            const Icon = c.icon;
            return (
              <div className={cx('not-prose my-5 rounded-lg border px-4 py-3 text-sm leading-6', c.cls)}>
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-90">
                  <Icon className="h-3.5 w-3.5" /> {c.label}
                </div>
                <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-p:text-inherit prose-li:text-inherit prose-strong:text-inherit prose-code:before:content-none prose-code:after:content-none prose-code:bg-black/30 prose-code:px-1 prose-code:rounded">
                  {stripMarker(children)}
                </div>
              </div>
            );
          },
          table({ children }) {
            return (
              <div className="not-prose my-5 overflow-x-auto rounded-lg border border-ink-700">
                <table className="w-full border-collapse text-left text-sm [&_td]:border-t [&_td]:border-ink-800 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:text-ink-200 [&_th]:bg-ink-850 [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold [&_th]:text-ink-100 [&_code]:rounded [&_code]:bg-ink-800 [&_code]:px-1 [&_code]:text-[12px]">
                  {children}
                </table>
              </div>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
