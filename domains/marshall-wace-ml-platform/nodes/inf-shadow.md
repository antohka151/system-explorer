# Shadow, Canary & Drift

Safe path to production and continuous validation.

## Rollout ladder
1. **Shadow**: challenger receives a copy of live inputs, outputs logged only.
2. **Paper trading**: challenger's signals drive a simulated portfolio with realistic costs.
3. **Canary capital**: small allocation, tight risk limits.
4. **Full production**: champion replaced; old version kept warm for rollback.

## Monitoring
- **Input drift**: feature distributions vs training (PSI, KS); missing/stale features.
- **Output drift**: forecast distribution, rank correlation vs champion.
- **Performance**: realised IC, hit rate, PnL attribution, turnover vs expectations.
- **Operational**: latency, errors, version mismatches.

Signals flow to [Observability](node:observability) and decision-makers; automated kill-switches on severe anomalies.
