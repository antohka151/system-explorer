import { parseSections } from './markdown';
import type { MdDoc, UserState } from './types';

/**
 * Prep tracks live in prep/<track>/ and are independent of domain packs:
 *   track.json        name, subtitle, description
 *   playbook.md       "read before every call" (## sections)
 *   questions.md      answer bank (## question, "> group:/time:/priority:" meta, ### guidance)
 *   screens/<id>.md   one brief per upcoming call, with a --- key: value --- header
 *   user-state.json   your anchors, drafts, practice log (written by the app)
 */
export interface TrackJson {
  id?: string;
  name: string;
  subtitle?: string;
  description?: string;
}

export interface ScreenBrief {
  id: string;
  meta: Record<string, string>;
  doc: MdDoc;
}

export interface PitchOption {
  id: string;
  label: string;
  text: string;
}
export interface PitchSlot {
  id: string;
  label: string;
  hint?: string;
  fixed?: boolean;
  max?: number;
  options: PitchOption[];
}
export interface PitchPreset {
  id: string;
  name: string;
  description?: string;
  /** Up to three suggested options per slot, shown as A / B / C. */
  suggest?: Record<string, string[]>;
  /** Default selection per slot. */
  picks: Record<string, string[]>;
  /** Choices for the {why} placeholder in the closing slot. */
  why?: string[];
  notes?: string;
}
export interface Pitch {
  /** Set on answers (prep/<track>/answers/<id>.json); the main pitch has none. */
  id?: string;
  title: string;
  /** Spoken-length target in seconds (default 90). */
  targetSeconds?: number;
  /** Answers: version to use when the page's version has no match here (e.g. Quant → "Band unknown"). */
  fallbackPreset?: string;
  intro?: string;
  rules?: string[];
  slots: PitchSlot[];
  presets: PitchPreset[];
}

export interface PrepTrack {
  id: string;
  track: TrackJson;
  playbook?: MdDoc;
  questions: MdDoc['sections'];
  screens: ScreenBrief[];
  seedState?: Partial<UserState>;
  pitch?: Pitch;
  /** Ready answers to common logistics questions, built like the pitch. */
  answers: Pitch[];
}

const pitches = import.meta.glob<Pitch>('/prep/*/pitch.json', { eager: true, import: 'default' });
const answerFiles = import.meta.glob<Pitch>('/prep/*/answers/*.json', { eager: true, import: 'default' });
const ANSWER_ORDER = ['compensation', 'location', 'other-processes', 'questions'];
const tracks = import.meta.glob<TrackJson>('/prep/*/track.json', { eager: true, import: 'default' });
const states = import.meta.glob<Partial<UserState>>('/prep/*/user-state.json', { eager: true, import: 'default' });
const md = import.meta.glob<string>(['/prep/*/*.md', '/prep/*/screens/*.md'], { eager: true, query: '?raw', import: 'default' });

/** `---\nkey: value\n---` header → meta + remaining markdown. */
export function frontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim();
  }
  return { meta, body: raw.slice(m[0].length) };
}

export const PREP_TRACKS: PrepTrack[] = Object.entries(tracks)
  .map(([p, track]) => {
    const folder = p.split('/')[2];
    const base = `/prep/${folder}`;
    const screens: ScreenBrief[] = Object.entries(md)
      .filter(([k]) => k.startsWith(`${base}/screens/`))
      .map(([k, raw]) => {
        const { meta, body } = frontmatter(raw);
        return { id: k.split('/').pop()!.replace(/\.md$/, ''), meta, doc: parseSections(body) };
      });
    return {
      id: track.id ?? folder,
      track,
      playbook: md[`${base}/playbook.md`] != null ? parseSections(md[`${base}/playbook.md`]) : undefined,
      questions: md[`${base}/questions.md`] != null ? parseSections(md[`${base}/questions.md`]).sections : [],
      screens,
      seedState: states[`${base}/user-state.json`],
      pitch: pitches[`${base}/pitch.json`],
      answers: Object.entries(answerFiles)
        .filter(([k]) => k.startsWith(`${base}/answers/`))
        .map(([k, a]) => ({ ...a, id: a.id ?? k.split('/').pop()!.replace(/\.json$/, '') }))
        .sort((a, b) => {
          const ia = ANSWER_ORDER.indexOf(a.id!), ib = ANSWER_ORDER.indexOf(b.id!);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        }),
    };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

/** Storage scope used by useUserState for a track (maps to prep/<id>/user-state.json on disk). */
export const prepScope = (trackId: string) => `prep-${trackId}`;

/** Upper bound in seconds from "60–90 s" / "2–3 min" / "30 s". */
export function targetSeconds(time?: string): number {
  if (!time) return 90;
  const nums = (time.match(/\d+/g) ?? []).map(Number);
  const max = nums.length ? Math.max(...nums) : 90;
  return /min/.test(time) ? max * 60 : max;
}
