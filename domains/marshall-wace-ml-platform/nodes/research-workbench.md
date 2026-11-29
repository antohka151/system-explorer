# Research Workbench

Managed interactive environments: **JupyterHub/JupyterLab, VS Code Server / remote SSH**, sometimes Ray or Dask clusters on demand, with GPU access.

## Design
- **Per-user pods/sessions** on Kubernetes (or Slurm interactive allocations), launched from curated images.
- **GPU sharing** for interactive work: [MIG](node:gpu-node) slices (e.g. `1g.10gb`, `3g.40gb` on A100/H100) or time-slicing. Full GPUs for heavy notebooks via a request.
- **Idle culling**: notebooks hold GPUs while researchers think. Cull or downscale idle kernels (e.g. 30–60 min GPU idle → release), with persistence of home dirs and kernels' state warnings.
- **Home & project storage** on the parallel FS with quotas; datasets mounted read-only.
- **One click "scale this out"**: from a notebook cell, submit the same code as a batch job via the [Platform SDK](node:platform-sdk) with identical image.

## Trade-offs
| Choice | Pro | Con |
|---|---|---|
| MIG slices | Strong isolation, predictable perf | Fixed geometries, reconfiguration requires draining the GPU |
| Time-slicing | Simple, flexible | No memory isolation, noisy neighbours, OOM surprises |
| Full GPUs | Max performance | Expensive idle time |

> [!INTERVIEW]
> "Notebooks are hoarding 20% of our GPUs at 10% utilisation." → Measure per-session GPU util via DCGM; move default notebooks to MIG slices; idle-cull with a grace notice; make batch submission from the notebook trivial; show teams their idle GPU-hours (showback). Expect pushback; offer a reserved "interactive" pool with SLO.
