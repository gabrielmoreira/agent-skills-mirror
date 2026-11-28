---
name: neuromancer-assure-ai
description: Use to plan or review evaluation for a product AI feature or agent. Link quality, failure handling, and applicable authority controls to versioned scenarios, acceptance thresholds, and release evidence.
---
# neuromancer-assure-ai

Read [the doctrine](references/doctrine.md) before acting. Use the existing evaluation harness and evidence record, or start with [the evaluation record](references/evaluation-record.md).

1. Load the feature criteria, intended users and inputs, approved constraints, and any applicable agency envelope. Identify the model behavior and downstream decisions or effects that the evaluation must support.
2. Map scenarios to acceptance criteria or invariant IDs. Cover representative quality, relevant edge cases, and failure and fallback behavior. For delegated authority, verify supported actions, denied actions, required approvals, escalation, and tool failure. Use synthetic or authorized fixtures and isolated tool substitutes when testing effects. For variable behavior, record the sample scope, repetitions where useful, and the threshold's governing source, revision, and approval where required. Results against proposed thresholds remain provisional for gate decisions.
3. Record the feature revision, evaluated model and configuration, applicable prompt, data or retrieval snapshot, policy, tool and permission versions, and fixture version. Run authorized checks using the existing harness. Report thresholds, actual results, and coverage gaps, including when provider or data versions limit reproducibility. Distinguish release evidence from a proposed evaluation plan.
4. Compare the evaluated configuration with the intended target and, where deployed, relevant observations of effective runtime configuration. Cite each runtime source and observation time, including for permissions and policies managed outside the repository. Record confirmed mismatches and unverified observations. Route live mismatches to the accountable operator and share failed, missing, or stale required evidence with `neuromancer-review`. Identify the affected evaluations to rerun before relying on their results.
