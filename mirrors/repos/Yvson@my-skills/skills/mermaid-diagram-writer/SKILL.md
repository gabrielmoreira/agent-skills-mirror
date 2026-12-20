---
name: mermaid-diagram-writer
description: Create Mermaid diagrams (flowchart, sequence, ER, state, class) from a description or code. Use when the user asks for a "mermaid diagram", "draw the flow", "sequence diagram for...", or docs need a visual.
metadata:
  namespace: diagrams
  topic: mermaid-diagram-writer
---

# Mermaid Diagram Writer

Pick the diagram type that matches the question, keep it readable at a glance. Output **only** the fenced mermaid block (plus a one-line caption when asked).

## Type guide

| Question | Type |
|---|---|
| Steps/decisions/branches | `flowchart` |
| Who calls whom, in order | `sequenceDiagram` |
| Tables and relations | `erDiagram` |
| States and transitions | `stateDiagram-v2` |
| Classes/types and relations | `classDiagram` |

## Rules

- **One diagram, one story.** If it needs two diagrams, emit two blocks with one-line captions. A 40-node flowchart explains nothing.
- **Short labels:** node text ≤ ~6 words; details go in the surrounding prose, not inside boxes. Quote labels with special characters (`["label (x)"]`).
- **Valid syntax only:** use constructs the target renderer supports (GitHub-flavored Mermaid). Avoid exotic features without noting the requirement.
- **Direction explicit:** `flowchart TD` (top-down) for processes, `LR` for pipelines; sequence participants in call order.
- **Ground in the source:** components, endpoints, tables, and states must exist in the described system/code — `<TODO>` placeholders for unknowns, never invented boxes presented as real.
- **No styling sprawl:** default theme; `classDef` only when grouping genuinely helps.
- Verify mentally that every edge connects declared nodes and every participant is declared.
