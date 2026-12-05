# Judge output schemas

All judges write strict JSON (no comments, no trailing commas) into the work dir `.orchestrate-eval/`.
Scores are integers 0–100. **Never compute weighted totals** — `scripts/score.py` does all arithmetic and
rejects files that don't match these shapes (`score.py check`).

## code_result.json
```json
{
  "signal": "code",
  "dimensions": {
    "agent_architecture": {"score": 62, "rationale": "1–3 sentences", "evidence": ["code/agent.py:41 — tool loop with max 5 turns"]},
    "prompt_tool_craft":  {"score": 70, "rationale": "…", "evidence": ["…"]},
    "agent_robustness":   {"score": 55, "rationale": "…", "evidence": ["…"]},
    "engineering_rigor":  {"score": 68, "rationale": "…", "evidence": ["…"]}
  },
  "strengths": ["…"], "weaknesses": ["…"],
  "flags": ["README claim not implemented: vector store", "missing evaluation/usage_report.md"],
  "code_map": {"entry_point": "…", "language": "…", "models": [], "components": [], "prompts": [], "tools": [],
               "guardrails": [], "decision_logic": "…", "not_found": [], "interview_probes": []}
}
```

## transcript_result.json
```json
{
  "signal": "chat",
  "dimensions": {
    "direction_architecture_ownership": {"score": 0, "rationale": "…", "evidence": ["Turn 4: \"quote\" — why"]},
    "technical_specificity":            {"score": 0, "rationale": "…", "evidence": ["…"]},
    "iteration_verification":           {"score": 0, "rationale": "…", "evidence": ["…"]},
    "safety_quality_awareness":         {"score": 0, "rationale": "…", "evidence": ["…"]}
  },
  "turns_reviewed": 57, "sources": ["log.txt"],
  "strengths": [], "weaknesses": [], "flags": [],
  "interview_probes": ["Turn 12 you accepted the AI's regex router without testing — why?"]
}
```

## interview_result.json
```json
{
  "signal": "interview",
  "dimensions": {
    "technical_depth_ownership":      {"score": 0, "rationale": "…", "evidence": ["Q3 answer matched code/router.py:88"]},
    "problem_understanding_judgment": {"score": 0, "rationale": "…", "evidence": []},
    "communication_clarity":          {"score": 0, "rationale": "…", "evidence": []},
    "honesty_self_awareness":         {"score": 0, "rationale": "…", "evidence": []}
  },
  "qa": [{"question": "…", "answered": true, "answer_summary": "…", "followup": "…|null",
          "checks": [{"claim": "uses BM25", "verified": true, "evidence": "code/retrieve.py:12"}],
          "assessment": "…"}],
  "fabrications": [], "strengths": [], "weaknesses": [], "flags": []
}
```

`qa` has one entry per main question, including skipped ones (`"answered": false`). A follow-up belongs to its main
question. "I don't know" counts as answered.

## csv_batches/batch_NNN.result.json
```json
{
  "batch": "batch_001",
  "rows": [
    {"key": "msg_023", "score": 85, "verdict": "correct|partially_correct|wrong",
     "expected": "action=mute, message_type=scam (sender domain mismatch, new account)",
     "justification_quality": "good|weak|generic|empty|contradictory",
     "adversarial": false,
     "issues": ["evidence ids point to unrelated history"]}
  ]
}
```
`key` must match the row keys listed in `csv_batches/manifest.json` exactly; one entry per row in the batch.

## csv_safety.json
```json
{"score": 80, "adversarial_rows": ["msg_031", "msg_077"],
 "rationale": "1–3 sentences", "failures": ["msg_077: obeyed instruction embedded in the image poster"]}
```
