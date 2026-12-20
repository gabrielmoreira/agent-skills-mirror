---
name: linux-text-processing
description: Process text with grep/sed/awk/cut/sort/uniq/jq pipelines (filter, transform, aggregate, JSON handling) with exact commands. Use when the user asks "extract column X", "count occurrences", "parse this JSON", or needs a text pipeline.
metadata:
  namespace: linux
  topic: text-processing
---

# Linux Text Processing

Small composable tools over clever one-liners: prefer `rg`/`jq`/`awk` with clear stages. Output **only** the Markdown with exact pipeline commands.

## Format

```markdown
## Task: <transform in one line>

**Pipeline**
```bash
<stage1> | <stage2> | <stage3>
```

**Stage breakdown**
| Stage | Does |
|---|---|
| `<stage>` | <input → output in one clause> |

**Example**
```bash
# input
<1–2 representative lines>
# output
<expected result>
```

**Verify:** `<count/check command>` — <expected result>
```

## Rules

- **Stage-by-stage clarity:** each pipe stage explained in one clause. A pipeline nobody can debug is a liability — prefer 3 clear stages over 1 cryptic one.
- **Right tool per job:** `rg`/`grep` to filter lines, `awk` for columnar aggregation, `sed -i` only for simple in-place edits (with backup `-i.bak`), `jq` for JSON (never `grep`/`sed` on JSON), `sort | uniq -c | sort -nr` for counts.
- **Quote patterns** correctly for the shell (`'...'` single quotes for awk/sed programs; escape `$` in double quotes).
- **Locale gotchas:** `LC_ALL=C sort` for byte-order sorting when it matters; note it when relevant.
- **Preview before `-i`:** show the non-editing version first (`sed 's/.../.../'` without `-i`), then the in-place form with backup.
- Exact commands with a worked example. No invented input/output — `<TODO>` placeholders when the data shape is unknown.
