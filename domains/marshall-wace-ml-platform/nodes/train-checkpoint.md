# Distributed Checkpointing

The foundation of **goodput**, preemption and fault tolerance.

## What to save
Model shards, optimizer state, LR scheduler, **dataloader position**, RNG states (Python/NumPy/torch/CUDA per rank), step/epoch, and config. Missing dataloader state means "resumed" runs silently see different data.

## Techniques
- **Sharded** (`torch.distributed.checkpoint`, DCP): each rank writes its shard in parallel; supports **resharding** on load (resume on different world size).
- **Async checkpointing**: copy state GPU → pinned CPU memory quickly, then persist in a background thread while training continues. Stall drops from minutes to seconds.
- **Tiered**: write to local NVMe first, then asynchronously upload to parallel FS / object store; keep the latest locally for fast restart.
- **Retention**: keep last K + milestones; delete the rest to protect the [Storage Tier](node:storage-tier).

## Optimal interval (Young/Daly)
`interval ≈ sqrt(2 × checkpoint_cost × MTBF)`. E.g., checkpoint costs 60 s of stall, job-level MTBF 8 h (28,800 s) → ≈ 1,860 s ≈ **every 30 min**.

> [!INTERVIEW]
> Explain goodput loss = (time since last checkpoint at failure) + restart time + checkpoint stalls. Async + more frequent checkpoints + fast failure detection attack all three.
