# system-explorer

A fast, local-first workbench for mastering complex real-world engineering systems: company internals, business context, C4 architecture and hardball mock interviews. Everything is driven by **flat-file domain packs** in `domains/`. Drop in a new folder and it appears in the app, no code changes.

First pack: **Marshall Wace · ML Platform Engineer (GPU)** — a quant hedge fund GPU/ML research platform (42 C4 nodes across L1–L3, each with a deep-dive doc, a 12-section business X-Ray, 9 timed mock scenarios with hidden reference answers, 50-term glossary).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Progress, notes and attached AI-chat links are written to `domains/<id>/user-state.json` by a small Vite dev-server middleware, so you can commit them. In a static build (`npm run build && npx serve dist`) the API is absent and the app falls back to `localStorage` automatically. `npm run preview` keeps disk persistence.

| Script | What |
|---|---|
| `npm run dev` | Dev server with disk persistence |
| `npm run build` | Typecheck + production build |
| `npm run validate` | Lint all domain packs (ids, parents, edges, doc refs, cross-links) |

## Use it from your phone (claude.ai Artifact)

```bash
npm run build:artifact   # → dist-artifact/system-explorer.html (single self-contained file)
```

That file is published as a private claude.ai Artifact. Open it from the Claude app or any browser where you're signed in. In that build, progress is stored in your own private per-user document in the Artifact's database (`data/users/<you>/<domainId>`), so phone and computer stay in sync. The layout switches to a phone UI under 768px: bottom tabs, section picker, study sheet, full-screen node panel.

| Where it runs | Progress is saved to |
|---|---|
| `npm run dev` / `npm run preview` | `domains/<id>/user-state.json` on disk (commit it) |
| claude.ai Artifact | Your claude.ai account (synced across devices) |
| Any other static host | That browser's `localStorage` |

## Screen Prep (prep tracks)

`prep/<track>/` holds interview prep that is about **you**, not about a target system, so it's shared by every domain:

```text
prep/screen/
├── track.json         name, description
├── playbook.md        "read before every call": the run-sheet, what a screen is, call shape, logistics, recovery
├── questions.md       answer bank: "## Question" + "> group:/time:/priority:" + ### why / prompts / shape / traps
├── screens/<id>.md    a brief per upcoming call (--- company/role/when/interviewer/stage/salary/links --- header)
└── user-state.json    your anchors, drafts, practice log, per-call notes (written by the app)
```

The answer bank deliberately has **no prepared answers**, only prompts. You write 3–5 anchors per question (and optionally a draft in your own words); *Practise out loud* shows only your anchors with a timer, then lets you compare with your draft. Each call page builds a run-sheet from your own anchors (pitch, logistics) plus per-call fields (why this company, your questions, debrief). Calls can also be added in the app. A technical track later is just `prep/technical/`.

## Features

- **Phase 1 · X-Ray**: sectioned reader for the business/org/role deep dive; every `##` section is a trackable study item.
- **Phase 2 · C4 Architecture**: React Flow + dagre auto-layout. Double-click (or the zoom badge) drills L1 → L2 → L3. Edges are **automatically lifted** to the zoom level you're on, and outside elements show as dashed *context* nodes. Hover highlights neighbours. Colour by type or by your progress. Side drawer with deep-dive doc, study panel and relations.
- **Phase 3 · Mocks**: timed scenarios; everything from the first `### …Answer / Solution / Rubric…` heading is hidden until you reveal it (counts an attempt).
- **Study panel everywhere**: status (To do → Learning → Review → Mastered), confidence, markdown notes, attached chat/doc links.
- **Progress dashboard**: readiness score, per-phase bars, "next up" (core topics first), all attached threads, scratchpad, export/import JSON.
- **⌘K / Ctrl+K palette** over nodes, sections, mocks, glossary (searches doc bodies too). `1–5` switch tabs, `[` `]` move between sections.
- **Cross-links in markdown**: `[Feature Store](node:feature-store)`, `[mock](mock:<slug>)`, `[x](xray:<slug>)`.
- **Callouts**: `> [!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!IMPORTANT]`, `[!CAUTION]`, and `[!INTERVIEW]`.

## Domain pack format

```text
domains/<domain-id>/
├── pack.json          # name, subtitle, accent, target role, glossary, studyPlan, links
├── phase1-xray.md     # "# Title" + intro, then "## Section"s
├── c4-graph.json      # { title, levels, nodes[], edges[] }
├── nodes/<node-id>.md # one deep-dive per node (optional; or set node.doc)
├── phase3-mocks.md    # "## Mock N: …" with "> difficulty:/duration:/focus:/nodes:" metadata
└── user-state.json    # your progress (written by the app)
```

Node fields: `id`, `label`, `level` (`L1|L2|L3`), `kind` (`person|system|external|container|component|datastore|queue|compute`), `parent`, `tech`, `description`, `priority` (1–3), `tags`, `doc`.
Edges: `source`, `target`, `label`, `tech`, `async`. Declare each relationship once at its most specific level; the viewer lifts it.

### Generating a new pack

Use [`templates/DOMAIN_GENERATOR_PROMPT.md`](templates/DOMAIN_GENERATOR_PROMPT.md) with an LLM, save the files to `domains/<new-id>/`, then run `npm run validate`.

## Stack

Vite · React 18 · TypeScript · Tailwind CSS · @xyflow/react v12 · @dagrejs/dagre · react-markdown + remark-gfm · lucide-react.

```text
plugins/userStatePlugin.ts   GET/POST /api/user-state/:domainId → domains/<id>/user-state.json (atomic writes)
src/lib/domains.ts           import.meta.glob discovery of packs
src/lib/graph.ts             drill-down view model, edge lifting, dagre layout
src/lib/userState.ts         disk ⇄ localStorage persistence hook (debounced, newest-wins on load)
src/components/              Sidebar, SectionReader, ArchitectureView, NodeDrawer, StudyPanel, ProgressView, CommandPalette…
```

> The Marshall Wace pack's architecture is a **reference model** built from public information and industry norms, not internal knowledge of the firm.
