# Inference & Signal Serving

Executes approved models to produce signals for the [trading stack](node:trading-stack).

## Two modes
| | [Batch Scoring](node:inf-batch) | [Online Model Server](node:inf-online) |
|---|---|---|
| When | Nightly / pre-open / periodic intraday | Event-driven, intraday |
| Scale | Full universe (thousands of securities) × models | Per-event / per-symbol |
| SLO | Completion deadline (e.g., done by 06:30 London) | Latency (p99 ms-level) |
| Infra | Batch jobs on reserved GPU/CPU pool | Long-running servers (Triton/TorchServe/custom) |

Plus [Shadow, Canary & Drift](node:inf-shadow) for safe rollout and monitoring.

## Production principles
- **Reserved capacity**: never preemptible by research.
- **Pinned everything**: model version + feature version + image digest.
- **Fallbacks**: last-known-good forecast, simpler model, or explicit "no signal" flag. Never silent garbage.
- **Logging**: inputs, outputs, versions for audit and replay.
