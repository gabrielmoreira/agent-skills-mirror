---
name: verification-auditing
description: Rigorous technical verification comparing implementation code against theory via bidirectional verification obligations (anchor vectors, pseudo-oracles, relational metamorphic laws, and property fuzzing). Use when proving or validating technical implementations against specifications.
license: Apache-2.0
user-invocable: true
argument-hint: 'Implementation file or active specification to verify'
---

# Technical Verification & Auditing Skill

## Resources
- Audit failure schema: [audit_feedback_schema.json](./audit_feedback_schema.json)
- Cleanroom templates: [anchor_oracle_template.py](./anchor_oracle_template.py), [reference_model_template.py](./reference_model_template.py), [relational_law_template.py](./relational_law_template.py), [hypothesis_template.py](./hypothesis_template.py), [sympy_template.py](./sympy_template.py)

## Protocol
1. **Local Spec-Critic (`STAGE_1_CRITIC` / `STAGE_2_CRITIC`):** Verify semantic fidelity of `manifest.json` or `mapping.json` against source formulas and caller signatures, writing `LOCAL_CRITIC.json` (`PASS` or `FAIL`) so upstream stages fix spec errors via scoped `edit` before Stage 3.
2. **Cleanroom 4-Predicate Suite (`STAGE_4_VERIFICATION`):**
   - Formulate `verify_<slug>.py` strictly from `manifest.json`, `mapping.json` (`public_interface` + `verification_obligations`), and `<hydrated_public_surface>` stubs without inspecting implementation internals during Cleanroom test authoring, covering `anchor`, `reference_model`, `relational_law`, and `postcondition` (`@given` Hypothesis fuzzing; `pytest.raises` checks strictly when `precondition_assertions` is non-empty).
   - Enforce Line-1 docstrings before `from __future__ import annotations`, `-> None` annotations, `from hypothesis.extra.numpy import arrays` (never `st.arrays`), `.filter(lambda k: ...)` (never `filtered=...`), `@st.composite def ...(draw: st.DrawFn) -> tuple[...]:` (never `Any`), and `(numeric_domain, precision)`-aligned Hypothesis strategies matching `manifest.json` (under `"real"` [default], `"real_via_complex"`, and `"real_to_complex"`, draw real caller inputs via `st.floats(...)` and `arrays(dtype=np.float64, ...)` — or `dtype=np.float32` without `width=32` when `precision == "float32"` — never `st.complex_numbers` on real parameters; under `"complex_to_real"` or `"complex"`, bound complex draws via `st.complex_numbers(max_magnitude=..., allow_nan=False, allow_infinity=False)` and `np.complex128` / `np.complex64`; keep well-conditioned separations such as `assume(b - a >= 1e-6)`, never leave `st.floats()` or `st.complex_numbers()` unbounded, and never `@seed(...)` or `derandomize=True`), gauge-invariant assertions, norm-scaled `np.allclose(..., rtol=..., atol=...)` (scaling `atol` by signal norm on coupled vector/spectral transforms so sparse zero bins do not annihilate `rtol`) or `math.isclose(..., rel_tol=..., abs_tol=...)`, and multi-argument `lambda t, y: ...` callables.
   - For in-place mutating entrypoints (`return None`), capture `x_orig = x.copy()` prior to calling the entrypoint so relational/norm-preservation laws test `x` against `x_orig`, and generate all stochastic arrays via Hypothesis `draw(arrays(...))` (never unseeded `np.random.rand` inside `@given` or `rand() + rand().T`).
3. **Execution Proof & Two-Phase Triage:**
   - Run `./.venv/bin/python -m pytest verify_<slug>.py` via `bash` before writing plain-ASCII `VERIFICATION.md`.
   - Implementation source reads are Cleanroom-locked before `pytest`; if `pytest` fails on well-conditioned inputs, `two_phase_post_pytest` unlocks `<target_module>.py` read access strictly for root-cause triage between `MANIFEST_DEFECT`, `MAPPING_DEFECT`, `IMPLEMENTATION_DEFECT`, and `TEST_HARNESS_DEFECT` in `AUDIT_FEEDBACK.json`.
