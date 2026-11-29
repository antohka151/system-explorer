# Storage Tier

GPU clusters are often **storage-bound**, not compute-bound. This container covers the hot parallel file system, object storage, and caching layers.

## Tiers
| Tier | Tech examples | Used for | Characteristics |
|---|---|---|---|
| **Local NVMe** on GPU nodes | 4–8× NVMe, ~25–50 GB/s per node | Shard cache, scratch, checkpoint staging | Fastest, ephemeral, not shared |
| **Parallel FS (hot)** | Weka, VAST, Lustre, GPFS/Storage Scale, DDN | Datasets in active use, checkpoints, home/project dirs | Shared POSIX, 100s GB/s–TB/s aggregate, RDMA, GDS-capable |
| **Object store (warm/cold)** | On-prem S3 (MinIO, Ceph, VAST S3, NetApp), cloud S3 | Data lake (Parquet/Iceberg), model artifacts, archives | Cheap, scalable, high latency per request; great for large sequential reads |

## Design rules of thumb
- **Size for checkpoint bursts**: N nodes writing a checkpoint simultaneously. E.g., 70B model full state ≈ 1.1 TB; writing it in 30 s needs ~37 GB/s sustained.
- **Avoid metadata storms**: millions of tiny files kill parallel FS metadata servers. Pack samples into shards (WebDataset tar, Parquet row groups, TFRecord).
- **Separate storage traffic from NCCL traffic** (different NICs/rails or QoS), or a checkpoint can stall all-reduce.
- **Quotas & lifecycle**: scratch purge policies, project quotas, tiering cold data to object store.
- **Reproducibility**: immutable dataset snapshots (Iceberg snapshot IDs / content hashes), never "latest/".

## Failure modes
- Noisy neighbour: one user's `find /` or 10k-process `ls` hammers metadata → everyone slows down.
- Client-side cache incoherence surprises with POSIX semantics on some FS.
- Full filesystem from runaway checkpoints → enforce retention (keep last K + best).

> [!INTERVIEW]
> "Training is at 35% GPU util and you suspect storage." → Check per-node read throughput vs expected (e.g. `iostat`, FS client stats), dataloader worker CPU, file size distribution. Then: shard small files, add local NVMe caching, increase loader workers/prefetch, use GDS/DALI for decode-heavy data.
