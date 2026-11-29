# GPU Compute Fleet

On-prem **NVIDIA HGX** nodes (A100 → H100/H200, possibly Blackwell next), connected by a high-bandwidth RDMA fabric, with separate storage and management networks.

## Anatomy
- [HGX GPU Node](node:gpu-node): 8 GPUs + NVSwitch + 8 compute NICs + NVMe.
- [GPU Network Fabric](node:gpu-fabric): rail-optimised fat-tree (IB NDR or RoCEv2).
- [Node Health & Remediation](node:gpu-health): burn-in, DCGM, XIDs, auto-drain.

## Numbers to have in your head (H100 SXM class)
| Spec | Value (approx.) |
|---|---|
| BF16 dense | ~990 TFLOPS (≈2× with sparsity) |
| FP8 dense | ~1,980 TFLOPS |
| HBM3 | 80 GB, ~3.35 TB/s |
| NVLink4 | 900 GB/s per GPU (bidirectional) |
| TDP | up to 700 W per GPU; ~10 kW+ per node |
| Node network | 8× 400 Gb/s (3.2 Tb/s) for compute + storage/front-end NICs |

H200: same compute, **141 GB HBM3e at ~4.8 TB/s**, useful for memory-bound workloads and large-context inference.

## Lifecycle you'll own
1. **Procurement & capacity planning**: demand forecast, power/cooling (kW per rack is often the real constraint), lead times.
2. **Burn-in**: DCGM level-3 diags, NCCL all-reduce tests across nodes, HPL/stress, IB link checks. Reject DOA hardware early.
3. **Image & driver management**: pinned driver + CUDA + NCCL + OFED + firmware matrix; rolling upgrades via drain → upgrade → validate → uncordon.
4. **Failure management**: GPUs fail. At scale, expect regular XIDs, ECC events, NVLink errors, NIC flaps. Automate remediation.
5. **Decommission/refresh** every 3–5 years.

> [!INTERVIEW]
> "We're buying 64 more H100 nodes. What could go wrong in the first month?" → Power/cooling limits, cabling errors in the fabric (validate with `ibdiagnet` / NCCL tests), firmware mismatch, early-life failures (burn-in!), scheduler not topology-aware so jobs straddle leaves, storage now becomes the bottleneck.
