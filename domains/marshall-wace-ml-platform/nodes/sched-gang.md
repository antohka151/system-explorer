# Gang & Topology-aware Placement

## Gang (all-or-nothing) scheduling
A 16-GPU distributed job with 12 GPUs running is **useless and harmful**: it holds resources, waits forever on NCCL rendezvous, and can deadlock the cluster when two such jobs each hold half.

- **Kueue**: admits a Workload only when quota for **all** pods is available; `waitForPodsReady` with timeout + requeue handles cases where pods can't actually start (image pull, node failure).
- **Slurm**: a job's allocation is atomic by design.
- **Volcano**: `PodGroup` with `minMember`.

## Topology awareness
Bandwidth hierarchy: **NVLink within node (900 GB/s/GPU) ≫ IB within leaf ≫ IB across spine**.
- Tensor-parallel groups must stay **within a node**.
- Data-parallel groups ideally within the same leaf / "block" to minimise spine hops and contention.
- Kueue **Topology Aware Scheduling (TAS)** uses node labels for `block`/`rack`/`host` levels with `required`/`preferred` constraints; Slurm uses `topology.conf` + `--switches=N@timeout`.

## Fragmentation
8 nodes each with 2 free GPUs = 16 free GPUs, but a 16-GPU job needing 2 full nodes cannot run. Mitigations:
- **Bin-packing** small jobs (`MostAllocated` scoring) to keep whole nodes free.
- **Separate pools** for small vs whole-node jobs.
- **Defragmentation via preemption** of preemptible small jobs.

> [!INTERVIEW]
> Draw the 2-node × 8-GPU picture and show how a naïve spread scheduler causes fragmentation; then show bin-packing fixing it. Visual and quick.
