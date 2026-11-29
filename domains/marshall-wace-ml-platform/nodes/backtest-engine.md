# Backtest & Simulation

Simulates how a signal/model would have traded historically: PIT data, realistic costs, constraints, portfolio construction.

## Workload shape
- **Embarrassingly parallel** over parameter grids, date ranges, universes: thousands of tasks.
- Historically CPU-heavy (pandas/NumPy, C++ cores); increasingly **vectorised on GPU** (cuDF / RAPIDS, PyTorch/JAX tensors) for large sweeps.
- Memory-heavy: full cross-section × time panels.

## Correctness checklist (say these out loud)
1. Point-in-time data and universes (no survivorship).
2. Signal at *t* trades at *t + execution delay* (not the same close you computed it from).
3. Realistic **transaction costs & market impact**; borrow costs for shorts.
4. Walk-forward with purging/embargo; never tune hyperparameters on the test period.
5. **Multiple-testing awareness**: thousands of backtests → some look great by chance (deflated Sharpe, holdout discipline).

## Platform role
- Execute sweeps efficiently via the [GPU Scheduler](node:gpu-scheduler) (or CPU pools), with cheap **preemptible** priority and backfill.
- Cache intermediate panels; reuse training-set snapshots from the [PIT Join Engine](node:fs-pit-join).
- Standardise report outputs into [Experiment Tracking](node:experiment-tracking).
