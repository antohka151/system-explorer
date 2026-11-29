# Online Model Server

Long-running inference for intraday signals.

- **NVIDIA Triton** (multi-framework, dynamic batching, model ensembles, concurrent model instances), TorchServe, or a custom C++/Python gRPC service. TensorRT for latency-critical models.
- **Dynamic batching** trades a few ms of latency for big throughput gains; configure max queue delay per model.
- **GPU sharing**: multiple small models on one GPU via MIG or Triton instance groups.
- Pin model + feature versions; warm up on load; health checks; blue/green rollout.
- Latency budget includes feature lookup from the [Online Store](node:fs-online) and network hops, not just model compute.
