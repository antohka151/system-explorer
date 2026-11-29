# GPU Network Fabric

The east-west network for collective communication (NCCL). Determines how well jobs scale beyond one node.

## Rail-optimised fat-tree
- Each node's NIC *k* connects to leaf switch *k* ("rail *k*"). GPU *k* on every node shares a rail → most all-reduce traffic stays within one switch hop.
- **Non-blocking** (1:1) leaf-spine for training clusters; oversubscription hurts collectives badly.
- Separate networks: **compute fabric** (IB/RoCE), **storage** network, **front-end/management**.

## InfiniBand vs RoCEv2
| | InfiniBand (NDR 400G) | RoCEv2 (400G Ethernet) |
|---|---|---|
| Congestion | Credit-based, lossless by design; adaptive routing; SHARP in-network reduction | Needs PFC + ECN/DCQCN tuning; risk of PFC storms |
| Ops | Subnet manager (UFM/OpenSM), specialised skills | Familiar Ethernet tooling, multi-vendor |
| Cost | Higher | Lower, and improving (Spectrum-X, Ultra Ethernet) |

## Debugging toolkit
`ibstat`, `ibv_devinfo`, `ibdiagnet`, `perfquery` (port counters: symbol errors, link downed), `ib_write_bw` / `ib_read_lat`, **nccl-tests** (`all_reduce_perf -b 8 -e 8G -f 2 -g 8`) for bus bandwidth.

> [!INTERVIEW]
> Expected bus bandwidth for 8×H100 within a node on `all_reduce_perf`: ~**450+ GB/s** (NVLink). Across nodes with 8×400G IB: approaching ~**350–400 GB/s** busbw at large message sizes. If you see much lower, suspect wrong NIC affinity, missing GPUDirect RDMA, or a bad link.
