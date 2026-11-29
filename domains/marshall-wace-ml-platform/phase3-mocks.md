# Phase 3: Hardball Mock Scenarios

How to use: start the timer, read the prompt, then **answer out loud** (or on a whiteboard) before revealing the reference answer. Afterwards, score yourself against the rubric and log gaps as notes on the linked nodes.

> [!TIP]
> Answer every design mock in the same order: **requirements & numbers → API/user experience → high-level design → deep dive on 1–2 hard parts → failure modes → metrics/SLOs → trade-offs and what you'd do next.** Interviewers reward structure.

## Mock 1: Multi-tenant GPU scheduler for a research fleet

> difficulty: Hard
> duration: 45 min
> focus: scheduling, fairness, topology
> nodes: gpu-scheduler, sched-queues, sched-gang, sched-preemption

### Prompt
"We have ~2,000 H100 GPUs (250 HGX nodes) across two halls, and ~150 researchers in 12 teams. Workloads range from thousands of 1-GPU sweep jobs to a handful of 128–256 GPU fine-tunes. Researchers complain about unpredictable waits; finance complains about idle GPUs. Design the scheduling layer."

### Clarify before designing
- Current orchestrator(s): Kubernetes, Slurm, both? Appetite for change?
- Job mix by GPU-hours (not count). Typical runtimes? Checkpointing maturity?
- Are there production workloads on the same fleet?
- Team entitlement model: fixed budgets, or "use it if idle"?
- Fabric topology: rails/leaves per hall? Cross-hall bandwidth?

### Probing follow-ups the interviewer may throw
1. A 256-GPU job has been pending 3 days. Why, and what do you change?
2. Team A bought 30% of the GPUs and is angry they're being preempted. Respond.
3. How do you stop people gaming priority classes?
4. How do you explain wait times to users?
5. Half of one hall loses power. What happens?

### Reference answer outline
**Requirements:** fairness over a window (weighted by team entitlement), high allocation (>90% working hours), gang + topology for big jobs, low latency for interactive/small, preemption only with checkpoint guarantees, explainability, config as code.

**Design (K8s flavour):**
- **Kueue** on Kubernetes. ResourceFlavors per GPU type/hall (`h100-hallA`, `h100-hallB`), plus `mig` and `cloud-spot`.
- **ClusterQueue per team** with nominal quota = entitlement; all teams in one **cohort** with borrowing (cap borrowing per team) and `reclaimWithinCohort: Any` so owners get their quota back quickly.
- **Priority classes:** production (separate reserved CQ, no borrowing out), interactive (small caps), research, opportunistic.
- **Gang**: all-or-nothing admission + `waitForPodsReady` timeout/requeue. **Topology-aware scheduling** with `block`/`rack` levels: `required: rack` for ≤ 64 GPUs, `preferred: block` for larger.
- **Big-job starvation**: scheduled "large-job windows" or reservations; age-based priority boost; opportunistic tier drained first.
- **Fragmentation**: bin-pack small jobs (MostAllocated), dedicate a pool of nodes to ≤ 4-GPU jobs, defrag by preempting opportunistic work.
- **Preemption** only for jobs registered as checkpoint-capable (SDK default); SIGTERM + grace sized to checkpoint time; min runtime before preemptable; preemption budget per team.
- **Explainability**: SDK `status` shows position, blocking reason, ETA, alternatives (A100 flavor available now).
- **Slurm alternative**: partitions per hardware, QoS per class, multifactor fair-share with decay, backfill with reservations, `topology.conf` + `--switches`. Mentioning both earns points.

**Failure modes:** scheduler controller outage (HA, jobs keep running), quota misconfig (GitOps + policy tests), mass node loss (Kueue re-admission; gang jobs requeue from checkpoint).

**Metrics:** wait p50/p95 per class & team, allocation %, fragmentation index, preempted GPU-hours, fairness (usage vs entitlement over 7/30 days).

**Answer to follow-up 2:** "Your 30% is *guaranteed* when you need it: reclaim within minutes. When idle, others borrow it; when you preempt them you get it back. You're never preempted below your nominal quota."

