# HGX GPU Node

Typical 8-GPU server (DGX/HGX H100 class):

```
 ┌──────────── NVSwitch fabric (all-to-all, 900 GB/s per GPU) ─────────────┐
 │ GPU0  GPU1  GPU2  GPU3  GPU4  GPU5  GPU6  GPU7  (80 GB HBM3 each)       │
 └──┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬───────────────────────────┘
   NIC0  NIC1  NIC2  NIC3  NIC4  NIC5  NIC6  NIC7   8× 400G compute rails
    │ PCIe switches pair GPUs with NICs & NVMe (GPUDirect RDMA / GDS)
 2× CPU (e.g., 56-core) · ~2 TB DDR5 · 2× front-end/storage NICs · 4–8× NVMe
```

## Things to know cold
- `nvidia-smi topo -m`: shows GPU↔NIC affinity (PIX/PXB/NODE/SYS). Wrong NUMA/NIC pairing = slow NCCL.
- **NUMA**: pin dataloader workers & processes to the GPU's local CPU socket.
- **MIG** profiles on H100 80GB: `1g.10gb` (×7), `2g.20gb`, `3g.40gb`, `4g.40gb`, `7g.80gb`. Reconfiguring requires no running processes on that GPU.
- **Persistence mode** & **fabric manager** (required for NVSwitch systems) must be running.
- Power: ~10 kW per node under load. Racks may hold only 2–4 such nodes without liquid cooling.

## Software stack (pinned matrix)
Driver ↔ CUDA ↔ cuDNN ↔ NCCL ↔ PyTorch ↔ OFED/DOCA ↔ firmware (GPU, NVSwitch, NIC, BMC). Upgrade as a **tested bundle**; roll by draining a slice of nodes at a time.
