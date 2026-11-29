# Job Launcher & Elastic Agent

Wraps **`torchrun`** (TorchElastic) or `srun`/MPI to start one process per GPU with correct env, then supervises them.

## What it sets up
- Rendezvous (`--rdzv-backend=c10d`, endpoint = rank-0 host), `WORLD_SIZE`, `RANK`, `LOCAL_RANK`.
- NCCL env: `NCCL_IB_HCA`, `NCCL_SOCKET_IFNAME`, `NCCL_NET_GDR_LEVEL`, `NCCL_DEBUG=WARN`, plus cluster-tuned defaults baked into base images.
- CPU/NUMA affinity per rank; `OMP_NUM_THREADS`.
- Timeouts: `TORCH_NCCL_ASYNC_ERROR_HANDLING=1`, sensible collective timeout so hangs fail fast instead of burning GPU-hours.

## Elasticity & retries
- `--max-restarts`: on a rank failure, all workers restart and **resume from the last checkpoint**.
- Elastic `--nnodes=MIN:MAX`: continue with fewer nodes if one dies (requires the training code to handle changing world size).
- On K8s: Kubeflow `PyTorchJob`, **JobSet**, or LeaderWorkerSet operators; on Slurm: `srun` with `--kill-on-bad-exit`.

## Hang diagnosis
- NCCL **flight recorder** (`TORCH_NCCL_TRACE_BUFFER_SIZE`) dumps the last collectives per rank.
- `py-spy dump --pid` on every rank to find the one stuck elsewhere.
- Classic cause: rank-dependent branch (e.g., only rank 0 does an extra `all_reduce` in eval).
