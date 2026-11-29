# Online Store

Latest feature values for low-latency inference (intraday models).

- Key-value (**Redis**, Aerospike) or in-memory time-series (**KDB RDB**) keyed by `entity_id`.
- Populated by streaming updates or periodic materialisation from the [Offline Store](node:fs-offline).
- Must use **the same feature definitions** as training to avoid skew; tests compare online vs offline values for the same timestamp.
- SLO: sub-millisecond reads; freshness monitoring (alert if feature age > threshold).
