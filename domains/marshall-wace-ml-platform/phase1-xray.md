# Phase 1 — X-Ray: Marshall Wace × ML Platform (GPU)

Structured picture of the business, the org and what the job really is. Read this before touching the architecture: platform engineers who get the business context answer design questions much better.

> [!WARNING]
> Company facts here come from public sources and may be out of date. Re-check figures (AUM, headcount, offices) on the firm's site and recent press before the interview. Anything about internal systems is a **hypothesis**, so frame it as "I'd expect…" or "how do you…?", never "you use…".

## TL;DR: the 60-second brief

- **Who:** Marshall Wace (MW), London-headquartered hedge fund founded in **1997** by **Paul Marshall** and **Ian Wace**. One of Europe's largest hedge funds, with assets reported in the **tens of billions of USD**.
- **What:** Mainly **equity long/short**, mixing **fundamental** stock picking, **systematic/quantitative** strategies, and **alpha capture**. MW's **TOPS** system, launched in the early 2000s, pioneered collecting trade ideas from sell-side contributors at scale.
- **Why ML/GPUs:** Models are being trained on larger and messier inputs (text, alternative data, high-frequency features, large cross-sectional panels). Alpha decays, so **research iteration speed is the product**. The GPU platform is how researchers turn ideas into tested signals faster than competitors.
- **The role:** Build and run the shared **GPU compute + ML tooling** that quant researchers use: scheduling, cluster reliability, distributed training, data access throughput, environments and observability. Your customers are researchers. Your output is their *time-to-validated-signal*.
- **What wins the interview:** Deep systems fundamentals (Linux, K8s and/or Slurm, networking, storage), real GPU operational know-how (NCCL, DCGM, XIDs, MIG), and showing you understand that **correctness (point-in-time data, reproducibility) matters more than raw speed** in finance.

## The firm: what Marshall Wace is

| Dimension | What to know |
|---|---|
| Founded | 1997, London, by Paul Marshall & Ian Wace |
| Business | Alternative asset manager. Hedge funds (long/short equity heavy) plus long-only/UCITS-style products |
| Signature edge | **TOPS** (Trade Optimised Portfolio System): alpha capture from external contributors, scored and aggregated systematically |
| Style mix | Fundamental, systematic/quant, and hybrid ("quantamental") strategies |
| Ownership note | KKR took a **minority stake** in 2015 (public reporting) |
| Footprint | London HQ plus offices in other financial centres (check the current list: NY, Asia hubs) |
| Culture signals | Data-driven, competitive, high bar, fast decisions. Heavy, long-running investment in technology & data |

> [!TIP]
> The detail that tells the interviewer you did your homework is **alpha capture**. TOPS-style data is a proprietary **labelled dataset**: thousands of ideas, each with a contributor, timestamp, direction and a realised outcome. That makes it ideal ML fuel and a reason the firm has a strong data/ML culture. Mention it once and naturally, then move on.

## How the money is made

1. **Investors** (pensions, endowments, sovereign funds, funds of funds) allocate capital.
2. The firm earns **management fees** (on AUM) and **performance fees** (on profits above hurdles/high-water marks).
3. Profits come from **alpha**: returns not explained by the market or common factors. Long/short books try to be close to **market neutral**, so the PnL reflects stock selection rather than market direction.
4. **Capacity and costs** limit alpha. Bigger books cause more market impact, so execution quality (TCA) and turnover control matter as much as raw prediction.

**What this means for a platform engineer:**

- A 1% Sharpe improvement on a multi-billion book is worth far more than a GPU cluster. The business will spend on compute, but it expects **utilisation and outcomes**.
- **Wrong data costs more than slow data.** A lookahead bug that makes a backtest look good can lose real capital when traded.
- Research has a **bursty, deadline-free but competitive** load profile: many experiments, mostly failures, occasional big sweeps.

## Why ML & GPUs matter here

| Workload | Typical shape | GPU relevance |
|---|---|---|
| Cross-sectional return prediction (thousands of stocks × years × features) | Tabular/panel, GBDTs and NNs, huge hyperparameter sweeps | High job count, small-to-medium jobs; **throughput & scheduling** matter more than single-job scale |
| Time-series / sequence models on market microstructure | Large tick datasets, sequence models | Data loading throughput, long training runs |
| NLP on text: news, filings, transcripts, broker research, alpha-capture idea text | Transformers, embeddings, fine-tuning open LLMs, RAG | **Big multi-GPU / multi-node** jobs, inference at scale |
| Alternative data (satellite, web, card spend) | ETL heavy, some vision | Mixed CPU/GPU pipelines |
| Backtests & simulation | Embarrassingly parallel over dates/params | CPU-heavy historically; GPU dataframes and vectorised sims increasingly used |

