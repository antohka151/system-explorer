# Ingestion & Normalisation

Turns vendor feeds into clean, versioned, PIT-correct datasets.

## Pipeline stages
1. **Land** raw files/messages untouched (immutable raw zone, with arrival timestamp = *knowledge time*).
2. **Validate**: schema, ranges, duplicates, stale values, cross-vendor reconciliation.
3. **Normalise**: map vendor IDs via [Security Master](node:security-master), units, currencies, calendars.
4. **Version bitemporally**: corrections become new versions with a later knowledge time; never update in place.
5. **Publish** to the [Tick & Bar Store](node:tick-store) and the lake / [Offline Store](node:fs-offline).

## Failure modes
| Failure | Mitigation |
|---|---|
| Vendor sends late or partial file | Completeness checks, SLAs, alerting, downstream jobs gated on "data ready" events |
| Silent schema change | Contract tests on landing; quarantine |
| Restatement overwrites history | Append-only bitemporal storage |
| Identifier remap (ticker reuse) | PIT security master join, not ticker string matching |
