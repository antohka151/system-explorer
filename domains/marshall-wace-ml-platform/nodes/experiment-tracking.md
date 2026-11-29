# Experiment Tracking

The lab notebook of record: runs, parameters, metrics, artifacts, code version, environment, data snapshot.

## Options
- **MLflow** (self-hosted, OSS, registry included). Common in regulated shops.
- **Weights & Biases** (excellent UX; self-hosted/dedicated options for data-sensitive firms).
- **Internal** tools built on Postgres + object store.

## What a run must capture (reproducibility contract)
| Field | Example |
|---|---|
| Code | git SHA + diff hash (dirty trees flagged) |
| Environment | OCI image digest |
| Data | feature-set name + version + snapshot ID + as-of date |
| Config | full resolved config (Hydra/OmegaConf) |
| Hardware | GPU type/count, node list |
| Seeds | all RNG seeds |
| Outputs | metrics, artifacts, checkpoints, backtest report |

## Scale concerns
Hyperparameter sweeps generate **thousands of runs/day**; metric logging at high frequency can overload the tracking server. Batch/async logging, sampling, and a scalable backend (Postgres + object store, not SQLite) are essential.

Promotes candidates to the [Model Registry](node:model-registry).
