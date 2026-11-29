# Platform SDK & CLI

The **paved road**. One Python package + CLI that hides Kubernetes/Slurm, storage paths and tracking plumbing.

## Example API
```python
import mwplatform as mp

@mp.job(gpus=8, gpu_type="h100", nodes=2, priority="research", max_runtime="12h")
def train(cfg):
    ds = mp.features.training_set("momentum_v3", start="2012-01-01", end="2022-12-31", as_of="2024-06-30")
    ...

run = train.submit(cfg, env=mp.env.from_lockfile("uv.lock"))
run.logs(follow=True)
```

## Responsibilities
- **Environment packaging**: build or reuse an OCI image from a lockfile (`uv`/`conda-lock`), tagged by content digest; cache layers aggressively.
- **Job submission**: translate to Kueue `Workload`/`JobSet`/`PyTorchJob` or Slurm `sbatch` with correct resources, NCCL env, topology hints.
- **Defaults that enforce correctness**: tracking on, checkpoint dir provisioned, data snapshot pinned, seeds recorded.
- **Explainability**: `mp status` explains *why* a job is pending ("team quota exhausted; 3 jobs ahead; ETA ~25 min; could run now on 4×A100 instead").

## Design principles
- Thin over thick: avoid reinventing schedulers; wrap them.
- Versioned API with deprecation policy; researchers' code lives for years.
- Escape hatches: raw YAML/sbatch for power users, but discouraged.

> [!TIP]
> The "why am I pending" explainer is a high-leverage feature to pitch. It cuts support load and makes the scheduler visible to users.
