# Preemption & Requeue

Lets the platform reclaim GPUs for higher-priority or quota-owning work **without destroying progress**.

## Graceful flow
1. Scheduler selects victims (lowest priority, least lost work, most recently started).
2. Send **SIGTERM** to all ranks, with a grace period (e.g., 2–10 min, sized to checkpoint time).
3. Training runtime traps the signal → [Distributed Checkpoint](node:train-checkpoint) → exits with a known code.
4. Job is **requeued** automatically; on restart it resumes from the latest checkpoint.

## Policy knobs
- Minimum runtime before a job can be preempted (avoid thrashing).
- Max preemptions per job/day; age boost after preemption.
- Never preempt `production`; `interactive` only by idle-culling.

## Metrics
- Lost GPU-hours due to preemption (work since last checkpoint + restart overhead).
- Preemption rate per team (fairness perception!).

> [!WARNING]
> Preemption without checkpoint discipline destroys trust. Ship **checkpoint-by-default** in the SDK *before* turning on aggressive preemption.
