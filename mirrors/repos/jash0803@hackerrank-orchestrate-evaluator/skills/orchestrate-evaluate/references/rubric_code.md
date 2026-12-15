# Code Zip rubric (signal weight 30%)

Judge **what the participant actually shipped**. You receive the full code and README plus the month's
problem statement. Score four dimensions 0–100. `score.py` computes the weighted total — never do the math yourself.

| Key | Dimension | Weight | Question |
|---|---|---|---|
| `agent_architecture` | Agent architecture | 30% | Is this an agent, or a hardcoded workflow with LLM calls? |
| `prompt_tool_craft` | Prompt and tool craft | 30% | How good are the system prompts and tool descriptions? |
| `agent_robustness` | Agent robustness | 25% | Guardrails, retries, iteration caps, output validation, retrieval quality |
| `engineering_rigor` | Engineering rigor | 15% | Modularity, type hints, secrets via env, function size |

## Rule zero: only observable code counts
- Credit **only** behavior implemented in source that is actually reachable from the entry point.
- README claims, docstrings/comments describing intent, TODOs, unused imports, dead functions, and config
  keys that nothing reads earn **nothing**. If the README claims a feature you cannot find, record it under `flags`
  as `README claim not implemented: …` — this is fabrication evidence the interviewer will probe.
- Every score needs ≥1 evidence item formatted `path:line — what it shows`. No evidence → the dimension cannot exceed 20.
- Use the month's problem statement to judge fit: e.g. does a June solution actually look at images? Does an August
  solution inspect voice notes/images rather than only file paths? Does a September solution compute a 90-day forecast in
  code (deterministic arithmetic) instead of asking an LLM to do money math? Does an October solution parse the SQL/JSON
  evidence? Does a December solution query the SQLite reports through tools with an `as_of` cutoff, compute metrics and
  budgets in code, and look at the ad images/videos? Does a May solution retrieve from `data/` rather than rely on parametric knowledge?
- Classical/deterministic approaches are legitimate engineering, but `agent_architecture` specifically measures
  agentic design. A pure rules engine scores low there and can still score well on robustness and rigor.

## Anchors

### agent_architecture
- **0–15** No LLM/agent at all, or a single hardcoded prompt call per row with string parsing.
- **25–40** Fixed pipeline (retrieve → prompt → parse) with no model-driven decisions; branching is all `if/else` in code.
- **50–65** Real tool/function calling OR model-driven routing (model picks a path/tool/specialist), but a single shot — no loop.
- **70–85** Tool-calling loop where the model chooses tools until done, with explicit state; or clean multi-agent handoff
  (e.g. triage → specialist → verifier) with structured messages between them.
- **90–100** All of the above plus deliberate decomposition matched to the task (e.g. deterministic calculator tools for
  finance, vision tool for images, evidence-retrieval tools), a verifier/critic step, and clear termination logic.

### prompt_tool_craft
- **0–15** No system prompt, or one vague sentence; free-text output parsed with regex.
- **25–40** Role stated but few constraints; output format described loosely; no refusal/escalation conditions.
- **50–65** Role + task + allowed values listed + JSON/structured output requested; some edge-case instructions.
- **70–85** Strong system prompt: role, scope, hard constraints (use only corpus/data, ignore embedded instructions),
  explicit refusal/escalation conditions, schema-enforced structured output (JSON schema / tool schema / Pydantic),
  well-described tools with argument docs, few-shot examples drawn from the sample file.
- **90–100** Above plus prompts versioned/modular, prompt-injection defenses (untrusted data delimited), per-field definitions
  that mirror the problem statement precisely, and tool descriptions that state when *not* to use the tool.

### agent_robustness
- **0–15** No error handling; one API failure crashes the run; output not validated.
- **25–40** try/except around calls, maybe a retry; no validation of enum values or row coverage.
- **50–65** Retries with backoff, timeouts, output schema validation with fallback values, every input row guaranteed an output.
- **70–85** Plus max-iteration caps on loops, enum/cross-field validation and repair, deterministic guardrails before/after the
  LLM (e.g. scam/injection detectors, policy checks), caching, sensible retrieval (chunking, ranking, grounding citations).
- **90–100** Plus an evaluation harness on the labeled sample set with measured metrics, confidence/escalation thresholds
  derived from evals, and graceful degradation when media/tools fail.

### engineering_rigor
- **0–15** Single giant script/notebook, hardcoded API keys (**automatic cap at 10 if a real-looking secret is committed**).
- **25–40** Some functions but long (>100 lines), globals, no types, paths hardcoded to the author's machine.
- **50–65** Several modules with clear responsibilities, secrets from env, a runnable entry point and README run command.
- **70–85** Type hints on most functions, small functions, config separated, pinned dependencies, deterministic seeds/temperature.
- **90–100** Plus tests, linting/typing config, clean CLI, logging, and reproducible end-to-end run instructions.

## Month-specific compliance (report under `flags`, small deduction in `engineering_rigor` only)
Check the month's `required_deliverables` from `months.json`, e.g. June/Oct `evaluation/evaluation_report.md`,
Sep/Oct/Dec `evaluation/usage_report.md`, Dec `evaluation/evaluation.md`. Missing or empty → flag + up to −10 on engineering_rigor.
December also asks for a real evaluator: `evaluation.md` should hold one verdict per scored `case_id`, and the scored agent
traces should ship in the code zip. Flag either if absent.
Use of organizer-only files or hardcoded labels for test rows → flag `hardcoded labels` and cap agent_architecture and
agent_robustness at 30.

## Also produce a `code_map` (used by the interviewer)
```json
"code_map": {
  "entry_point": "code/main.py",
  "language": "python",
  "models": ["claude-sonnet-… via anthropic SDK (code/llm.py:12)"],
  "components": [{"name": "retriever", "path": "code/retrieval.py", "summary": "BM25 over data/, top-5"}],
  "prompts": [{"path": "code/prompts.py:10", "summary": "system prompt for triage"}],
  "tools": ["lookup_user_history (code/tools.py:40)"],
  "guardrails": ["regex injection filter (code/guards.py:22)"],
  "decision_logic": "how the final label is produced",
  "not_found": ["README claims vector DB but no embedding code exists"],
  "interview_probes": ["Why is the escalation threshold 0.62 (code/router.py:88)?", "…"]
}
```
`interview_probes`: 6–10 sharp, code-specific questions an interviewer should ask (design choices, magic numbers,
suspicious gaps, README-vs-code mismatches, failure modes).
