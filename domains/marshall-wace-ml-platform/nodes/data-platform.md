# Market & Alternative Data Platform

Owned typically by **data engineering**, not the ML platform, but it's your biggest upstream dependency. It turns messy vendor feeds into clean, **point-in-time** research data.

## Containers
- [Ingestion & Normalisation](node:market-data-ingest): vendor connectors, validation, restatements.
- [Tick & Bar Store](node:tick-store): KDB+/Parquet time-series history.
- [Security Master & Ref Data](node:security-master): identifiers, corporate actions, universes.

## Properties that matter to ML
- **Bitemporality:** every fact has *valid time* and *knowledge time*. Fundamentals get restated; vendors backfill; index membership changes. Training must use what was known **then**.
- **Survivorship-free universes:** delisted names must remain in history.
- **Lineage & licensing:** vendor contracts restrict usage (e.g., research-only, no redistribution). The platform may need to **enforce entitlements** at data access time.

## Interface to the ML platform
- Bulk history → [Offline Store](node:fs-offline) (columnar, partitioned by date).
- Identifier & CA mapping → [PIT Join Engine](node:fs-pit-join).

> [!WARNING]
> The classic production bug: training on vendor history that was **backfilled** after the fact (e.g., a vendor launches a dataset in 2023 with "history" back to 2010). Backtests look amazing. The fix: track `first_available_at` per dataset and treat pre-launch history as suspect.
