---
name: converge
version: 1.0.0
description: 'Optional advanced ACS skill for Phased Multi-Model Convergence (PMMC). Composable onto any consequential step or PDCA phase of any ACS skill (Improve, Learn, Goal, or domain reasoning) when single-model risk justifies a diverse frontier cohort. Never required for routine work.'
argument-hint: 'The ACS step, phase, or high-stakes question to run through a frontier cohort'
---

# Converge (Phased Multi-Model Convergence)

*Reach a valid result through independent frontier reasoning, adversarial challenge, irreversible honesty about the past, and continuous learning — made visible enough that a human can responsibly own the decision.*

*Adoption-curve tier: **Optional / Advanced** (like [Probe](../probe/SKILL.md)). Never required for routine work. Compose it onto **any step or PDCA phase of any ACS skill** where a wrong single-model judgment would be costly or dangerous (e.g., `Improve` Examine/Plan before Decide, `Learn` arc & prior-learning audit, `Goal` consolidation, or high-stakes clinical/analytical reasoning).*

---

## Governing Discipline: All Three PEA Principles + Full ACS

Every model in the cohort operates under **all three Principles of Earned Autonomy** ([PRINCIPLES.md](../PRINCIPLES.md)) and the **full ACS loop (`Intent → Improve → Record → Learn`)**:

1. **Operator's Intent:** Every model receives the operator's goal and the same frozen evidence packet — never a checklist.
2. **Observable Autonomy:** Every turn, thought, attack, defense, and `[!REVERSAL]` is written append-only as it happens. Nothing in the past can be edited, hidden, or denied.
3. **Convergence Is Silence:** Diverse, independent frontier-only model families challenge each other without anchoring, preserve real disagreement instead of averaging it away, report **Inconclusive** when evidence cannot decide, and declare **Bounded Silence** only when a tested bar yields nothing actionable.
4. **ACS `Learn`:** Reversals, defeated claims, and blind spots feed `Learn` (including challenging prior learnings in `learning.md`) so past mistakes prevent future ones without rewriting history.

**Apply [Intent](../intent/SKILL.md) before launching a cohort.** If Intent is not installed, stop and say so: ACS is installed as a suite.

**Memory (ACM §4).** Resolve the active scope, read the governing chain, use memory safely and read a goal's bounded current section exactly as [Record defines them](../record/SKILL.md#where-memory-lives). ACS is installed as a suite: if Record is not installed, stop and say so instead of reading or writing memory without it.

---

## Hard Invariants (Fail-Closed)

1. **Frontier-Only Cohort:** Only verified high-capability frontier models across **2+ distinct model families** may participate in step-level PMMC; **3+ distinct frontier families** in fresh sessions over an unchanged artifact are required for a Principle 3 *Convergence Is Silence* lease. Weak/cheap models are rejected fail-closed; repeated runs by one family do not count as independent convergence. When a host provides only one frontier family (below quorum), **fail closed on cohort convergence**: either pause for the operator or fall back to single-model execution with explicit visible degradation (`Cohort status: single-model learning — not cohort-converged`), never claiming multi-model convergence.
2. **Frozen Packet:** Hash the exact input facts (`SHA-256`) before Phase 1 so every family reasons over identical evidence. Missing evidence stays explicit.
3. **Immutable Readable Trail:** Every turn records exact model identity, phase, role, thoughts, message, citations, and ACS markers (`[!DECISION]`, `[!REALIZATION]`, `[!REVERSAL]`).
4. **Honest Spread:** Preserve persistent cross-family disagreement visibly; never average disagreement into false certainty.

---

## The Five Phases

```text
0. Freeze    — Lock exact facts (SHA-256) + operator intent for this step/phase.
1. Discover  — Frontier families reason blindly in parallel (no cross-visibility; Intent + Improve + Record).
2. Stress    — Cross-family adversarial debate: Devil's Advocate attacks; Proposers defend, revise, or record [!REVERSAL].
3. Converge  — Rank surviving outputs ("Most Likely" / highest priority first), preserve disagreement spread (or report Inconclusive when evidence cannot decide), or declare Bounded Silence when the tested bar finds nothing actionable.
4. Decide &  — Human reviews the clean ranked result, inspects the readable multi-AI chat trail on demand, owns the gate;
   Learn       ACS Learn updates active learning (challenging prior learnings when warranted) without altering past records. When Converge was invoked by Learn itself, finalize that Learn run directly with the cohort result instead of re-dispatching Learn.
```

---

## Composing With Any ACS Skill

- **With `Improve` (per PDCA phase):** Run `Converge` on *Examine* before *Decide*, on *Decide* before *Act*, or on *Reflect/Verify* before declaring *Silence* — so the cohort converges at each critical gate before moving to the next.
- **With `Learn`:** Run `Converge` on arc-reads and Step 4c prior-learning audits so a single model cannot cement a context-starved learning.
- **With `Goal` or Domain Work:** Present a calm, priority-sorted result on the main surface and keep the full multi-AI chat conversation (including model thoughts, attacks, and reversals) one click away whenever the human investigates the trail.
