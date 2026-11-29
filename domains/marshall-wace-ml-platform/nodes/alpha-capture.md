# Alpha Capture (TOPS-style)

Marshall Wace's **TOPS** is widely reported as an early, large-scale **alpha capture** system: external contributors (mostly sell-side) submit trade ideas, which are tracked, scored and used to inform the portfolio.

> [!NOTE]
> Treat specifics as public-domain background only. Don't speculate about internal implementation in the interview. It's fine to *ask* how ML interacts with it.

## Why it's interesting for ML
- **Labelled data at scale:** each idea = (contributor, instrument, direction, conviction, horizon, timestamp, free text) → realised outcome. A natural supervised-learning dataset.
- **Contributor modelling:** skill estimation, decay, herding detection, conflict detection.
- **NLP:** idea rationale text and broker research are perfect inputs for transformers/LLM embeddings.
- **Meta-signals:** combining many weak, noisy, human signals with market data.

## Data challenges
- Strict **PIT** timestamps (submission time vs market close vs when it was processed).
- **Selection bias:** contributors choose what to submit.
- **Confidentiality:** contributor identities and ideas are highly sensitive; strong access controls.

> [!INTERVIEW]
> A smart question to ask: "Does the ML platform support research on the alpha-capture data directly, and what governance applies to it?" It shows awareness without pretending to know internals.
