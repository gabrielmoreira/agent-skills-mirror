---
name: answer-to-markdown
description: Convert the previous assistant answer (or a pasted text/code block) into clean, paste-ready Markdown — headings, lists, tables, and fenced code blocks with language tags. Use when the user asks to "convert the last answer to markdown", "format this as markdown", or wants a chat answer saved/shared as a .md document.
metadata:
  namespace: markdown
  topic: answer-to-markdown
---

# Answer to Markdown

Reformat the target text (the last assistant answer by default, or the pasted block) as a standalone Markdown document. Output **only** the Markdown — no preamble like "Here is your Markdown:".

## Conversion rules

1. **Structure:** promote the main topic to `# Title`, subtopics to `##`, details to `###`. Never skip heading levels. One `#` per document.
2. **Lists:** use `-` for bullets, `1.` for ordered steps. Nest with two-space indentation. Convert run-on enumerations in prose into lists when there are 3+ items.
3. **Tables:** when the text compares options or lists attributes, emit a GitHub-flavored table with a header row. Keep cells short; move long explanations below the table.
4. **Code:** wrap every code snippet, command, and file path in fenced blocks with the language tag (e.g. typescript, bash). Inline code for identifiers, flags, and short values.
5. **Emphasis:** `**bold**` for key terms on first use, `*italic*` sparingly. Remove chat artifacts ("Sure!", "Let me know if…", trailing offers to help).
6. **Links:** `[text](url)` for URLs; file references as `[name](/absolute/path)` when paths are known.
7. **Math:** inline `$...$`, block `$$...$$` when the source contains equations.
8. **Diagrams:** if the source describes a flow/architecture, emit a mermaid fenced block instead of prose.
9. **Fidelity:** preserve all facts, numbers, and caveats. Do not add new claims, do not drop warnings. If the source is ambiguous, keep the ambiguity — do not invent structure.
10. **Length:** the Markdown may be slightly longer than the source (headings/lists) but never padded. No filler sections.

## Output shape

```markdown
# <Title>

<lead paragraph: what this document covers, 1–2 sentences>

## <Section>

- <item>
- <item>

| Column | Column |
|---|---|
| value | value |

    <code block with language tag>
```

If the user asked for a file, write it to the requested path (default: session workspace) and confirm with the path — still show the Markdown in the reply unless they asked for file-only.
