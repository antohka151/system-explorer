# Tick & Bar Store

Historical (and intraday) trades, quotes, order book snapshots and derived bars.

## Typical design
- **KDB+/q** for hot, intraday and recent history: in-memory RDB + on-disk HDB partitioned by date, splayed columns. Superb at `aj` (as-of join) and time-bucketing.
- **Parquet/Arrow on object store or parallel FS** for deep history and ML consumption (GPU-friendly, Python-native, cheap).
- Many firms run both: KDB for quants who live in q, Parquet exports for the ML stack.

## ML platform concerns
- **Throughput to GPUs**: KDB is not a training data loader. Materialise training shards (Parquet / WebDataset) on the [Storage Tier](node:storage-tier).
- **Partitioning**: by date (and maybe symbol hash) so loaders can parallelise and backtests can scan date ranges.
- **Size intuition**: US equities TAQ is on the order of TBs per year uncompressed. Full depth across global venues is much more.

> [!INTERVIEW]
> If asked how to train a sequence model on 10 years of ticks: "Pre-compute features/bars into date-partitioned Parquet shards, sized for sequential reads (~256MB–1GB), cache hot shards on local NVMe, and stream with a multi-worker loader. Never query the tick DB per sample."
