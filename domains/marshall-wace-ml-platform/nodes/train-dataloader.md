# High-throughput Data Pipeline

Keeps GPUs fed. A single H100 can consume samples far faster than naive Python loaders produce them.

## Patterns
- **Sharded sequential formats**: WebDataset (tar), Parquet row groups, Arrow IPC, Mosaic MDS. Avoid one file per sample.
- **Parallel workers** (`num_workers`, `persistent_workers`, `prefetch_factor`), pinned memory, `non_blocking=True` copies.
- **Local NVMe caching** of shards (first epoch from parallel FS, later epochs local).
- **GPU decode/augment** (NVIDIA DALI) when CPU decode is the bottleneck.
- **Deterministic & resumable**: sharded sampler with seed + epoch, and checkpointable iterator state.

## Quant-specific twists
- Time-series **windows** generated on the fly from date-partitioned panels; avoid materialising every overlapping window.
- Respect **temporal splits**: never shuffle across the train/validation boundary; shuffling *within* the training period is fine.
- Training sets come from immutable snapshots built by the [PIT Join Engine](node:fs-pit-join).

## Diagnosis
If GPU timeline shows gaps between steps and `DataLoader.__next__` dominates in the profiler → loader-bound. Measure samples/s of the loader alone (no model) vs required samples/s.
