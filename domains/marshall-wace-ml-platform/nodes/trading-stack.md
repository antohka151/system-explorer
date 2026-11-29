# Portfolio, Risk & Execution

Downstream consumer of signals. Usually owned by separate quant-dev / trading-tech teams.

## Flow
1. **Signals/forecasts** arrive from [Batch Scoring](node:inf-batch) (pre-open) and the [Online Model Server](node:inf-online) (intraday).
2. **Portfolio construction**: an optimiser combines alphas, a risk model (factor exposures, covariance), constraints (neutrality, liquidity, position limits) and transaction-cost models → target portfolio.
3. **OMS/EMS** generates and routes orders; algos execute.
4. **Post-trade**: fills, slippage, TCA → fed back to research via the [Offline Store](node:fs-offline).

## Platform-relevant requirements
- **Deadlines:** pre-open batch must complete with margin; late signals cost money or are discarded.
- **Determinism & audit:** must be able to reproduce *exactly* the forecast that drove a trade.
- **Safe rollout:** shadow → paper → small capital → full. See [Shadow, Canary & Drift](node:inf-shadow).
- **Fallbacks:** if a model fails, the stack should fall back to the last good forecast or a simpler model, never to "no signal" silently.
