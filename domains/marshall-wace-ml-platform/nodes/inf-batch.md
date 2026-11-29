# Batch Scoring

Runs models over the full universe on a schedule (e.g. after data lands overnight, before the open).

## Design
- Triggered by the [Workflow Orchestrator](node:workflow-orchestrator) on **data-ready events**, not wall-clock alone.
- Runs in a **reserved, non-preemptible** pool; capacity sized for worst-case + retry.
- Idempotent outputs keyed by (model version, as-of date); atomic publish (write then swap pointer).
- **Deadline monitoring**: predicted completion vs deadline; escalate early.
- Fallback: if a model fails, publish last-good forecast with a stale flag.

> [!INTERVIEW]
> "The pre-open scoring job failed at 05:40 and the deadline is 06:30. Walk me through it." → Runbook: auto-retry on a different node; if data issue, fall back to last-good with flag and notify PMs; postmortem with fix for detection earlier (data validation gates at 04:00).
