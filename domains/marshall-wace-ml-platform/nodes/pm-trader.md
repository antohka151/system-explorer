# Portfolio Managers & Traders

The **consumers of signals** and owners of capital. PMs decide what goes in the book; traders execute; risk keeps everyone honest.

## Why the ML platform should care
- They define **hard deadlines**: forecasts must land before the open; intraday signals within their latency budget. That is the only truly *production* SLA the platform has.
- They need **explainability & governance**: which model version, trained on which data, produced this position? → [Model Registry](node:model-registry) lineage.
- They judge the platform only by **signal quality and reliability**, never by its architecture.

## Interaction points
- Receive outputs of [Batch Scoring](node:inf-batch) and the [Online Model Server](node:inf-online) via the [Portfolio, Risk & Execution](node:trading-stack) systems.
- Provide feedback loops: fills, positions and TCA flow back into the [Offline Store](node:fs-offline) as labels/features.

> [!TIP]
> When designing anything that touches production signals, say explicitly: "Research workloads are preemptible; production signal generation runs in a protected, reserved capacity pool with its own SLO."
