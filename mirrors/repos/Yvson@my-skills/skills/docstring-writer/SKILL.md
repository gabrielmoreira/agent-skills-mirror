---
name: docstring-writer
description: Write docstrings/JSDoc/XML docs for functions, classes, or modules (summary, params, returns, raises, examples) matching the language convention. Use when the user asks to "add docstrings", "document this function", "JSDoc for...", or public APIs need documentation comments.
metadata:
  namespace: docs
  topic: docstring-writer
---

# Docstring Writer

Documentation comments in the language's native convention (JSDoc, docstring, XML doc, godoc…). Output **only** the docstring(s) attached to their signatures.

## Format (adapt per language)

```text
<summary: one sentence, what it does>

@param <name> <type> — <meaning, constraints, defaults>
@returns <type> — <what it represents>
@throws <error> — <when>
@example <short realistic usage>
```

## Rules

- **Match the repo convention:** read neighboring docstrings first (style, tags, density). Never impose a foreign format (JSDoc in a Python repo, XML docs in Go).
- **Summary is the contract:** one sentence a caller can rely on without reading the body. Details go in param/return notes.
- **Params document constraints**, not just types: units, ranges, nullability, defaults, side effects. Types alone belong in the signature.
- **Raises/throws listed with triggers** — callers handle what docs promise. No invented exceptions.
- **Examples are real and minimal:** one short usage that compiles/runs conceptually. No filler examples with fake data presented as real.
- **Document public APIs thoroughly; private helpers lightly** (summary + non-obvious params). Don't docstring every getter into noise.
- Ground everything in the actual signature/body. `<TODO>` placeholders for unknowns. Keep docstrings shorter than the function they describe, usually.
