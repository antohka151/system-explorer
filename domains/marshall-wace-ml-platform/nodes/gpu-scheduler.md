# GPU Scheduler & Quotas

**The heart of a multi-tenant GPU platform.** Decides *who* gets *which* GPUs *when*. Most researcher pain, and most utilisation loss, lives here.

## Requirements
1. **Fairness**: each team gets its entitled share over time; idle share can be borrowed.
2. **Efficiency**: high allocation, low fragmentation, backfill small jobs into gaps.
3. **Gang semantics**: distributed jobs start all-or-nothing.
4. **Topology awareness**: multi-GPU jobs land on NVLink-connected GPUs and nearby IB leaves.
5. **Priorities & preemption**: production > interactive > research batch > opportunistic. Preemption is safe only with checkpoints.
6. **Explainability**: users understand why they wait.

## Two main families
| | **Slurm** | **Kubernetes + Kueue (or Volcano/YuniKorn/Run:ai)** |
|---|---|---|
| Heritage | HPC, decades of batch scheduling | Cloud-native, services + batch |
| Gang & topology | Native (`--nodes`, topology plugin, `--switches`) | Kueue all-or-nothing + Topology Aware Scheduling; JobSet/LWS |
| Fair-share | Mature multifactor priority, QoS, fair-share decay | ClusterQueue quotas, cohorts, borrowing/lending, fair sharing |
| Preemption | Partitions/QoS preemption (requeue/cancel) | Within-ClusterQueue & cohort reclaim preemption |
| Ecosystem | `srun`, MPI, Pyxis/Enroot containers | Operators, Helm, GitOps, services & notebooks on same cluster |
| Pain | Weaker for services, own tooling | More moving parts; default kube-scheduler isn't batch-aware |

Many top shops run **both** (Slurm for big training, K8s for everything else) or **Slurm-on-K8s** hybrids (e.g. Slinky/SUNK-style).

## Components
- [Queues, Quotas & Fair-share](node:sched-queues)
- [Gang & Topology-aware Placement](node:sched-gang)
- [Preemption & Requeue](node:sched-preemption)

## Metrics
Queue wait p50/p95 per class · allocation % · fragmentation (free GPUs not usable by pending jobs) · preemptions/day and lost GPU-hours · admitted-but-not-running time.

> [!INTERVIEW]
> Killer insight: **"GPU allocation" and "GPU utilisation" are different failures.** Allocation is a scheduler problem (fragmentation, quotas). Utilisation is a job problem (data stalls, small batches, CPU bottlenecks). Diagnose which one before proposing fixes.
