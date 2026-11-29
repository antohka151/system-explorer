# Offline Store (bitemporal)

Historical feature values in columnar tables, versioned and **bitemporal**.

## Schema sketch
| column | meaning |
|---|---|
| `entity_id` | internal security ID (PIT stable) |
| `valid_time` | the date/time the value describes |
| `knowledge_time` | when the firm could first know this value |
| `feature_name`, `feature_version` | definition identity |
| `value` | the number (or wide format: one column per feature) |

Stored as **Iceberg/Delta/Parquet**, partitioned by `valid_date` (and maybe feature group). Snapshots give reproducible reads (`snapshot_id` recorded in runs).

## Writes
- Append-only; corrections are new rows with later `knowledge_time`.
- Batch materialisation by the [Workflow Orchestrator](node:workflow-orchestrator); backfills create new feature versions.

## Reads
- Bulk scans for training via the [PIT Join Engine](node:fs-pit-join); latest snapshot pushes to the [Online Store](node:fs-online).
