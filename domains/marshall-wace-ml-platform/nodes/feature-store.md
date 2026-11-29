# Feature Store

Defines features once and serves them **consistently** to training (historical, point-in-time) and inference (latest). In quant, **point-in-time correctness is the main reason it exists**.

## Components
- [Offline Store (bitemporal)](node:fs-offline): full history with valid & knowledge time.
- [Point-in-time Join Engine](node:fs-pit-join): builds leak-free training sets.
- [Online Store](node:fs-online): latest values for low-latency inference.

## Feature definition (conceptual)
```python
@feature(entity="security", freq="1d", owner="team-equities", version=3)
def momentum_12_1(prices: PIT[Prices]) -> Series:
    # 12-month return skipping the most recent month
    return prices.adj_close.pct_change(252).shift(21)
```
Key metadata: entity, frequency, **availability lag** (when is it knowable?), owner, version, upstream lineage.

## Hard problems
| Problem | Approach |
|---|---|
| Lookahead via restatements | Store knowledge time; join on `knowledge_time <= as_of` |
| Availability lag (e.g., earnings released after close) | Explicit `available_at` per row; not just the date label |
| Training/serving skew | Single definition compiled to batch (Polars/Spark) and incremental/online paths |
| Recomputing history when a feature changes | Versioned features; backfill as new version, never mutate v2 |
| Scale: 5k securities × 20 years × 2k features | Columnar Parquet/Iceberg partitioned by date; compute on Polars/Spark/Ray; materialise training sets once and reuse |

## Build vs buy
Feast/Tecton/Hopsworks are general-purpose; many quant shops build their own because bitemporal semantics, KDB integration and research ergonomics are specialised. Reasonable answer: **"thin in-house layer over Iceberg + Polars/DuckDB, borrowing Feast concepts."**

> [!INTERVIEW]
> Define **point-in-time correctness** crisply: "For each training example at time *t*, every feature value must be the one the firm *could have known* at *t*, considering publication delays and later corrections." Then show the as-of join.