> [!IMPORTANT]
> **Alpha decay drives everything.** A signal found 3 months late may already be crowded. The platform's real KPI is **idea → validated signal latency**, so queue wait, environment friction and data-access speed are business metrics.

## The org: who's who

| Group | What they do | What they want from the ML platform |
|---|---|---|
| **Portfolio Managers (PMs)** | Own books & capital allocation; fundamental or systematic | Reliable signals; don't care how, care that it's right & on time |
| **Quant Researchers (QRs)** | Find signals, build models, run backtests | GPUs *now*, painless envs, fast data, reproducibility, no YAML |
| **Quant Developers** | Productionise research, build libraries | Stable APIs, CI, clean path from notebook to production |
| **Data Engineering** | Ingest vendor and alt data, PIT history, security master | Compute for heavy ETL; clear contracts on data access |
| **ML Platform (your team)** | GPU clusters, scheduling, training/inference tooling, MLOps | Happy researchers, high utilisation, few pages at 3am |
| **Infra / SRE / Networking / Storage** | Data centres, network, storage, security | Platform that respects their standards, change control, capacity plans |
| **Risk, Execution, Ops, Compliance** | Risk models, trading, regulatory obligations | Auditability, model governance, segregation of duties |

**Power dynamic to understand:** researchers and PMs generate the revenue. Platform teams succeed by being a **force multiplier**, not a gatekeeper. "Paved road, not tollbooth."

## The role decoded: ML Platform Engineer (GPU)

**Most likely day-to-day:**

- Run and evolve **GPU clusters** (on-prem HGX-class nodes, possibly with cloud burst): provisioning, driver/CUDA/firmware lifecycle, health checks, RMAs.
- Own **scheduling**: quotas, fair-share, priorities, preemption, gang scheduling. Probably Kubernetes (with Kueue/Volcano/Run:ai-style layers) and/or Slurm.
- Make **distributed training** easy and robust: launchers, NCCL tuning, checkpointing, elastic retries, base images.
- Remove **data bottlenecks**: parallel FS, caching, data-loader performance, GPUDirect.
- Build **observability & FinOps**: GPU utilisation, MFU, queue time, cost chargeback per team.
- Support **researchers** directly: debug "my job hangs", "OOM", "why is it slow", "why am I pending".

**Hypothetical 30/60/90:**

| Horizon | Outcome |
|---|---|
| 30 days | Understand cluster topology, scheduler config, on-call; fix a few visible papercuts |
| 60 days | Ship one measurable improvement (e.g. queue-wait p95 ↓, automated node health remediation) |
| 90 days | Own a roadmap area (e.g. checkpoint/preemption story, multi-tenant inference, cost dashboards) |

> [!INTERVIEW]
> Expect "Tell me about a time a GPU job/cluster misbehaved and how you found the root cause." Have **two** war stories ready: one hardware/fabric (XID, NCCL hang, IB link flaps), one software/scheduling (deadlock from partial gang admission, OOM from fragmentation, noisy neighbour on shared storage).

## Reality check: constraints unique to a hedge fund

1. **IP secrecy is extreme.** Models and signals *are* the business. Expect strong isolation, egress controls, no casual SaaS, mirrored package repos, careful handling of open model weights, and audit trails.
2. **On-prem bias for core compute.** Steady utilisation, data gravity, security and cost usually favour owned GPUs. Cloud is used for burst/specialised capacity. Be ready to argue both sides with numbers.
3. **Correctness > throughput.** Point-in-time data, deterministic pipelines, dataset/version pinning, reproducible environments. "We can re-create exactly what produced that signal on that date" is a regulatory and risk requirement, not a nice-to-have.
4. **Regulated environment.** FCA (UK) and other regulators expect model governance, change control, record-keeping. Platform must support approvals & lineage without slowing research.
5. **Many small jobs + a few huge ones.** Scheduling must handle thousands of short sweep jobs *and* multi-node LLM fine-tunes, without either starving the other.
6. **Market-hours sensitivity.** Inference that feeds trading has hard deadlines (pre-open, intraday). Research can be preempted; production signal generation cannot.
7. **Expensive people.** A blocked senior QR costs more per hour than a GPU. Optimise for *researcher time* first and *GPU time* second, but measure both.

## Platform KPIs that actually matter

