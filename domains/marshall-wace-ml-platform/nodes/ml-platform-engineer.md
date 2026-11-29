# ML Platform Engineers

**This is you.** The team that builds and runs the shared GPU platform, sitting between infrastructure (DCs, network, storage, security) and research.

## Responsibilities (likely)
- Cluster lifecycle: bring-up, burn-in, driver/firmware/CUDA upgrades, RMAs → [GPU Fleet](node:gpu-cluster), [Node Health](node:gpu-health).
- Scheduling policy: quotas, fair-share, priorities, preemption → [Queues & Quotas](node:sched-queues).
- Training & inference tooling: launchers, checkpointing, base images → [Training Runtime](node:training-runtime), [Platform SDK](node:platform-sdk).
- Data throughput: storage tiers, caching, loaders → [Storage Tier](node:storage-tier).
- Observability, on-call, capacity planning & FinOps → [Observability](node:observability).

## Operating principles that interview well
- **Paved road, not tollbooth:** the easy path is the correct path (PIT data, checkpointing, tracking on by default).
- **Everything as code:** GitOps for scheduler config/quotas; reviewable, auditable, revertible.
- **SLOs over heroics:** queue-wait SLOs per priority class, signal-pipeline SLAs, error budgets.
- **Separate infra-caused failures from user-caused failures** in every metric. This is the only way to prioritise.
- **Change windows respect market hours.** No driver rollouts at 07:45 London before the open.

> [!INTERVIEW]
> Have a crisp answer for "What's the first dashboard you'd build?" → Per-team **allocated vs used GPU-hours**, **queue wait p50/p95 by priority**, **job failures split infra/user**, and **node health state counts**. Four panels you can act on.
