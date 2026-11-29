# Observability & FinOps

You can't run a GPU fleet you can't see. This covers metrics, logs, traces, alerting, and **cost/utilisation accounting**.

## Signals to collect
| Layer | Metrics | Source |
|---|---|---|
| GPU | SM activity, tensor-core activity, memory used/bandwidth, power, temp, XIDs, ECC, NVLink errors | **DCGM exporter** → Prometheus |
| Node | CPU, RAM, NVMe, NIC throughput/errors, IB port counters | node-exporter, IB exporters |
| Scheduler | Pending/admitted/running, wait times, preemptions, quota usage | Kueue/Slurm exporters |
| Job | Step time, samples/s, MFU, loss, dataloader wait | Training runtime → tracking + Prometheus |
| Storage | Throughput, IOPS, metadata ops, latency per client | FS-native telemetry |

## Utilisation vocabulary (be precise)
- **Allocated**: a job holds the GPU.
- **Active (`DCGM_FI_PROF_GR_ENGINE_ACTIVE`)**: some kernel running. Can be 100% while doing little.
- **SM occupancy / tensor active (`DCGM_FI_PROF_PIPE_TENSOR_ACTIVE`)**: closer to real work.
- **MFU**: achieved model FLOPs / peak. The honest efficiency metric; needs model-level instrumentation.

## FinOps
- **Showback/chargeback** per team: GPU-hours allocated × rate; highlight idle allocated hours.
- **Low-util nudges**: auto-notify owners of jobs < X% util for > Y min.
- **Capacity planning**: queue-wait trends + demand forecasts → procurement decisions.

## Alerting that respects humans
Page only on **SLO-impacting** events (production pipeline at risk, fabric down, mass node failures). Single-GPU failures → automated remediation + ticket.