| KPI | Why | Target-ish shape |
|---|---|---|
| **Queue wait (p50/p95)** by priority class | Research velocity | Interactive: seconds–minutes; batch p95: < 1h at normal load |
| **GPU allocation rate** | Are we leaving paid hardware idle? | > 85–90% allocated during working hours |
| **GPU *useful* utilisation / MFU** | Allocated ≠ busy ≠ efficient | Surface per job; nudge owners of < 30% util jobs |
| **Goodput** | Fraction of GPU-hours that produce progress kept (minus failures, lost work since last checkpoint) | > 90% for large jobs |
| **Job success rate / MTBF per node** | Reliability | Track infra-caused vs user-caused failures separately |
| **Time-to-first-GPU** for a new researcher | Onboarding friction | < 1 day |
| **Cost per GPU-hour & per team** | FinOps, capacity planning | Chargeback/showback dashboards |
| **Signal pipeline SLA** | Production trust | 100% on-time pre-open runs |

## Likely tech landscape

> [!NOTE]
> These are **reasonable assumptions** for a top-tier quant fund in 2025–26, not confirmed facts. Use them to prepare breadth and turn them into questions.

- **Compute:** NVIDIA HGX (A100 → H100/H200, possibly evaluating Blackwell), InfiniBand or RoCE fabric, high-memory CPU nodes for backtests/ETL.
- **Orchestration:** Kubernetes (with GPU Operator, Kueue/Volcano or a commercial scheduler) and/or Slurm, often both: Slurm for big training, K8s for services and notebooks.
- **Languages:** Python everywhere (NumPy, pandas/Polars, PyTorch, JAX, LightGBM/XGBoost), C++ for performance, q/KDB+ for tick data, Go for infra tooling.
- **Storage:** parallel file systems (Weka, VAST, Lustre, GPFS), object storage (on-prem S3-compatible), Parquet/Arrow, table formats (Iceberg/Delta).
- **MLOps:** MLflow or W&B, Airflow/Argo/Flyte/Prefect, internal SDKs, container registries with scanning.
- **Observability:** Prometheus, Grafana, DCGM exporter, Loki/ELK, PagerDuty-style on-call.
- **IaC/Config:** Terraform, Ansible, Helm, ArgoCD/GitOps, Packer for images.

## The interview loop: what they will probe

| Round (typical) | What they're testing | How to win |
|---|---|---|
| Recruiter / HM screen | Motivation, relevance, communication | Crisp story: "I make researchers faster on GPUs, and here's proof" |
| Coding (Python, maybe Go/C++) | Practical engineering, not leetcode-hard | Clean code, tests, complexity, concurrency basics |
| Linux / systems deep dive | Processes, memory, cgroups, networking, filesystems, perf debugging | Go 2 levels deeper than expected. Use `strace`, `perf`, `nvidia-smi`, `dcgmi`, `ibstat` naturally |
| GPU / distributed training | NCCL, collectives, FSDP vs DDP, OOM, MFU, data loading | Numbers + failure modes + debugging workflow |
| System design | Design a GPU scheduler / training platform / feature store / inference service | Requirements → constraints → design → failure modes → trade-offs → metrics |
| Behavioural / culture | Ownership, pace, handling pressure, working with demanding users | STAR stories with measurable outcomes |

## Questions to ask them

1. "What's the split between Kubernetes and Slurm for GPU workloads today, and where do you want it in a year?"
2. "How do you handle fairness between big multi-node training and thousands of small sweep jobs? Is there preemption today?"
3. "What's your current biggest source of lost GPU-hours: hardware failures, idle allocations, or data-loading stalls?"
4. "How do researchers get from notebook to a scheduled production signal? Where does it hurt?"
5. "How is point-in-time correctness enforced in the training data path: platform-level or researcher discipline?"
6. "How do you think about on-prem vs cloud for the next GPU generation?"
7. "What does success look like for this hire at 6 months?"

## Talk like an insider (and avoid the traps)

**Do:**
- Quantify: "p95 queue wait went from 3h to 25m", "MFU from 28% to 46%", "recovered ~12% goodput with async checkpoints".
- Tie infra choices to **researcher velocity** and **correctness**.
- Show **operational empathy**: drains, maintenance windows, change control during market hours.

**Don't:**
- Claim knowledge of MW internals. Ask instead.
- Over-index on fashionable tools. "We'd use Kubernetes" isn't an answer; "Kueue with cohorts + topology-aware scheduling because…" is.
- Ignore cost. A GPU fleet is a large capex line; utilisation is scrutinised.
- Treat finance data like web data. Saying "just shuffle randomly for CV" is a red flag (use walk-forward with purging).
