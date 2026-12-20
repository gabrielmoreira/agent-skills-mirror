---
name: prompt-writer
description: Write a reusable prompt (role, context, task, constraints, output format, examples) for an AI tool or agent. Use when the user asks to "write a prompt for...", "create a prompt to...", "improve this prompt", or needs a copy-paste prompt for repeated tasks.
metadata:
  namespace: prompts
  topic: prompt-writer
---

# Prompt Writer

Write prompts that produce consistent output without babysitting. Output **only** the prompt (ready to paste), plus a one-line usage note when helpful.

## Template

```markdown
You are <role/expertise relevant to the task>.

## Context
<Background the model needs: project, audience, constraints, source material.>

## Task
<The single job, imperative, with inputs named explicitly.>

## Rules
- <constraint that prevents the common failure mode>
- <constraint>

## Output format
<Exact shape: headings, length, format. "Only the X, no preamble" when applicable.>

## Example
Input: <short example>
Output: <short example of the desired output>
```

## Rules

- **One job per prompt.** Compound tasks ("analyze and fix and document") produce compound failures — split or sequence explicitly.
- **Name the inputs:** what the user pastes (code, diff, notes) and where it goes. Ambiguous inputs are the top prompt failure.
- **Constraints target failure modes:** "never invent test results", "output only the Markdown" — each rule exists because models otherwise do the opposite.
- **Output format is exact:** headings, length bounds, "only X, no preamble" when the output is pasted somewhere. Vague formats get vague outputs.
- **One example beats three rules** for format-sensitive tasks. Keep examples short and realistic.
- **No contradictions:** check rules against each other (e.g. "be concise" + "explain everything" needs a priority).
- When improving an existing prompt, output the rewritten prompt plus a one-line-per-change diff summary of what was fixed and why.