### Rubric
| Signal | Weak | Strong |
|---|---|---|
| Requirements | Jumps to tools | Quantifies job mix by GPU-hours, defines fairness |
| Gang/topology | Not mentioned | Explains partial-allocation deadlock & NVLink/leaf locality |
| Fairness | "Priority queue" | Quotas + borrowing + reclaim + decay; addresses gaming |
| Preemption | Kill jobs | Graceful SIGTERM → checkpoint → requeue; budgets |
| Ops | None | GitOps config, explainability, metrics |

## Mock 2: The 64-GPU job that hangs after ~6 hours

> difficulty: Hard
> duration: 30 min
> focus: debugging, NCCL, hardware
> nodes: training-runtime, train-launcher, gpu-health, gpu-fabric

### Prompt
"A researcher's FSDP job on 8 nodes × 8 H100 trains fine for 4–8 hours, then all GPUs show 100% 'utilisation' but the step counter stops. No error. It's happened 5 times this week. Some runs on other nodes didn't hang. Walk me through how you'd debug and fix this, and how you'd stop it happening to other people."

### Probing follow-ups
1. What does 100% GPU-util during a hang tell you?
2. How do you find *which* rank is the problem?
3. It correlates with node `gpu-117`. Now what?
4. What platform changes prevent the GPU-hours waste next time?

### Reference answer outline
**Interpretation:** "100% util" from `nvidia-smi` just means a kernel is resident; NCCL kernels spin-wait in collectives → classic **collective hang**: one rank never joined the collective.

**Triage:**
1. Collect **stack dumps on all ranks** (`py-spy dump`), and the **NCCL flight recorder** dumps (`TORCH_NCCL_TRACE_BUFFER_SIZE`, `TORCH_NCCL_DUMP_ON_TIMEOUT`). Find the rank that's at a different collective sequence number or stuck in a non-NCCL call (I/O, dataloader, deadlock).
2. Check software causes: rank-divergent code paths (conditional eval/logging collectives), dataloader worker deadlock, checkpoint write blocking on one rank (FS hiccup).
3. Check hardware: `dmesg` for **XIDs** (e.g., 79 fallen off bus, 74 NVLink, 48/94/95 ECC), `dcgmi health -c`, IB port counters (`perfquery`: link downed, symbol errors) on the suspect node, `ibdiagnet` for the fabric.
4. Correlation with `gpu-117` → drain it, run `dcgmi diag -r 3` + NCCL tests pairing it with known-good nodes; check IB cable/transceiver (link flaps often → intermittent hangs). RMA or reseat.

**Fix the waste (platform):**
- Default **collective timeouts** (e.g., 10–30 min) with async error handling → jobs **fail fast** instead of hanging for hours.
- **Hang detector**: step-progress heartbeat from the training loop; if no progress for N× median step time → dump stacks, kill, requeue excluding the suspect node.
- **Automatic node exclusion**: correlate failures across jobs per node; auto-drain on repeated association (lemon detection).
- **Pre-flight checks** in job prologue; periodic background diags.
- Checkpoint frequency tuned (Young/Daly) so a kill costs ≤ ~30 min.

### Rubric
| Signal | Strong answer shows |
|---|---|
| Interpretation | Knows util% ≠ progress; NCCL spin |
| Method | All-rank stacks, flight recorder, sequence numbers |
| Hardware literacy | XIDs, DCGM, IB counters, flapping links |
| Platform thinking | Timeouts, hang detection, auto-exclusion, MTBF tracking |

## Mock 3: Point-in-time feature store & training-set builder

> difficulty: Hard
> duration: 45 min
> focus: data correctness, scale
> nodes: feature-store, fs-pit-join, fs-offline, security-master

### Prompt
"Researchers each write their own pandas code to join prices, fundamentals, estimates and alt data. We've had two signals that looked great in backtest and lost money live; postmortems found lookahead bias. Design a system so building a correct training set is the default, and fast. Scale: 10k securities, 25 years daily plus some intraday, ~5k features."

### Probing follow-ups
1. Define point-in-time precisely. Give three distinct ways leakage happens.
2. Fundamentals are restated 6 months later. How is that represented and queried?
3. A researcher changes a feature definition. What happens to history and old experiments?
4. How fast can you build a 25-year × 10k × 500-feature training set?
5. How do you keep online and offline consistent?

