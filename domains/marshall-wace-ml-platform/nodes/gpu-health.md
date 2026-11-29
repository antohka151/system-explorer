# Node Health & Remediation

At fleet scale, **hardware failure is a constant**, not an event. Automate detection → isolation → repair → validation → return to service.

## Detection
- **Passive**: DCGM health watches, XID errors in kernel logs (`dmesg`), ECC counters, NVLink/PCIe replay errors, IB port counters, thermal/power throttling, NCCL timeouts reported by jobs.
- **Active**: `dcgmi diag -r 1` (seconds) before job start / periodically; `-r 3` (long) on suspicion or during maintenance; NCCL single-node tests; GPU burn.

## Common XIDs (know a few)
| XID | Meaning | Action |
|---|---|---|
| 13 / 31 | Graphics engine exception / MMU fault | Often application bug: check user code first |
| 48 | Double-bit ECC error | Drain, reset; repeated → RMA |
| 63 / 64 | Row remapping event / failure | Reset required to apply; failure → RMA |
| 74 | NVLink error | Drain, check NVLink/NVSwitch; may need reseat |
| 79 | GPU fallen off the bus | Drain, power cycle; likely hardware |
| 94 / 95 | Contained / uncontained ECC error | 95 → drain & reset |

## Remediation state machine
`healthy → suspect → draining (no new jobs) → drained → diagnosing → (reset | reboot | reimage | RMA) → validating (burn-in) → healthy`

Implemented with: Node Problem Detector / custom DaemonSet → taints/cordon (K8s) or `scontrol update state=drain reason=…` (Slurm) → automation (Argo/Ansible) → ticket/RMA.

## Pre-flight checks
Run a quick health check in the job's prologue (Slurm prolog / init container): GPU count, ECC state, NVLink up, IB ports active, `dcgmi diag -r 1`. A failed check → node drained, job rescheduled **before** it wastes an hour.

> [!INTERVIEW]
> Strong statement: "On a 1,000-GPU cluster, a multi-day job *will* hit failures, so I design for **fast detection + automatic exclusion of bad nodes + checkpoint resume**, and I track MTBF per node to find lemons."
