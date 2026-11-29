# ML Research & Training Platform

**The system you'd be building.** A multi-tenant platform that gives researchers GPUs, data, tooling and a path to production, while keeping utilisation high and results reproducible.

## Mission statement (say this in interviews)
> Minimise **idea → validated signal** latency for researchers, without compromising **correctness** (point-in-time data, reproducibility) or **cost efficiency** (utilisation, goodput).

## Container map (zoom in to explore)
| Concern | Container |
|---|---|
| Interactive research | [Research Workbench](node:research-workbench) |
| Developer interface | [Platform SDK & CLI](node:platform-sdk) |
| Pipelines | [Workflow Orchestrator](node:workflow-orchestrator) |
| Admission & placement | [GPU Scheduler](node:gpu-scheduler) |
| Hardware | [GPU Compute Fleet](node:gpu-cluster) |
| Distributed execution | [Training Runtime](node:training-runtime) |
| Bytes | [Storage Tier](node:storage-tier) |
| Features (PIT) | [Feature Store](node:feature-store) |
| Lab notebook | [Experiment Tracking](node:experiment-tracking) |
| Governance | [Model Registry](node:model-registry) |
| Evaluation | [Backtest & Simulation](node:backtest-engine) |
| Production outputs | [Inference & Signal Serving](node:inference-serving) |
| Visibility & cost | [Observability & FinOps](node:observability) |

## Key architectural tensions
| Tension | Resolution pattern |
|---|---|
| Big multi-node jobs vs many small sweeps | Separate queues / resource flavors, gang scheduling, backfill, preemption with checkpointing |
| Researcher freedom vs reproducibility | Free-form code, but runs are always pinned: git SHA + image digest + data snapshot |
| On-prem efficiency vs elastic demand | Size on-prem for ~steady-state P70 demand; burst overflow to cloud for preemptible work only |
| Security/IP vs OSS velocity | Mirrored & scanned registries, egress allow-lists, signed images |
| Research vs production | Reserved capacity for production inference; research is preemptible |

> [!INTERVIEW]
> If asked "design our ML platform" in 45 minutes: spend 5 min on requirements & scale (number of researchers, GPU count, job mix), then draw exactly this L2 picture, then **go deep on scheduling + data path** since that's where GPU platforms live or die.