### Reference answer outline
- **Data model:** append-only **bitemporal** tables (`valid_time`, `knowledge_time`), keyed by PIT-stable internal `entity_id` from the security master. Iceberg/Parquet partitioned by date; snapshots for reproducibility.
- **Feature registry:** code-defined features with entity, frequency, **availability lag**, owner, version, lineage. Changing logic means a **new version**; old versions stay immutable, so old experiments still reproduce.
- **PIT join engine:** as-of join on `knowledge_time ≤ decision_time − lag`, per entity; PIT universe membership; staleness tolerance; label construction with purge/embargo helpers.
- **API:** `training_set(features=[...], labels=..., universe="..." , start, end, as_of_snapshot)` → returns Arrow/Polars + manifest (versions, snapshot IDs) logged to tracking automatically.
- **Performance:** ~10k × 6.3k days × 500 features ≈ 31.5B cells → ~126 GB as float32. Partition-pruned parallel scans with Polars/DuckDB/Spark or Ray across date partitions; **cache** materialised sets keyed by manifest hash; most experiments reuse sets.
- **Leak tests (automated):** shuffle-in-time sanity tests, "future feature" canaries (inject a feature equal to the future return: pipeline must reject or flag it), checks that `knowledge_time ≤ decision_time` row by row on samples.
- **Online:** same definitions materialised forward; parity tests comparing online vs offline values at the same timestamp.

### Rubric
| Signal | Strong |
|---|---|
| PIT definition | Knowledge time, availability lag, restatements, universes |
| Versioning | Immutable feature versions + snapshot IDs |
| Scale math | Back-of-envelope size & parallelism |
| Guardrails | Automated leakage tests, defaults over discipline |

## Mock 4: 92% allocated, 31% utilised

> difficulty: Medium
> duration: 30 min
> focus: efficiency, FinOps, observability
> nodes: observability, research-workbench, train-dataloader, storage-tier

### Prompt
"The CFO's dashboard says our GPUs are 92% allocated but DCGM says average SM activity is 31%. They're asking whether to cancel the next GPU purchase. You have one quarter. What do you do?"

### Reference answer outline
1. **Segment the gap** by workload type: interactive notebooks, training, sweeps, inference. Use DCGM per-job (pod labels / Slurm job ID) → identify the biggest buckets of allocated-but-idle GPU-hours.
2. **Typical culprits & fixes:**
   - Idle notebooks holding full GPUs → MIG slices by default, idle culling, showback.
   - Dataloader/storage stalls → profiling, sharding, NVMe caching, more workers, DALI.
   - Small models on big GPUs (sweeps with 1 tiny model per H100) → pack multiple trials per GPU (MPS/MIG/Ray Tune fractional GPUs), or use cheaper GPUs/CPU.
   - Over-requesting (asked 8 GPUs, uses 1 effectively) → right-sizing recommendations, request limits.
   - Jobs stuck/hung → hang detection, timeouts.
3. **Make it visible:** per-team efficiency dashboards, weekly low-util report, nudges. Most improvement comes from transparency.
4. **Answer the CFO honestly:** model demand with *fixed* efficiency; if raising util from 31% → 50% is credible, that's ~60% more effective capacity; delay or right-size the purchase, but don't cancel blindly if queue waits are the real bottleneck.

### Rubric
| Strong | Weak |
|---|---|
| Distinguishes allocated vs active vs MFU; segments by workload | Proposes buying/not buying without data |
| Concrete fixes per bucket with expected gains | Generic "optimise code" |
| Balances researcher time vs GPU time | Pure cost cutting that slows research |

## Mock 5: Pre-open batch scoring with a hard deadline

> difficulty: Medium
> duration: 45 min
> focus: reliability, production ML
> nodes: inference-serving, inf-batch, workflow-orchestrator, model-registry

### Prompt
"Design the pipeline that, every trading day, scores ~300 models over a 12k-security global universe and delivers forecasts to portfolio construction **before each region's open**. Today it's a cron job on a big box that fails monthly."

