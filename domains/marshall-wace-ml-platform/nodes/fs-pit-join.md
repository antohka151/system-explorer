# Point-in-time Join Engine

Builds training/backtest datasets with **zero lookahead**.

## The core operation
For each label row `(entity, t)`, pick for every feature the row with the greatest `knowledge_time ≤ t − decision_lag` (and matching valid-time semantics).

```python
# Polars sketch
train = labels.sort("t").join_asof(
    features.sort("knowledge_time"),
    left_on="t", right_on="knowledge_time",
    by="entity_id", strategy="backward",
    tolerance="5d",          # staleness cap
)
```
KDB equivalent: `aj[`sym`time; labels; features]`.

## Correctness traps
1. Using `valid_time` instead of `knowledge_time` (classic restatement leak).
2. Daily features labelled with the date but published after close → must lag one trading day.
3. Universe membership not PIT (survivorship).
4. Corporate-action adjustments computed with future factors.
5. Labels (forward returns) overlapping across train/test boundaries → purge & embargo.

## Performance
- Partition-pruned scans by date range; sort-merge as-of joins are O(n log n) and parallelise by entity or date.
- Cache materialised training sets keyed by (feature set version, label definition, date range, as-of snapshot): many experiments reuse the same set.
