# Queues, Quotas & Fair-share

Encodes **organisational policy** as scheduler config: who's entitled to what, who can borrow, and in what order work runs.

## Kueue model (K8s)
- **ResourceFlavor**: a class of hardware (`h100-nvlink`, `a100-80g`, `l40s`, `mig-3g.40gb`, `cloud-spot-h100`).
- **ClusterQueue** per team/tier with **nominal quota** per flavor; ordered flavors give fallbacks (try H100, else A100).
- **Cohort**: ClusterQueues that can **borrow** each other's unused quota (with `borrowingLimit` / `lendingLimit`).
- **LocalQueue**: namespace-scoped entry point that users submit to.
- **Preemption policies**: `reclaimWithinCohort` (take back lent quota), `withinClusterQueue` (lower priority first).
- **Fair sharing** across cohort members by weighted share.

## Slurm model
- **Partitions** (hardware pools), **QoS** (limits, priority, preemption), **associations** (account/user limits).
- **Multifactor priority** = age + fair-share + job size + QoS + partition weights.
- **Fair-share** with usage decay half-life (e.g. 7 days), so heavy users yield to light users over time.
- **Backfill** scheduler: small jobs fill gaps without delaying the reservation of the top-priority big job.

## A sensible policy design
| Class | Priority | Preemptible | Notes |
|---|---|---|---|
| `production` | highest | no | Reserved capacity for signal pipelines |
| `interactive` | high | no (but idle-culled) | Small max size (≤ 1–2 GPUs or MIG) |
| `research` | normal | yes, by higher classes / reclaim | Team nominal quotas, borrowing allowed |
| `opportunistic` | low | always | Sweeps that soak up idle capacity, cloud burst eligible |

Config lives in **Git**; changes via PR reviewed by platform + affected team leads.

> [!INTERVIEW]
> Starvation trap: big 64-GPU jobs never start because small jobs keep backfilling. Fixes: **reservations** for the top job (Slurm backfill does this), Kueue's `BestEffortFIFO` vs `StrictFIFO` choice, age factor, or dedicated "large job" windows.
