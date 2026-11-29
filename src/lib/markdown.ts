import type { MdDoc, MdSection } from './types';

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Splits a Markdown document into H2 sections, ignoring headings inside fenced code.
 * A section may begin with a metadata blockquote of `> key: value` lines, which is
 * extracted into `meta` (used by mocks for difficulty / duration / tags).
 */
export function parseSections(raw: string): MdDoc {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const sections: MdSection[] = [];
  const preamble: string[] = [];
  let current: { title: string; lines: string[] } | null = null;
  let inFence = false;
  let title: string | undefined;
  const seen = new Map<string, number>();

  const flush = () => {
    if (!current) return;
    const { body, meta } = extractMeta(current.lines.join('\n'));
    let slug = slugify(current.title) || 'section';
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    if (n > 0) slug = `${slug}-${n + 1}`;
    sections.push({ slug, title: current.title, body: body.trim(), depth: 2, meta });
  };

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const h2 = !inFence && line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (h2) {
      flush();
      current = { title: h2[1].trim(), lines: [] };
      continue;
    }
    if (!inFence && !title) {
      const h1 = line.match(/^#\s+(.+?)\s*$/);
      if (h1 && !current) {
        title = h1[1];
        continue;
      }
    }
    (current ? current.lines : preamble).push(line);
  }
  flush();
  return { raw, preamble: preamble.join('\n').trim(), title, sections };
}

function extractMeta(body: string): { body: string; meta: Record<string, string> } {
  const lines = body.split('\n');
  let i = 0;
  while (i < lines.length && lines[i].trim() === '') i++;
  const meta: Record<string, string> = {};
  const start = i;
  while (i < lines.length) {
    const m = lines[i].match(/^>\s*([A-Za-z][\w -]{0,30}):\s*(.+)$/);
    if (!m) break;
    meta[m[1].trim().toLowerCase()] = m[2].trim();
    i++;
  }
  if (i === start) return { body, meta };
  return { body: lines.slice(i).join('\n'), meta };
}

/** Rough reading time in minutes. */
export function readingTime(md: string): number {
  const words = md.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
