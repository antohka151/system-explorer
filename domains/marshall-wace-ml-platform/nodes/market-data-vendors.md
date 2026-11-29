# Market Data Vendors & Exchanges

External sources for prices, quotes, fundamentals, estimates, corporate actions, index constituents and reference data (e.g., Bloomberg, LSEG/Refinitiv, FactSet, S&P, exchange direct feeds).

## What matters for the platform
- **Licensing & entitlements**: usage is contract-bound (per user, per use case). Research clusters may need entitlement checks.
- **Restatements and corrections**: vendors fix history; ingestion must version it bitemporally, not overwrite it.
- **Volume**: full-depth tick data for global equities is many TB/year; options/futures more.
- **Latency tiers**: real-time feeds for trading vs end-of-day files for research.

See [Ingestion & Normalisation](node:market-data-ingest).