### Reference answer outline
- **Triggers:** per-region, event-driven on *data completeness* (vendor files landed + validated), with a wall-clock latest-start fallback.
- **DAG:** validate inputs → build PIT feature snapshot (as-of today) → fan-out scoring per model (GPU or CPU per model profile) → validate outputs (ranges, coverage, correlation vs yesterday) → atomic publish (versioned path + pointer swap) → notify.
- **Capacity:** reserved, non-preemptible pool sized for full rerun within the remaining window; across ≥ 2 failure domains.
- **Reliability:** idempotent tasks, retries with node exclusion, per-model timeouts, **degraded mode** (publish last-good flagged stale for failing models, and let portfolio construction down-weight them), deadline prediction & early paging.
- **Governance:** only registry `production` models; manifest records model version, feature snapshot, image digest; replayable.
- **SLOs:** on-time delivery 99.9%+; alerting on predicted lateness, not just failure.

### Rubric
Data-ready triggers · reserved capacity · output validation · atomic publish · degraded mode · lineage/replay · deadline-aware alerting.

## Mock 6: Secure LLM fine-tuning & serving on research text

> difficulty: Hard
> duration: 45 min
> focus: LLM infra, security, multi-node training
> nodes: training-runtime, train-checkpoint, inf-online, oss-ecosystem, gpu-cluster

### Prompt
"Researchers want to fine-tune an open-weight ~70B model on internal research text (broker notes, transcripts, idea rationales) and serve it for embedding/classification across the firm. Data must never leave our perimeter. Design training and serving, and size the hardware."

