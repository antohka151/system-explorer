# Workflow Orchestrator

DAG engine for recurring and multi-step work: feature materialisation, retraining, nightly scoring, backtest sweeps.

## Options
| Tool | Strength | Weakness |
|---|---|---|
| **Airflow** | Ubiquitous, rich operators, good for time-scheduled ETL | Scheduler latency, not great for dynamic ML fan-out |
| **Argo Workflows** | K8s-native, containers per step, scales fan-out | YAML heavy, K8s-only |
| **Flyte** | Typed, versioned, caching, ML-first, K8s | Operational complexity |
| **Prefect / Dagster** | Pythonic, asset-centric (Dagster) | Fewer HPC integrations |

## Requirements in a quant context
- **Data-aware triggers**: run when today's data is *complete* (event-driven), not just at 05:00.
- **Backfills** over historical dates with idempotent, partitioned tasks.
- **Caching/memoisation** keyed by code + data version: skip recomputation.
- **Deadline monitoring** for pre-open pipelines with escalation.
- Steps that need GPUs go through the [GPU Scheduler](node:gpu-scheduler) (don't let the orchestrator bypass quotas).
