---
name: formal-mapping
description: Translates abstract quantitative formulas, mathematical concepts, and Specification Manifests into unambiguous computational structures, data types, preconditions, public interfaces, and verification obligations. Use when translating theoretical models into algorithm designs.
license: Apache-2.0
user-invocable: false
---

# Formal Mapping & Computational Discretization Skill

## Resources
- Mapping Document JSON Schema: [mapping_schema.json](./mapping_schema.json)

## Procedure (`manifest.json` $\rightarrow$ `mapping.json`)
1. **Public Interface (`public_interface`):** Consume `<hydrated_artifact name="manifest.json">` directly from `<subagent_context>` when present (call `view` only if unhydrated or revising), and define `target_module` (ending in `.py`) plus typed `entrypoints` honoring caller-mandated names, parameter counts, and variadic `*args` / `**kwargs` (`var_positional` / `var_keyword`).
2. **Types & Design-by-Contract Preconditions:**
   - Include every `manifest.json` variable (`role: input | parameter`) verbatim in `type_mappings[*].symbol` (mapping each mathematical symbol such as `\Delta t`, `q_i^n`, or `g_{\lambda}` to its computational type while keeping Python parameter names in `entrypoints[*].parameters` idiomatic, e.g. `dt`, `windows`), preserve dimensional `unit` tags, and never collapse standalone parameters into an opaque unparameterized `dict`, `Dict[str, Any]`, or bare `list`/`tuple` (use explicit typed parameters or parameterized generics such as `NDArray[np.float64]`, `list[NDArray[np.float64]]`, `tuple[int, int]`). Ensure cross-entrypoint `formal_predicate` calls compose with matching parameter/return types (`mypy`-checked).
   - Populate `precondition_assertions` strictly with **executable Python boolean expressions** (`ast.parse(..., mode="eval")`, e.g. `"isinstance(n, int) and n >= 1"` — NEVER English prose or LaTeX/math symbols) covering structural $O(1)$/$O(N)$ shape, finiteness, discrete framing, caller-stated bounds, and genuine domain singularities (allow `[]` when total over typed inputs). Record theoretical convergence/spectral sufficiency hypotheses in `assumptions` rather than narrowing caller domains or adding $O(N^3)$ entry assertions.
3. **4-Predicate Obligations (`verification_obligations`):**
   - Cover every `SPEC-k` across `anchor` (16–17 digit `float64` or 7–8 digit `float32` RFC 8259 primitives matching `verification_contract.precision`), `reference_model`, `relational_law`, and `postcondition` using `np.allclose(..., rtol=rtol, atol=atol)` or `math.isclose` (scaling `atol` by signal norm on coupled array transforms so zero bins do not annihilate `rtol`) and coupled multi-parameter expressions.
   - Prefer gauge-invariant, backward-stable numerical residuals (e.g. eigenpair residual $\|M v - \lambda v\|_2 \le \text{tol} \cdot \max(1, \|M\|_F)\|v\|_2$, trace/Schur spectrum invariants, or subspace projectors rather than raw $\det(M - \lambda I) = 0$ or unaligned raw basis-vector comparisons across independent solver calls) and honor `manifest.json` `(numeric_domain, precision)` (`"real"` + `"float64"` default keeps signatures `NDArray[np.float64]` and records real-spectrum conditions in `assumptions`; `"real_via_complex"` keeps signal I/O real while permitting complex spectral ports/ops; `"precision": "float32"` maps to `NDArray[np.float32]` / `NDArray[np.complex64]`).
   - **In-Place Mutating Entrypoints (`return_type: "None"`) & IEEE-754 Zero-Target Scaling:** When an entrypoint mutates an `NDArray`/`list` parameter `x` in place (`return_type: "None"`), formulate postconditions/relational laws against a pre-call copy `x_orig` (`lambda x_orig, x_mut, ...`, noting in `assumptions` that `x_orig = x.copy()` is captured before invocation) rather than omitting state-transition checks. Avoid comparing cancellation expressions against `0.0` with sub-ULP `atol < 1e-12` (`rtol * |0.0| == 0`); compare two-sided `np.allclose(LHS, RHS, rtol=..., atol=...)` (with `rtol >= 1e-12`) or scale `atol` by input norm.
4. **Persistence:** Author `mapping.json` once via `create`; apply revisions via scoped `edit` or `code_patch.py replace-json`.
