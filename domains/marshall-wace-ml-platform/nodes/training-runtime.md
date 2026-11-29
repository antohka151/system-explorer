# Distributed Training Runtime

Everything that turns `python train.py` into a resilient multi-GPU, multi-node job: launchers, parallelism strategies, data pipeline, checkpointing, and NCCL configuration.

## Parallelism cheat-sheet
| Strategy | Shards | Communication | Use when |
|---|---|---|---|
| **DDP** | Data only | All-reduce gradients each step | Model + optimizer fit on one GPU |
| **FSDP / ZeRO-3** | Params, grads, optimizer state | All-gather params fwd/bwd + reduce-scatter grads | Model doesn't fit; scale to many GPUs |
| **Tensor parallel (TP)** | Layers' matrices | Very chatty; keep **within NVLink node** | Very large layers |
| **Pipeline parallel (PP)** | Layers across stages | Point-to-point activations; bubbles | Very deep models across nodes |
| **Hybrid (HSDP / 3D)** | Combinations | Shard within node, replicate across | Large LLM training |

For most quant workloads (tabular NNs, mid-size transformers, fine-tuning 7–70B open models) **DDP and FSDP/HSDP cover 95%**.

## Memory math (useful to rattle off)
Mixed-precision Adam training needs about **16 bytes/param** (bf16 weights 2 + grads 2 + fp32 master 4 + Adam m 4 + v 4) **plus activations**. 7B params ≈ 112 GB → doesn't fit one 80 GB GPU without sharding. FSDP over 8 GPUs → ~14 GB/GPU + activations.

## Components
- [Job Launcher & Elastic Agent](node:train-launcher)
- [Distributed Checkpointing](node:train-checkpoint)
- [High-throughput Data Pipeline](node:train-dataloader)

## Common failure modes
| Symptom | Likely cause | First debugging step |
|---|---|---|
| Hangs at first collective | NCCL can't connect: wrong interface, firewall, IB/RoCE config, mismatched ranks | `NCCL_DEBUG=INFO`, check `NCCL_SOCKET_IFNAME`, `ibstat` |
| Hangs mid-training | One rank died/slow (straggler), deadlock from rank-divergent control flow | `py-spy dump` on all ranks, NCCL watchdog/flight recorder, `TORCH_NCCL_ASYNC_ERROR_HANDLING` |
| OOM after N steps | Fragmentation, growing activations (variable seq len), memory leak holding tensors | `torch.cuda.memory_summary()`, `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` |
| Low GPU util | Dataloader stall, CPU preprocessing, small batch, sync points (`.item()`) | PyTorch profiler / Nsight Systems timeline |
| Loss NaN on scale-up | LR not scaled, bf16 overflow in custom ops | Grad clipping, LR warmup, check loss scaling |

> [!INTERVIEW]
> Be ready to explain **ring all-reduce** cost: each GPU sends/receives ~2·(N−1)/N · S bytes for a gradient of size S. Bandwidth-optimal, latency grows with N. That's why NCCL uses trees and why hierarchical (intra-node NVLink, then inter-node IB) matters.