### Reference answer outline
- **Supply chain:** pull weights via a vetted mirror; licence review; hash verification; `safetensors` only; scan; air-gapped training network.
- **Data:** PIT-aware corpus (timestamps preserved so the model can't be used to leak future info into backtests: **temporal cutoffs per model version**), entitlements respected (vendor licences, contributor confidentiality), PII scrubbing.
- **Training choice:** full fine-tune vs **LoRA/QLoRA**. For most classification/embedding tasks LoRA on 70B is enough: weights in bf16 ≈ 140 GB → FSDP/TP across 8×H100 in one node (or 2 nodes for headroom). Full FT needs ~16 bytes/param ≈ 1.1 TB of state → ≥ 2–4 nodes with FSDP/HSDP plus activation checkpointing.
- **Runtime:** FSDP (or Megatron/DeepSpeed), bf16, activation checkpointing, sharded async checkpoints, topology-aware gang scheduling, NCCL tuned.
- **Serving:** vLLM/TensorRT-LLM/Triton; TP=4–8 within a node; continuous batching, paged KV cache; quantisation (FP8/INT8) to fit more replicas; H200 for memory-bound serving. Multi-LoRA serving if many fine-tunes share a base.
- **Governance:** model registry with training-data cutoff date; access control per use case; audit logs of prompts/outputs.

### Rubric
Memory math correct · LoRA vs full FT trade-off · temporal cutoff awareness (quant-specific!) · supply-chain security · serving efficiency.

## Mock 7: On-prem vs cloud for the next 512 GPUs

> difficulty: Medium
> duration: 30 min
> focus: strategy, TCO
> nodes: cloud-providers, gpu-cluster, observability

### Prompt
"We need ~512 more GPUs of capacity for the next 3 years. Make a recommendation to the CTO: buy on-prem, reserve in cloud, or hybrid."

### Reference answer outline
- **Inputs to gather:** demand curve (steady vs spiky), utilisation forecast, DC power/space availability & lead times, data gravity/licensing, security requirements, team ops capacity, hardware roadmap (Blackwell timing).
- **TCO model:** capex (64 nodes + fabric + storage expansion) amortised over 3–4 yrs + power (≈ 10 kW/node × PUE × price) + space + support + ops headcount; versus reserved cloud price × hours, plus egress, storage and data duplication. State assumptions explicitly.
- **Typical conclusion:** on-prem for the **steady base load** (cheaper at high utilisation, data stays put, security); cloud for **burst/preemptible** and early access to new generations; avoid long cloud commitments that lock in an old GPU generation.
- **Risks:** power/cooling constraints, delivery delays, under-utilisation if demand forecast is wrong → mitigate with phased purchases and cloud bridge.

### Rubric
Structured inputs · explicit TCO with assumptions · hybrid nuance · risk & phasing.

## Mock 8: Zero-drama driver & CUDA upgrade across a live fleet

> difficulty: Medium
> duration: 30 min
> focus: operations, change management
> nodes: gpu-node, gpu-health, sched-preemption, platform-sdk

### Prompt
"We need to move 250 nodes to a new NVIDIA driver + CUDA + NCCL + OFED bundle to support a new PyTorch version. Research can't stop and production pipelines run every morning. Plan it."

### Reference answer outline
- **Compatibility matrix:** driver supports both old and new CUDA user-space (forward compatibility); images rebuilt for new CUDA; old images still run on new driver → **driver first, images later**.
- **Validation:** canary pool (2–4 nodes): DCGM diags, nccl-tests, burn-in, golden training & inference benchmarks (throughput & numerical parity), production pipeline dry-run.
- **Rollout:** waves by failure domain/rack; **drain** (stop new jobs, let short ones finish, checkpoint-preempt long ones) → upgrade via immutable image reimage → validate → uncordon. Never touch the production pool during market-critical windows; production pool last, after a week of soak.
- **Rollback:** previous image kept; automated revert if health checks fail.
- **Comms:** announce schedule, SDK warnings for jobs pinned to old images, and dashboards of rollout progress.

### Rubric
Compatibility reasoning · canary + objective validation · drain/checkpoint mechanics · prod protection · rollback & comms.

## Mock 9: Linux & GPU rapid-fire

> difficulty: Medium
> duration: 20 min
> focus: fundamentals
> nodes: gpu-node, gpu-fabric, train-dataloader

### Prompt
Answer each in ≤ 60 seconds:
1. Process is "using" 70 GB of GPU memory but the model is 10 GB. Why?
2. What's the difference between MIG and MPS?
3. How do cgroups limit a container's GPUs in Kubernetes?
4. What does `nvidia-smi topo -m` tell you and why care?
5. A container OOM-kills but host has free RAM. Why?
6. What is GPUDirect RDMA?
7. Why can't you just shuffle financial time-series for cross-validation?
8. How do you find which process is hammering the shared filesystem?
9. What's NUMA and why does it matter for dataloaders?
10. Explain ring all-reduce communication cost.

### Reference answers
1. PyTorch **caching allocator** keeps freed blocks reserved; activations, optimizer state (Adam = 2× params fp32), gradients, CUDA context, cuDNN workspaces, fragmentation. Check `memory_summary()`, `max_memory_allocated` vs `reserved`.
2. **MIG**: hardware partitions with isolated memory/SMs/caches, fixed profiles. **MPS**: software sharing of one GPU context among processes; concurrent kernels, weaker isolation.
3. The NVIDIA **device plugin** advertises `nvidia.com/gpu`; kubelet allocates device IDs; the container runtime (nvidia-container-toolkit / CDI) injects only those `/dev/nvidia*` devices and libraries; device cgroup restricts access.
4. Interconnect relationships GPU↔GPU (NVLink/PIX/SYS) and GPU↔NIC/CPU affinity. It tells you placement and NIC pairing for NCCL and NUMA pinning.
5. Container **memory cgroup limit** reached (incl. page cache in some accounting, shm/`/dev/shm` for dataloaders), not host memory.
6. NIC reads/writes GPU memory directly over PCIe for RDMA, skipping host bounce buffers. Needs `nvidia-peermem` and correct PCIe topology.
7. Serial correlation & overlapping labels leak future information → use walk-forward splits with purging/embargo.
8. FS client stats per process/job (e.g., Lustre jobstats, Weka/VAST per-client analytics), `iotop`, `/proc/<pid>/io`, `strace -c` for metadata ops.
9. Non-Uniform Memory Access: CPU sockets have local memory & PCIe devices. Workers on the remote socket add latency/bandwidth cost → pin to the GPU's local NUMA node.
10. Each GPU sends & receives ≈ 2·(N−1)/N × S bytes; time ≈ that over link bandwidth + 2(N−1)·latency. Bandwidth-optimal, latency-linear in N; trees/hierarchical help at scale.

### Rubric
≥ 8/10 crisp and correct = strong. Hesitation on 1, 4, 10 signals limited hands-on GPU experience.
