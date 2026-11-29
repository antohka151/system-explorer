# Model Registry

Versioned store of models with **lineage, approvals and lifecycle stages**: the governance boundary between research and production.

## Stages
`candidate` → `validated` (backtest/OOS report attached) → `shadow` → `paper` → `production` → `retired`

## What's stored per version
- Artifact (weights in `safetensors`/TorchScript/ONNX/TensorRT engine), signature (inputs/outputs schema)
- Link to the training run in [Experiment Tracking](node:experiment-tracking) (→ code, data, env)
- Validation evidence: backtest report, OOS metrics, approvals (who/when)
- Serving config: hardware, batch size, latency budget

## Why it matters at a hedge fund
- Regulators and risk ask: **"which model produced this trade?"** Registry + inference logs answer it.
- **Rollback** must be instant: production pointer → previous version.
- **Segregation of duties**: the researcher proposes, a second party approves promotion to production.
