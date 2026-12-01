---
company: Material Difference (via iris)
role: Machine Learning Engineer
when: 2026-12-01T11:30:00Z
interviewer: Niall O'Gorman, recruiter at iris (agency: climate & purpose-led hiring)
stage: Agency recruiter screen, 30 min
location: London, King's Cross, 4 days/week in office
salary: £100–120k + meaningful equity, visa sponsorship offered
links: JD | https://materialtalent.notion.site/Machine-Learning-Engineer-3fc3757bd024814d979be7bb2dc4808c
---

# Material Difference: ML Engineer

## The call in one minute

- **Who:** Niall from **iris**, an agency recruiter for climate and purpose-led roles. He reached out to you because of your **geospatial background**. He's on your side: he gets paid if you're hired.
- **When:** Tue 1 Dec, **11:30 GMT = 13:30 Bucharest**. 30 minutes.
- **What he needs from you:** genuine interest in the mission, 2–3 clear matches to the job description, and clean logistics (Bucharest → London, sponsorship, salary in the band, start date).
- **What you want from him:** what the client *really* cares about in this hire, the next steps and timeline, and anything about the technical interview format.

> [!WARNING]
> Niall called it a **stealth** startup. The company name appears in the JD materials, but let him decide how openly to talk about it. Don't post or share it.

## What the company does

From the job description:
- **A Cambridge University spin-out** building probabilistic, **explainable, uncertainty-aware AI for the subsurface**.
- Their models **fuse drillholes, geophysics, geochemistry and geology** into a live, probabilistic picture of the orebody (the ore deposit).
- They use **value-of-information analysis** to show *where the next drillhole adds the most*.
- Claim: mining companies build confidence in their orebody **twice as fast, with fewer drillholes**.
- Every prediction traces back to its geological inputs, so geologists can check the model's workings.
- **Why it matters:** EVs, wind turbines and the grid need copper and other critical minerals. New mines take over a decade, much of it spent drilling.
- **Backing:** $4m from climate VCs **and Rio Tinto**. **9 projects delivered**, including with major mining companies.
- **Team:** Cambridge ML and engineering PhDs, engineers from TransitionZero and Owkin, mining people who've taken mining tech from 0 to 1 before, industry advisors. The CTO is a geophysicist and ML researcher.

From Niall:
- About 1.5 years old, $4M pre-seed, **5 pilots** worldwide, launching publicly in 2027 alongside a new round.

> [!NOTE]
> Niall says 5 pilots; the JD says 9 projects delivered. Possibly pilots vs. all projects. A fair question to ask, and it shows you read both.

## The role decoded

You'd **own the production models**: between the ML researcher (new methods) and the MLOps engineer (infrastructure, compute, deployment).

| They wrote | What it really means |
|---|---|
| **Improve the models** | Understand the *statistics*: accuracy, **uncertainty calibration**, robustness on messy real data |
| **Harden the model code** | Turn research code into clean, **tested** Python/PyTorch the team trusts. Find silent bugs *before a geologist does* |
| **Make the models rip** | **Profile and optimise.** Deposits have **millions of blocks** |
| **Shape where models go** | With the CTO, decide which improvements matter to clients, and prove them with evaluations |
| No playbook, sometimes on fire | Small startup: you decide the next step yourself |

**Who they want:** mission-driven and resilient · production ML end to end · deep ML and stats (probabilistic/uncertainty counts a lot) · a clear explainer to non-ML people.

**Bonus:** graph models (PyTorch Geometric, label propagation, GNNs) or sparse linear algebra at scale · uncertainty (calibration, conformal prediction, Gaussian processes, Bayesian methods) · **geospatial / geoscience data** · research code → product · experiment tracking (W&B, MLflow).

**Their process:** 15-min intro (CEO Gabriel or Chief of Staff Liam) → 30-min culture fit → **1-hour technical: harden and debug a small model codebase, live, with the AI tools you use day to day** → a day in person in London → offer.

## Map yourself to the job description

Fill these in with **your own** examples. These are prompts, not answers. One line each is enough for today.

1. **Geospatial:** What data was it (rasters, vector, point clouds, satellite?), what problem, what scale? What did you like about it? *He reached out because of this, so expect a question.*
2. **Production ML end to end:** Which model did you take from problem to production, and who relied on it?
3. **Improved a model through the maths:** When did you find *why* a model was weak and fix that? How did you prove it?
4. **Uncertainty / probabilistic:** Any calibration, Bayesian, GP, ensemble or conformal work? If not, what's the closest thing, and how would you say it honestly?
5. **Speed:** When did you profile and speed up model code? X → Y?
6. **Explaining to non-specialists:** When did you explain a model's weaknesses to people outside ML?
7. **Mission:** When did you choose harder, mission-led work over something easier?

> [!TIP]
> For a recruiter, 2–3 strong matches said clearly beat 7 rushed ones. Choose your top 3 before the call.

## A 2-minute domain primer

Enough to sound informed. Don't lecture with it.

| Term | Plain meaning |
|---|---|
| **Orebody** | The volume of rock containing the mineral worth mining |
| **Block model** | The deposit cut into a 3D grid of blocks, each with an estimated grade (e.g. % copper). "Millions of blocks" = this grid |
| **Drillhole / assay** | Core samples drilled from the ground and lab-measured. Sparse, expensive (each hole is costly) |
| **Geophysics** | Indirect measurements from the surface or air (gravity, magnetics, electromagnetics, seismic). Dense but ambiguous |
| **Geochemistry** | Chemical composition of samples (soil, rock, assays) |
| **Kriging** | The classic geostatistics interpolation method. It's essentially **Gaussian process regression** under another name: a natural bridge to "uncertainty-aware" |
| **Value of information** | Choosing the next measurement (drillhole) that most reduces the uncertainty that matters for the decision |
| **Resource classification** | Inferred → indicated → measured: confidence levels that decide whether a mine gets funded (reporting codes like JORC, NI 43-101) |

**Why uncertainty matters here:** a confident wrong prediction about a deposit can cost a mining company a lot of money. A calibrated "we don't know yet, drill here" is the product.

## Why this company: your version

Write it in the field below this brief, in your own words. Prompts:
- What about **critical minerals / the energy transition** is personal for you?
- What about the **technical problem** (sparse expensive data, uncertainty, millions of blocks) excites you?
- How does your geospatial past connect to it?
- Why a **small, early** company now?

## Questions to ask Niall

Pick 2–3; rewrite them in your own words:
- What does the client value most in this hire: model depth, code hardening or speed?
- Why is the role open now? Is it the first dedicated ML engineer for the production models?
- How does the timeline look across the stages, and how quickly do they want to move?
- What does the live technical interview look like in practice? Which AI tools are expected?
- Sponsorship: Skilled Worker visa? Any relocation support? Flexibility on start date while relocating?
- "5 pilots" vs. "9 projects delivered": what's the difference?
- Is there flexibility on the 4 days in the office during the first months?

## Logistics for this call

- **Location:** Bucharest now, relocating to London (you already said this to Niall in writing, so keep it consistent).
- **Sponsorship:** offered by the client, so confirm briefly that you'll need it.
- **Salary:** band **£100–120k + equity**. Decide your number before the call, and anchor in the top half.
- **Notice and start date:** have your real answer ready.
- **Other processes:** "a few, at early-to-mid stages." Don't name companies.
