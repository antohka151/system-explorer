# Domain Pack Generator Prompt

Copy everything below the line into a capable LLM (ideally one with web research). Fill in the `{{…}}` placeholders. Save the generated files into `domains/<domain-id>/`. The app will pick them up automatically with no code changes. Run `npm run validate` afterwards.

---

You are an expert principal engineer, industry analyst and interview coach. Build a **domain pack** for an interactive study workbench, so I can master a complex real-world engineering system, the company behind it, and its architecture well enough to pass senior interviews and operate in the role.

## Target
- **Domain / company:** {{e.g. "Meta Ads Delivery Infra" / "Jane Street Quant Developer" / "BioTech Lab Automation Platform"}}
- **Role:** {{e.g. "Senior Infrastructure Engineer, Ads Ranking"}}
- **My background:** {{2–3 lines: what I already know well, what I'm weak at}}
- **Time to interview:** {{e.g. 3 weeks}}
- **Domain id (folder name, kebab-case):** {{e.g. meta-ads-infra}}

## Honesty rules (strict)
1. Distinguish **public facts** (cite them inline as plain text, e.g. "(company 10-K, 2024)") from **reference-architecture assumptions**. Label the latter clearly ("typical for this kind of system", "hypothesis").
2. Never invent internal system names, numbers or people. If unsure, say "verify".
3. Numbers you give (hardware specs, latencies, throughput) must be realistic and approximately correct. Use "~" for approximations.

## Output: exactly these files

### 1. `pack.json`
```json
{
  "name": "Short display name",
  "subtitle": "Role · context",
  "badge": "2–3 letter badge",
  "accent": "#RRGGBB (pleasant on dark background)",
  "description": "1–2 sentences",
  "tags": ["..."],
  "target": { "company": "", "role": "", "team": "", "location": "" },
  "disclaimer": "What is public vs assumed.",
  "studyPlan": ["5–7 markdown steps; may link nodes like [Label](node:<node-id>)"],
  "links": [{ "label": "", "url": "" }],
  "glossary": [{ "term": "", "definition": "1–3 sentences, markdown allowed", "tags": ["core|finance|data|..."] }]
}
```
Glossary: **40–60 terms** covering business, domain and technical vocabulary someone needs to sound native.

### 2. `phase1-xray.md`: the business & org X-Ray
Markdown. One `# Title`, a short intro paragraph, then **10–14 `## Sections`** (each becomes a trackable study item). Must include:
- TL;DR 60-second brief
- The company: facts table (founded, scale, business lines, ownership, footprint)
- How the money is made / what the system optimises for
- Why this system is technically hard (workload shapes, scale)
- The org: who's who and what each group wants from this team
- The role decoded: day-to-day, 30/60/90
- Reality check: constraints unique to this domain (regulation, latency, secrecy, cost…)
- KPIs that actually matter (table)
- Likely tech landscape (clearly marked as assumptions)
- The interview loop: rounds, what's tested, how to win (table)
- Questions to ask them
- Talk like an insider: dos and don'ts

Use GitHub-style callouts where useful: `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]`, `> [!IMPORTANT]`, and the custom `> [!INTERVIEW]` for "how this gets asked".

### 3. `c4-graph.json`: C4 topology
```json
{
  "title": "Short system name",
  "levels": {
    "L1": { "name": "System Context", "description": "one line" },
    "L2": { "name": "Containers", "description": "one line" },
    "L3": { "name": "Components", "description": "one line" }
  },
  "nodes": [
    {
      "id": "kebab-case-unique",
      "label": "Display Name",
      "level": "L1 | L2 | L3",
      "kind": "person | system | external | container | component | datastore | queue | compute",
      "parent": "id of the L1 system (for L2) or L2 container (for L3); omit for L1",
      "tech": "short tech summary",
      "description": "one sentence, ≤ 140 chars",
      "priority": 1,
      "tags": ["core"]
    }
  ],
  "edges": [
    { "source": "node-id", "target": "node-id", "label": "verb phrase", "tech": "protocol (optional)", "async": false }
  ]
}
```
Rules:
- **L1:** 8–12 nodes: people/roles, the central system (with children), adjacent internal systems, external systems.
- **L2:** 8–15 containers inside the central system (other L1 systems may have a few L2 children too).
- **L3:** 3 components inside each of the 4–6 most interview-relevant containers.
- `priority`: 3 = core interview topic, 2 = important, 1 = nice to know.
- Draw edges **at the most specific level that is true** (e.g. L3 → L3, L2 → L3, person → L2). The app automatically lifts edges to the zoom level being viewed, so do not duplicate the same relationship at multiple levels.
- 50–80 edges total; every id must exist.

### 4. `nodes/<node-id>.md`: one deep-dive per node (all of them)
Each file: `# Title`, a bold one-line summary, then as relevant:
- What it is & why it exists *in this domain*
- How it works (mechanics, data flow, small code/config sketches)
- Key design decisions & trade-offs (table)
- Numbers to know (table)
- Failure modes & debugging (table: symptom → cause → first step)
- `> [!INTERVIEW]` callout with how it gets asked and what a strong answer contains
- Cross-links to related nodes using `[Label](node:<id>)` (also `mock:<slug>`, `xray:<slug>`)

Core (priority 3) nodes: 400–900 words. Others: 120–400 words.

### 5. `phase3-mocks.md`: hardball mocks
`# Title`, short how-to-use intro, then **7–10 `## Mock N: Title`** sections. Each starts with a metadata block:
```
> difficulty: Easy | Medium | Hard
> duration: 30 min
> focus: comma, separated, topics
> nodes: node-id, node-id
```
Then:
- `### Prompt`: realistic, specific, with numbers.
- `### Clarify before designing` and/or `### Probing follow-ups`
- `### Reference answer outline`: **everything from this heading on is hidden until revealed in the app**, so put the answer here.
- `### Rubric`: weak vs strong signals (table).

Mix: ~50% system design, ~25% debugging/incident, ~25% strategy/fundamentals rapid-fire.

### 6. `user-state.json`
```json
{ "version": 1, "items": {} }
```

Return every file in full, each in its own fenced code block preceded by its path.
