# Quant Researchers

**Your primary customer.** Usually PhDs in maths, physics, CS or stats. Strong Python, often weak patience for infrastructure. Their output is *validated signals*; their bottleneck is usually *time*, not ideas.

## What their day looks like
1. Hypothesis → pull PIT data via the [Feature Store](node:feature-store) or raw from the [Data Platform](node:data-platform).
2. Prototype in a notebook on the [Research Workbench](node:research-workbench).
3. Scale up: hyperparameter sweep or a bigger model through the [Platform SDK](node:platform-sdk) → [GPU Scheduler](node:gpu-scheduler).
4. Evaluate with walk-forward CV and the [Backtest Engine](node:backtest-engine); compare in [Experiment Tracking](node:experiment-tracking).
5. Convince a PM/committee → promote via the [Model Registry](node:model-registry) to [Inference](node:inference-serving).

## What they hate
- Waiting in a queue with no ETA or explanation ("why am I Pending?").
- Environment hell: CUDA/driver/PyTorch mismatches, broken conda envs.
- Jobs dying at hour 11 of 12 with no checkpoint.
- Slow data access ("the GPU is at 20% because my dataloader is single-threaded pandas").
- YAML.

## What they love
- `mw.submit(train, gpus=8, data="features:v42")`: one call, sane defaults.
- A dashboard that says *why* something is slow and what to do.
- Reproducibility for free: run = code commit + env digest + data snapshot.

> [!INTERVIEW]
> "A senior researcher says the platform is slowing them down. What do you do?" → Shadow them for a day, measure their actual loop (wait times, failures, friction points), fix the top papercut within a week, and publish the metric so they can see it improve. Show that you **measure researcher time**.
