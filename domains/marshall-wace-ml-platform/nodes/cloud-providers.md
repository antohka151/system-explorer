# Public Cloud GPU

Hyperscalers (AWS, GCP, Azure) and GPU "neoclouds" offering on-demand, reserved or spot GPU capacity.

## When it makes sense for a hedge fund
| Use | Why |
|---|---|
| **Burst** for preemptible sweeps when on-prem queues spike | Elasticity without buying peak capacity |
| **New hardware evaluation** before a purchase decision | Try next-gen GPUs on real workloads |
| **Large one-off training** (e.g., LLM fine-tuning) | Avoid long-term capex for occasional peaks |
| DR / business continuity | Secondary region for critical pipelines |

## When it doesn't
- Steady-state, high-utilisation training: owned hardware often wins on 3-year TCO at > ~60–70% utilisation.
- Data gravity: moving PBs of licensed data out may be prohibited (vendor licences) or slow and costly (egress).
- IP sensitivity: some data/models never leave the firm's perimeter.

## Design pattern
Single submission API ([Platform SDK](node:platform-sdk)); scheduler decides placement. Cloud gets only **preemptible, data-portable** workloads with encrypted, minimal data subsets. Kueue's **MultiKueue** or Slurm federation-style patterns, or a custom dispatcher.

> [!INTERVIEW]
> Have a TCO back-of-envelope ready: an 8×H100 node at roughly $250–350k capex, plus power/cooling/DC/ops, amortised over 3–4 years, vs on-demand cloud pricing per GPU-hour (varies widely, $2–10+). Break-even is typically at moderate-to-high sustained utilisation. **State your assumptions out loud.**
